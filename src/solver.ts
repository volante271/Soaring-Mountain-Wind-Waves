/**
 * Lineární model horských vln (3D, stacionární, nehydrostatický).
 *
 * Pro každé vlnové číslo K = (k, l) řeší svislou strukturu
 *     w'' + m² w = 0,   m² = N²K²/σ² − σ''/σ − K²,   σ = K·U(z) − iε
 * s okrajovými podmínkami w(0) = i σ(0) h a vyzařováním nahoře.
 * ε je slabé tření: vybírá správné řešení a tlumí vlnové vlaky.
 *
 * Osa y mřížky míří k JIHU (řádky obrázku), proto se složka v obrací.
 */
import { FFT2 } from './fft';
import type { Profile } from './profile';

export interface WaveField {
    n: number;
    dx: number;
    /** indexy vypočtených hladin profilu */
    levels: number[];
    /** vertikální rychlost [m/s] pro každou hladinu */
    w: Float32Array[];
    /** svislé vychýlení proudnic [m] */
    eta: Float32Array[];
    /** největší relativní zpomalení přízemního větru, ≥ 1 = obrácené proudění */
    rotor: Float32Array;
}

export interface SolveStats {
    /** efektivní síla vlny 2–6 km nad okolím [m/s] */
    rms: number;
    /** převládající vlnová délka [km] */
    lambda: number;
    /** převládající směr pruhů, 0–180° od severu; NaN = žádný */
    crests: number;
}

export interface SolveOptions {
    withRotor?: boolean;
    withEta?: boolean;
    /** tření vlnových vlaků, které unáší vítr [1/s] */
    friction?: number;
    /** tření dlouhých vln, které stoupají pomalu téměř svisle; výchozí je stejné */
    slow?: number;
    /** tření v přízemní vrstvě */
    surface?: boolean;
    /** součinitel odporu povrchu, podle členitosti terénu */
    cd?: number;
    /** Coriolisův parametr [1/s]; 0 = bez otáčení Země */
    coriolis?: number;
    /** váha výsledku v každé buňce; bez ní 1 */
    weight?: Float32Array;
    /** pole, ke kterému se výsledek přičte */
    into?: WaveField;
    /** voláno průběžně s podílem hotové práce; může výpočet pozastavit nebo výjimkou ukončit */
    tick?: (done: number) => Promise<void> | void;
}

export function emptyField(n: number, dx: number, levels: number[], withEta = true): WaveField {
    return {
        n, dx, levels,
        w: levels.map(() => new Float32Array(n * n)),
        eta: withEta ? levels.map(() => new Float32Array(n * n)) : [],
        rotor: new Float32Array(n * n),
    };
}

/** tření [1/s]: vlnový vlak zeslábne na třetinu asi za 2 hodiny unášení větrem */
const EPS = 1.5e-4;
/** jaká část tření zbývá nad 10 km */
const ALOFT = 0.1;
const H_RHO = 8500;
/** součinitel odporu běžně členitého povrchu a výška přízemní vrstvy; linearizované tření ε = 2·Cd·U/H */
const CD = 0.01;
const H_BL = 1000;

