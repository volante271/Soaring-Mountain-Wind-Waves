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

/** tření [1/s]: vlnový vlak zeslábne na třetinu asi za 80 minut unášení větrem */
const EPS = 2e-4;
const H_RHO = 8500;

export function solveWaves(
    h: Float32Array,
    n: number,
    dx: number,
    prof: Profile,
    levels: number[],
    withRotor = true,
    friction = EPS,
): WaveField {
    const nn = n * n;
    const { nz, dz } = prof;
    const fft = new FFT2(n);
    const hr = Float64Array.from(h);
    const hi = new Float64Array(nn);
    fft.transform(hr, hi);

    const nl = levels.length;
    const spec = new Float32Array(nl * nn * 2);
    const rotLv = withRotor ? [0, 2, 4, 6] : [];
    const rotSpec = rotLv.map(() => new Float32Array(nn * 2));

    // vrstvy řešíme shora dolů, pracovní pole pro jednu K
    const wr = new Float64Array(nz);
    const wi = new Float64Array(nz);
    const dr = new Float64Array(nz);
    const di = new Float64Array(nz);
    const lg = new Float64Array(nz);
    const eps = Float64Array.from({ length: nz }, (_, k) => {
        const s = Math.max(0, (k * dz - 12000) / 2000);
        return friction * (1 + 2 * s * s);
    });
    const dk = (2 * Math.PI) / (n * dx);
    const speed = Float64Array.from({ length: nz }, (_, k) =>
        Math.max(1, Math.hypot(prof.u[k], prof.v[k])),
    );

    for (let j = 0; j < n; j++) {
        if (j === n / 2) {
            continue;
        }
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

            const mAt = (z: number): [number, number] => {
                const s = k * prof.u[z] - l * prof.v[z];
                const szz = k * prof.uzz[z] - l * prof.vzz[z];
                const e = eps[z];
                // 1/σc, σc = s − ie
                const d = s * s + e * e;
                const ar = s / d;
                const ai = e / d;
                const Nk = prof.n2[z] * K2;
                const re = Nk * (ar * ar - ai * ai) - szz * ar - K2;
                const im = Nk * 2 * ar * ai - szz * ai;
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
                const Dr = dr[z + 1];
                const Di = di[z + 1];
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
                const f = Math.exp(lg[z] - lg[0] + (z * dz) / (2 * H_RHO));
                const p = (o * nn + q) * 2;
                spec[p] = f * (gr * wr[z] - gi * wi[z]);
                spec[p + 1] = f * (gr * wi[z] + gi * wr[z]);
            }
            for (let o = 0; o < rotLv.length; o++) {
                const z = rotLv[o];
                const f = Math.exp(lg[z] - lg[0]);
                const xr = f * (gr * dr[z] - gi * di[z]);
                const xi = f * (gr * di[z] + gi * dr[z]);
                // u' ve směru větru = i (K·e)/K² ∂w/∂z, dělené rychlostí větru
                const c = (k * prof.u[z] - l * prof.v[z]) / (speed[z] * speed[z] * K2);
                rotSpec[o][q * 2] = -c * xi;
                rotSpec[o][q * 2 + 1] = c * xr;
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

    const w: Float32Array[] = [];
    const eta: Float32Array[] = [];
    for (let o = 0; o < nl; o++) {
        const z = levels[o];
        const e = eps[z];
        pair((q, i, j) => {
            const p = (o * nn + q) * 2;
            const a = spec[p];
            const b = spec[p + 1];
            const s = i * dk * prof.u[z] - (j < n / 2 ? j : j - n) * dk * prof.v[z];
            // η = w / (i σc) = w / (e + i s)
            const d = s * s + e * e;
            return [a, b, (a * e + b * s) / d, (b * e - a * s) / d];
        });
        w.push(Float32Array.from(re));
        eta.push(Float32Array.from(im));
    }

    const rotor = new Float32Array(nn);
    for (let o = 0; o < rotLv.length; o += 2) {
        const A = rotSpec[o];
        const B = rotSpec[o + 1];
        pair(q => [A[q * 2], A[q * 2 + 1], B[q * 2], B[q * 2 + 1]]);
        for (let q = 0; q < nn; q++) {
            rotor[q] = Math.max(rotor[q], -re[q], -im[q]);
        }
    }
    return { n, dx, levels, w, eta, rotor };
}