export async function solveWaves(
    h: Float32Array,
    n: number,
    dx: number,
    prof: Profile,
    levels: number[],
    opt: SolveOptions = {},
): Promise<WaveField & SolveStats> {
    const { withRotor = true, withEta = true, friction = EPS, slow = friction, surface = true, cd = CD, coriolis = 0, weight, tick } = opt;
    const f2 = coriolis * coriolis;
    const half = n / 2;
    const nn = n * n;
    const { nz, dz } = prof;
    const fft = new FFT2(n);
    const hr = Float64Array.from(h);
    const hi = new Float64Array(nn);
    fft.transform(hr, hi);

    const nl = levels.length;
    const spec = new Float32Array(nl * nn);
    const rotLv = withRotor ? [0, 2, 4, 6] : [];
    const rotSpec = rotLv.map(() => new Float32Array(nn));

    // vrstvy řešíme shora dolů, pracovní pole pro jednu K
    const wr = new Float64Array(nz);
    const wi = new Float64Array(nz);
    const dr = new Float64Array(nz);
    const di = new Float64Array(nz);
    const lg = new Float64Array(nz);
    // Vlny tlumí hlavně turbulence dole. Výš by stejné tření smazalo dlouhé vlny, které stoupají pomalu.
    // Krátké vlny naopak vítr odnáší za okraj oblasti a bez tření by se vrátily z druhé strany.
    const calm = new Float64Array(nz);
    const train = new Float64Array(nz);
    const base = new Float64Array(nz);
    for (let k = 0; k < nz; k++) {
        const z = k * dz;
        // tlumicí vrstva pod horním okrajem pohltí vlny, aby se neodrážely
        const s = Math.max(0, nz * dz > 30000 ? (z - 33000) / 3500 : (z - 16000) / 2500);
        const bl = surface && z < H_BL ? (2 * cd * Math.hypot(prof.u[k], prof.v[k])) / H_BL : 0;
        const t = Math.min(1, Math.max(0, (z - 5000) / 5000));
        calm[k] = slow * (1 - (1 - ALOFT) * t * t * (3 - 2 * t));
        train[k] = Math.max(0, friction - calm[k]);
        base[k] = 3 * EPS * s * s + bl;
    }
    /** tření vlny s frekvencí s: 2s²/N² je míra toho, jak rychle ji vítr odnáší */
    const epsAt = (z: number, s: number) => base[z] + calm[z] + train[z] * Math.min(1, (2 * s * s) / prof.n2[z]);
    const eps = new Float64Array(nz);
    let e0sum = 0;
    let k0sum = 0;
    // směr a opačný směr jsou tentýž pruh, proto se průměruje dvojnásobný úhel
    let c2 = 0;
    let s2 = 0;
    const kLam = levels.reduce((b, l, i) => (Math.abs(l * dz - 3000) < Math.abs(levels[b] * dz - 3000) ? i : b), 0);
    const dk = (2 * Math.PI) / (n * dx);
    const thin = Float64Array.from({ length: nz }, (_, k) => prof.thin?.[k] ?? Math.exp((k * dz) / (2 * H_RHO)));
    const speed = Float64Array.from({ length: nz }, (_, k) =>
        Math.max(1, Math.hypot(prof.u[k], prof.v[k])),
    );

    // řádky s krátkými vlnami se přeskakují; postup měříme podle skutečné práce
    const kMax = 2.6 / dx;
    const work = Array.from({ length: n }, (_, j) => {
        const l = (j < half ? j : j - n) * dk;
        return Math.abs(l) < kMax ? Math.sqrt(kMax * kMax - l * l) : 0;
    });
    const total = work.reduce((a, b) => a + b, 0);
    let done = 0;

    for (let j = 0; j < n; j++) {
        if (j === n / 2) {
            continue;
        }
        if (tick) {
            await tick((0.7 * done) / total);
        }
        done += work[j];
        const l = (j < n / 2 ? j : j - n) * dk;
        for (let i = 0; i < n / 2; i++) {
            if (i === 0 && (j === 0 || j > n / 2)) {
                continue;
            }
            const k = i * dk;
            const K2 = k * k + l * l;
            const K = Math.sqrt(K2);
            const filt = Math.exp(-Math.pow((K * dx) / 1.6, 4));
            if (filt < 1e-3) {
                continue;
            }
            const q = j * n + i;
            for (let z = 0; z < nz; z++) {
                eps[z] = epsAt(z, k * prof.u[z] - l * prof.v[z]);
            }

            const mAt = (z: number): [number, number] => {
                const s = k * prof.u[z] - l * prof.v[z];
                const szz = k * prof.uzz[z] - l * prof.vzz[z];
                const e = eps[z];
                // 1/σc, σc = s − ie
                const d = s * s + e * e;
                const ar = s / d;
                const ai = e / d;
                const Nk = prof.n2[z] * K2;
                let re = Nk * (ar * ar - ai * ai) - szz * ar - K2;
                let im = Nk * 2 * ar * ai - szz * ai;
                if (f2) {
                    // otáčení Země: m² se násobí σc²/(σc² − f²)
                    const cr = s * s - e * e;
                    const ci = -2 * s * e;
                    const g = (cr - f2) ** 2 + ci * ci;
                    const fr = (cr * (cr - f2) + ci * ci) / g;
                    const fi = (-ci * f2) / g;
                    const t = re * fr - im * fi;
                    im = re * fi + im * fr;
                    re = t;
                }
                // odmocnina s kladnou imaginární částí = útlum směrem vzhůru
                const mod = Math.hypot(re, im);
                const mi = Math.sqrt(Math.max(1e-20, (mod - re) / 2));
                return [im / (2 * mi), mi];
            };

            let top = nz - 1;
            let [mr, mi] = mAt(top);
            wr[top] = 1;
            wi[top] = 0;
            dr[top] = -mi;
            di[top] = mr;
            lg[top] = 0;
            for (let z = top - 1; z >= 0; z--) {
                [mr, mi] = mAt(z);
                const a = mr * dz;
                const b = Math.min(40, mi * dz);
                const ch = Math.cosh(b);
                const sh = Math.sinh(b);
                const cr = Math.cos(a) * ch;
                const ci = -Math.sin(a) * sh;
                const sr = Math.sin(a) * ch;
                const si = Math.cos(a) * sh;
                // sin(md)/m
                const m2 = mr * mr + mi * mi;
                const tr = (sr * mr + si * mi) / m2;
                const ti = (si * mr - sr * mi) / m2;
                // m·sin(md)
                const pr = sr * mr - si * mi;
                const pi = sr * mi + si * mr;
                const Wr = wr[z + 1];
                const Wi = wi[z + 1];
                let Dr = dr[z + 1];
                let Di = di[z + 1];
                if (eps[z] !== eps[z + 1]) {
                    // tlak je na rozhraní spojitý, tedy spojité je σc·w': skok tření mění sklon w
                    const sg = k * prof.u[z] - l * prof.v[z];
                    const d = sg * sg + eps[z] * eps[z];
                    const fr = (sg * sg + eps[z] * eps[z + 1]) / d;
                    const fi = (sg * (eps[z] - eps[z + 1])) / d;
                    const t = Dr * fr - Di * fi;
                    Di = Dr * fi + Di * fr;
                    Dr = t;
                }
                let a1 = cr * Wr - ci * Wi - (tr * Dr - ti * Di);
                let a2 = cr * Wi + ci * Wr - (tr * Di + ti * Dr);
                let b1 = pr * Wr - pi * Wi + cr * Dr - ci * Di;
                let b2 = pr * Wi + pi * Wr + cr * Di + ci * Dr;
                const mag = Math.abs(a1) + Math.abs(a2) + (Math.abs(b1) + Math.abs(b2)) / K;
                lg[z] = lg[z + 1];
                if (mag > 1e30) {
                    a1 /= mag;
                    a2 /= mag;
                    b1 /= mag;
                    b2 /= mag;
                    lg[z] += Math.log(mag);
                }
                wr[z] = a1;
                wi[z] = a2;
                dr[z] = b1;
                di[z] = b2;
            }

            // měřítko: w(0) = i σc ĥ = (ε + i σ0) ĥ, takže η(0) = h přesně
            const s0 = (k * prof.u[0] - l * prof.v[0]) * filt;
            const e0 = eps[0] * filt;
            const bw = e0 * hr[q] - s0 * hi[q];
            const bi = e0 * hi[q] + s0 * hr[q];
            const den = wr[0] * wr[0] + wi[0] * wi[0];
            if (!(den > 0)) {
                continue;
            }
            const gr = (bw * wr[0] + bi * wi[0]) / den;
            const gi = (bi * wr[0] - bw * wi[0]) / den;
            for (let o = 0; o < nl; o++) {
                const z = levels[o];
                const f = Math.exp(lg[z] - lg[0]) * thin[z];
                const p = (o * nn) + (j * half + i) * 2;
                spec[p] = f * (gr * wr[z] - gi * wi[z]);
                spec[p + 1] = f * (gr * wi[z] + gi * wr[z]);
                if (o === kLam && K < 0.0032) {
                    const E = spec[p] ** 2 + spec[p + 1] ** 2;
                    e0sum += E;
                    k0sum += E * K;
                    c2 += (E * (l * l - k * k)) / K2;
                    s2 += (-2 * E * k * l) / K2;
                }
            }
            for (let o = 0; o < rotLv.length; o++) {
                const z = rotLv[o];
                const f = Math.exp(lg[z] - lg[0]);
                const xr = f * (gr * dr[z] - gi * di[z]);
                const xi = f * (gr * di[z] + gi * dr[z]);
                // u' ve směru větru = i (K·e)/K² ∂w/∂z, dělené rychlostí větru
                const c = (k * prof.u[z] - l * prof.v[z]) / (speed[z] * speed[z] * K2);
                rotSpec[o][(j * half + i) * 2] = -c * xi;
                rotSpec[o][(j * half + i) * 2 + 1] = c * xr;
            }
        }
    }

    const mirror = (q: number) => {
        const i = q % n;
        const j = (q - i) / n;
        return ((n - j) % n) * n + ((n - i) % n);
    };
    const re = new Float64Array(nn);
    const im = new Float64Array(nn);
    /** Dvě reálná pole A, B jednou transformací: A + iB */
    const pair = (get: (q: number, i: number, j: number) => [number, number, number, number]) => {
        re.fill(0);
        im.fill(0);
        for (let j = 0; j < n; j++) {
            for (let i = 0; i < n / 2; i++) {
                const q = j * n + i;
                const [ar, ai, br, bi] = get(q, i, j);
                if (ar === 0 && ai === 0 && br === 0 && bi === 0) {
                    continue;
                }
                re[q] += ar - bi;
                im[q] += ai + br;
                const m = mirror(q);
                re[m] += ar + bi;
                im[m] += -ai + br;
            }
        }
        fft.transform(re, im, true);
        // transform dělí n v každém směru, tedy celkem n²
    };

    const out = opt.into ?? emptyField(n, dx, levels, withEta);
    const add = (dst: Float32Array, src: Float64Array) => {
        if (weight) {
            for (let q = 0; q < nn; q++) {
                dst[q] += weight[q] * src[q];
            }
        } else {
            for (let q = 0; q < nn; q++) {
                dst[q] += src[q];
            }
        }
    };
    const lo = Math.round(n * 0.14);
    const hi2 = n - lo;
    let sq = 0;
    let cnt = 0;
    const stat = (a: Float64Array, z: number) => {
        if (z * dz < 2000 || z * dz > 6000) {
            return;
        }
        for (let j = lo; j < hi2; j++) {
            for (let i = lo; i < hi2; i++) {
                sq += a[j * n + i] ** 2;
            }
        }
        cnt += (hi2 - lo) ** 2;
    };
    for (let o = 0; o < nl; o++) {
        if (tick) {
            await tick(0.7 + (0.28 * o) / nl);
        }
        const z = levels[o];
        pair((_, i, j) => {
            const p = o * nn + (j * half + i) * 2;
            const a = spec[p];
            const b = spec[p + 1];
            if (!withEta) {
                return [a, b, 0, 0];
            }
            const s = i * dk * prof.u[z] - (j < n / 2 ? j : j - n) * dk * prof.v[z];
            // η = w / (i σc) = w / (e + i s)
            const e = epsAt(z, s);
            const d = s * s + e * e;
            return [a, b, (a * e + b * s) / d, (b * e - a * s) / d];
        });
        stat(re, z);
        add(out.w[o], re);
        if (withEta) {
            add(out.eta[o], im);
        }
    }

    if (withRotor) {
        const rot = new Float64Array(nn);
        for (let o = 0; o < rotLv.length; o += 2) {
            const A = rotSpec[o];
            const B = rotSpec[o + 1];
            pair((_, i, j) => {
                const p = (j * half + i) * 2;
                return [A[p], A[p + 1], B[p], B[p + 1]];
            });
            for (let q = 0; q < nn; q++) {
                rot[q] = Math.max(rot[q], -re[q], -im[q]);
            }
        }
        add(out.rotor, rot);
    }
    return {
        ...out, rms: Math.sqrt(sq / Math.max(1, cnt)), lambda: k0sum > 0 ? (2 * Math.PI * e0sum) / k0sum / 1000 : 0,
        crests: e0sum > 0 ? (((Math.atan2(s2, c2) * 90) / Math.PI + 90) % 180 + 180) % 180 : NaN,
    };
}
