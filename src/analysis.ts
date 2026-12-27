import type { Profile } from './profile';
import { blendProfiles, sample, sinkAt, windAt } from './profile';
import type { WaveField } from './solver';

/** Horní hranice zobrazení i dostupu [m n. m.] */
export const CEILING = 13000;
/** Mez strmosti, při které se vlna začíná lámat: pro zvonový hřeben NH/U = 0,85 (Miles a Huppert, 1969) */
const BREAK = 0.85;

export interface Scene {
    n: number;
    dx: number;
    elev: Float32Array;
    profs: Profile[];
    /** váhy sondáží v každé buňce */
    weights: Float32Array[];
    /** průměr sondáží */
    prof: Profile;
    ref: number;
    /** rozestup uložených hladin [m] */
    lz: number;
    nl: number;
    /** w ve skutečné výšce */
    w: Float32Array[];
    /** vychýlení proudnice podle její PŮVODNÍ výšky */
    eta: Float32Array[];
    /** 0 nic, 1 možný, 2 pravděpodobný vlnový mrak, 3 oblačnost i bez vlny */
    cloud: Uint8Array[];
    /** 1 = vlna se tu pravděpodobně láme */
    brk: Uint8Array[];
    rotor: Float32Array;
    lambda: number;
}

export type Tick = (done: number) => Promise<void> | void;

export const outLevels = (ref: number, dz: number, stride = 1): number[] =>
    Array.from({ length: Math.ceil((CEILING - ref) / (dz * stride)) + 2 }, (_, i) => i * stride);

/** Plynulé váhy pěti sondáží: střed a čtyři strany oblasti. */
export function soundingWeights(n: number, dx: number, offsets: [number, number][]): Float32Array[] {
    const s2 = 2 * 28000 ** 2;
    const out = offsets.map(() => new Float32Array(n * n));
    for (let j = 0; j < n; j++) {
        for (let i = 0; i < n; i++) {
            const x = (i - n / 2) * dx;
            const y = (j - n / 2) * dx;
            const g = offsets.map(([a, b]) => Math.exp(-((x - a) ** 2 + (y - b) ** 2) / s2));
            const sum = g.reduce((t, v) => t + v, 0);
            g.forEach((v, p) => (out[p][j * n + i] = v / sum));
        }
    }
    return out;
}

const cloudKind = (spread: number, up: number): number => {
    const deficit = spread - 0.008 * up;
    if (spread < 1) {
        return deficit < 0.5 ? 3 : 0;
    }
    return deficit < -0.8 ? 2 : deficit < 0.5 && up > 30 ? 1 : 0;
};

function blur(a: Float32Array, n: number, passes: number) {
    const t = new Float32Array(n * n);
    for (let p = 0; p < passes; p++) {
        for (const [src, dst, d] of [[a, t, 1], [t, a, n]] as [Float32Array, Float32Array, number][]) {
            for (let q = 0; q < n * n; q++) {
                const c = d === 1 ? q % n : Math.floor(q / n);
                dst[q] = c === 0 || c === n - 1 ? src[q] : (src[q - d] + src[q] + src[q + d]) / 3;
            }
        }
    }
}

/** Zahodí osamocené buňky a zacelí díry: rozhoduje většina v okolí 3 × 3. */
function despeckle(a: Uint8Array, n: number, buf: Float32Array) {
    if (!a.some(v => v > 0)) {
        return;
    }
    for (let q = 0; q < a.length; q++) {
        buf[q] = a[q] ? 1 : 0;
    }
    blur(buf, n, 1);
    for (let q = 0; q < a.length; q++) {
        a[q] = buf[q] > 0.5 ? 1 : 0;
    }
}

/**
 * Lineární řešení chápeme podél proudnic: vzduch z výšky z₀ je v z₀ + η(x, z₀).
 * Nejnižší proudnice tak přesně kopíruje terén. Pole se tu převádějí na skutečné výšky.
 * Předtím se vlna omezí tam, kde by se lámala (saturační hypotéza): výš jde jen zeslabená.
 * Pole výpočtu se přepisují na místě, aby se šetřila paměť.
 */
export async function buildScene(
    elev: Float32Array, profs: Profile[], weights: Float32Array[], field: WaveField, lambda: number, tick?: Tick,
): Promise<Scene> {
    const { n, dx, w, eta } = field;
    const nn = n * n;
    const nl = field.levels.length;
    const dz = profs[0].dz;
    const stride = field.levels[1] - field.levels[0];
    const lz = dz * stride;
    const ref = profs[0].ref;
    const np = profs.length;
    const prof = blendProfiles(profs, profs.map(() => 1 / np));
    const brk = w.map(() => new Uint8Array(nn));
    const cloud = w.map(() => new Uint8Array(nn));

    // 1) lámání: obálka strmosti A = √(η_z² + (mη)²), m = N/U
    const s = new Float32Array(nn).fill(1);
    const next = new Float32Array(nn);
    const prevEta = Float32Array.from(eta[0]);
    const cur = new Float32Array(nn);
    const sat = new Float32Array(nn);
    for (let k = 1; k < nl; k++) {
        await tick?.((0.4 * k) / nl);
        const z = field.levels[k];
        const m = profs.map(p => Math.sqrt(p.n2[z]) / Math.max(1.5, Math.hypot(p.u[z], p.v[z])));
        cur.set(eta[k]);
        const up = k + 1 < nl ? eta[k + 1] : eta[k];
        const h = (k + 1 < nl ? 2 : 1) * lz;
        const active = z * dz >= 600;
        for (let q = 0; q < nn; q++) {
            let mm = m[0];
            if (np > 1) {
                mm = 0;
                for (let p = 0; p < np; p++) {
                    mm += weights[p][q] * m[p];
                }
            }
            const steep = (up[q] - prevEta[q]) / h;
            const A = Math.sqrt(steep * steep + (mm * cur[q]) ** 2);
            next[q] = active && A * s[q] > BREAK ? BREAK / A : s[q];
            sat[q] = A;
        }
        if (active) {
            blur(next, n, 2);
        }
        for (let q = 0; q < nn; q++) {
            const v = Math.min(s[q], next[q]);
            // místo je na mezi strmosti a vlnu tu bylo nutné omezit
            if (active && v < 0.99 && sat[q] * v > 0.9 * BREAK) {
                brk[k][q] = 1;
            }
            s[q] = v;
            w[k][q] *= v;
            eta[k][q] = cur[q] * v;
        }
        prevEta.set(cur);
        despeckle(brk[k], n, next);
    }

    // 2) převod na skutečné výšky a mraky
    const z = new Float64Array(nl);
    const wc = new Float64Array(nl);
    const sp = new Float64Array(nl);
    const bc = new Uint8Array(nl);
    for (let q = 0; q < nn; q++) {
        if (tick && q % (n * 4) === 0) {
            await tick(0.4 + (0.6 * q) / nn);
        }
        // co výpočtu u země chybí (průměr oblasti, vyhlazení, okraje), doplníme s útlumem do výšky
        const miss = elev[q] - ref - eta[0][q];
        for (let k = 0; k < nl; k++) {
            const e = eta[k][q] + miss * Math.exp((-k * lz) / 2500);
            z[k] = k * lz + Math.max(-1500, Math.min(2500, e));
            if (k && z[k] < z[k - 1] + 0.15 * lz) {
                z[k] = z[k - 1] + 0.15 * lz;
            }
            eta[k][q] = z[k] - k * lz;
            wc[k] = w[k][q];
            bc[k] = brk[k][q];
            let x = 0;
            for (let p = 0; p < np; p++) {
                x += (np > 1 ? weights[p][q] : 1) * profs[p].spread[k * stride];
            }
            sp[k] = x;
        }
        let i = 0;
        for (let k = 0; k < nl; k++) {
            const Z = k * lz;
            while (i < nl - 2 && z[i + 1] < Z) {
                i++;
            }
            const t = Math.min(1, Math.max(0, (Z - z[i]) / (z[i + 1] - z[i])));
            w[k][q] = wc[i] * (1 - t) + wc[i + 1] * t;
            // těsně u země jde o obtékání a rotory, ne o lámání vlny
            brk[k][q] = Z + ref > elev[q] + 300 ? (t < 0.5 ? bc[i] : bc[i + 1]) : 0;
            const up = (z[i] - i * lz) * (1 - t) + (z[i + 1] - (i + 1) * lz) * t;
            cloud[k][q] = Z + ref < elev[q] ? 0 : cloudKind(sp[i] * (1 - t) + sp[i + 1] * t, up);
        }
    }

    // Zpomalení na návětří je blokování, ne rotor. Rotor hledáme jen za vyšším terénem,
    // ve slabém větru je zpomalení běžné a neškodné.
    const wind = windAt(prof, ref + 1000);
    const a = (wind.dir * Math.PI) / 180;
    const ux = Math.sin(a);
    const uy = -Math.cos(a);
    const rotor = field.rotor.map((r, q) => {
        if (wind.speed < 5) {
            return 0;
        }
        if (r <= 0.5) {
            return r;
        }
        const x = q % n;
        const y = Math.floor(q / n);
        for (let c = 1; c * dx < 30000; c++) {
            const i = Math.round(x + ux * c);
            const j = Math.round(y + uy * c);
            if (i < 0 || j < 0 || i >= n || j >= n) {
                break;
            }
            if (elev[j * n + i] > elev[q] + 200) {
                return r;
            }
        }
        return 0;
    });
    return { n, dx, elev, profs, weights, prof, ref, lz, nl, w, eta, cloud, brk, rotor, lambda };
}

export const localProfile = (s: Scene, q: number): Profile =>
    s.profs.length === 1 ? s.prof : blendProfiles(s.profs, s.weights.map(w => w[q]));

const levelZ = (s: Scene, k: number) => s.ref + k * s.lz;

/** Spodní index hladiny a váha pro nadmořskou výšku. */
function lev(s: Scene, alt: number): [number, number] {
    const x = Math.min(s.nl - 1.001, Math.max(0, (alt - s.ref) / s.lz));
    const k = Math.floor(x);
    return [k, x - k];
}

/** Vertikální rychlost ve výšce alt, pod terénem NaN. */
export function wMap(s: Scene, alt: number): Float32Array {
    const [k, t] = lev(s, alt);
    const A = s.w[k];
    const B = s.w[k + 1];
    return s.elev.map((e, q) => (e > alt ? NaN : A[q] * (1 - t) + B[q] * t));
}

/** Vychýlení vzduchu ve výšce alt proti průměru oblasti, pod terénem NaN. */
export function shapeMap(s: Scene, alt: number): Float32Array {
    const Z = alt - s.ref;
    const out = new Float32Array(s.n * s.n);
    const [a, b] = inner(s.n);
    let sum = 0;
    let cnt = 0;
    for (let q = 0; q < out.length; q++) {
        if (s.elev[q] > alt) {
            out[q] = NaN;
            continue;
        }
        let k = Math.min(s.nl - 2, Math.max(0, Math.floor(Z / s.lz)));
        while (k > 0 && k * s.lz + s.eta[k][q] > Z) {
            k--;
        }
        while (k < s.nl - 2 && (k + 1) * s.lz + s.eta[k + 1][q] < Z) {
            k++;
        }
        const z0 = k * s.lz + s.eta[k][q];
        const z1 = (k + 1) * s.lz + s.eta[k + 1][q];
        const t = Math.min(1, Math.max(0, (Z - z0) / (z1 - z0)));
        out[q] = s.eta[k][q] * (1 - t) + s.eta[k + 1][q] * t;
        const i = q % s.n;
        const j = Math.floor(q / s.n);
        if (i >= a && i < b && j >= a && j < b) {
            sum += out[q];
            cnt++;
        }
    }
    const mean = sum / Math.max(1, cnt);
    return out.map(v => v - mean);
}

export interface Climb {
    /** dosažitelná výška [m n. m.], NaN = nestoupá */
    top: Float32Array;
    /** 1 = cestou je možný mrak */
    cloud: Uint8Array;
}

export interface ClimbPath {
    top: number;
    /** proč stoupání skončilo */
    end: 'weak' | 'ceiling';
    /** [sloupec, řádek, výška, druh mraku] */
    path: [number, number, number, number][];
}

/** Kroky podél větru, kterými se dá při stoupání sledovat náklon vlny. */
function windSteps(s: Scene): [number, number][] {
    const a = (windAt(s.prof, s.ref + 3000).dir * Math.PI) / 180;
    const out: [number, number][] = [];
    for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
            if ((i || j) && Math.abs(i * Math.sin(a) - j * Math.cos(a)) / Math.hypot(i, j) > 0.7) {
                out.push([i, j]);
            }
        }
    }
    return out;
}

const MAX_DRIFT = 15000;

/**
 * Stoupání z výšky alt. V každé hladině se kluzák smí posunout po větru nebo proti němu k silnějšímu
 * stoupání, ale jen po souvisle stoupajícím vzduchu, aby nepřeskočil do sousední vlny.
 */
function climb(s: Scene, i0: number, j0: number, alt: number, sinks: Float64Array, sink0: number, steps: [number, number][],
    path?: ClimbPath['path']): { top: number; cloud: number; end: ClimbPath['end'] } | null {
    const { n, nl } = s;
    let q = j0 * n + i0;
    if (s.elev[q] > alt) {
        return null;
    }
    const [k0, t0] = lev(s, alt);
    let prev = s.w[k0][q] * (1 - t0) + s.w[k0 + 1][q] * t0 - sink0;
    if (prev <= 0) {
        return null;
    }
    const moves = Math.max(1, Math.round(((700 / s.dx) * s.lz) / 200));
    let zPrev = Math.max(alt, s.ref);
    let cloud = s.cloud[t0 > 0.5 ? k0 + 1 : k0][q];
    let any = cloud;
    path?.push([i0, j0, zPrev, cloud]);
    let end: ClimbPath['end'] = 'ceiling';
    let top = zPrev;
    for (let k = k0 + 1; k < nl; k++) {
        const zk = levelZ(s, k);
        const W = s.w[k];
        for (let m = 0; m < moves; m++) {
            const i = q % n;
            const j = Math.floor(q / n);
            let best = q;
            for (const [a, b] of steps) {
                const x = i + a;
                const y = j + b;
                if (x < 1 || y < 1 || x >= n - 1 || y >= n - 1 || Math.hypot(x - i0, y - j0) * s.dx > MAX_DRIFT) {
                    continue;
                }
                const c = y * n + x;
                if (W[c] > W[best] && s.w[k - 1][c] > 0) {
                    best = c;
                }
            }
            if (best === q) {
                break;
            }
            q = best;
        }
        const net = W[q] - sinks[k];
        cloud = s.cloud[k][q];
        if (net <= 0) {
            top = Math.min(CEILING, zPrev + (prev / (prev - net)) * (zk - zPrev));
            path?.push([q % n, Math.floor(q / n), top, cloud]);
            end = top >= CEILING ? 'ceiling' : 'weak';
            break;
        }
        top = Math.min(CEILING, zk);
        any = Math.max(any, cloud);
        path?.push([q % n, Math.floor(q / n), top, cloud]);
        if (zk >= CEILING) {
            break;
        }
        prev = net;
        zPrev = zk;
    }
    return top - alt >= 100 ? { top, cloud: any, end } : null;
}

const levelSinks = (s: Scene, sink: number) => Float64Array.from({ length: s.nl }, (_, k) => sinkAt(sink, levelZ(s, k)));

export function climbMap(s: Scene, alt: number, sink: number): Climb {
    const nn = s.n * s.n;
    const top = new Float32Array(nn).fill(NaN);
    const cloud = new Uint8Array(nn);
    const sinks = levelSinks(s, sink);
    const steps = windSteps(s);
    const [a, b] = inner(s.n);
    for (let j = a - 1; j <= b; j++) {
        for (let i = a - 1; i <= b; i++) {
            const r = climb(s, i, j, alt, sinks, sinkAt(sink, alt), steps);
            if (r) {
                top[j * s.n + i] = r.top;
                cloud[j * s.n + i] = r.cloud ? 1 : 0;
            }
        }
    }
    return { top, cloud };
}

export function climbFrom(s: Scene, x: number, y: number, alt: number, sink: number): ClimbPath | null {
    const path: ClimbPath['path'] = [];
    const r = climb(s, Math.round(x), Math.round(y), alt, levelSinks(s, sink), sinkAt(sink, alt), windSteps(s), path);
    return r && { top: r.top, end: r.end, path };
}

/** Nejvyšší výška s dostatečným stoupáním kdekoli nad alt. */
export function ceilingMap(s: Scene, alt: number, sink: number): Climb {
    const nn = s.n * s.n;
    const top = new Float32Array(nn).fill(NaN);
    const cloud = new Uint8Array(nn);
    const sinks = levelSinks(s, sink);
    for (let q = 0; q < nn; q++) {
        for (let k = s.nl - 1; k >= 0; k--) {
            const z = levelZ(s, k);
            if (z < alt || z < s.elev[q]) {
                break;
            }
            if (s.w[k][q] > sinks[k]) {
                top[q] = Math.min(CEILING, z);
                cloud[q] = s.cloud[k][q] ? 1 : 0;
                break;
            }
        }
    }
    return { top, cloud };
}

/** Nejnižší výška, kde se vlna pravděpodobně láme. */
export function breakMap(s: Scene): Climb {
    const nn = s.n * s.n;
    const top = new Float32Array(nn).fill(NaN);
    for (let q = 0; q < nn; q++) {
        for (let k = 0; k < s.nl && levelZ(s, k) <= CEILING; k++) {
            if (s.brk[k][q]) {
                top[q] = levelZ(s, k);
                break;
            }
        }
    }
    return { top, cloud: new Uint8Array(nn) };
}

export const breakAt = (s: Scene, alt: number): Uint8Array => s.brk[Math.round(Math.min(s.nl - 1, Math.max(0, (alt - s.ref) / s.lz)))];

/** Nejsilnější druh vlnového mraku ve sloupci, 3 = jen oblačnost i bez vlny. */
export function cloudMap(s: Scene): Uint8Array {
    const out = new Uint8Array(s.n * s.n);
    for (let q = 0; q < out.length; q++) {
        let wave = 0;
        let base = 0;
        for (let k = 0; k < s.nl; k++) {
            const c = s.cloud[k][q];
            if (c === 3) {
                base = 3;
            } else if (c > wave && levelZ(s, k) > s.elev[q] + 200) {
                wave = c;
            }
        }
        out[q] = wave || base;
    }
    // osamocené buňky vlnového mraku jsou jen šum výpočtu
    const n = s.n;
    return out.map((v, q) => {
        const i = q % n;
        const j = Math.floor(q / n);
        if ((v !== 1 && v !== 2) || !i || !j || i === n - 1 || j === n - 1) {
            return v;
        }
        let c = 0;
        for (const d of [-n - 1, -n, -n + 1, -1, 1, n - 1, n, n + 1]) {
            c += out[q + d] === 1 || out[q + d] === 2 ? 1 : 0;
        }
        return c >= 5 ? v : 0;
    });
}

/** Vrstvy mraků nad bodem: [spodní hranice, horní hranice, druh]. */
export function cloudLayers(s: Scene, q: number): [number, number, number][] {
    const out: [number, number, number][] = [];
    for (let k = 0; k < s.nl; k++) {
        const c = s.cloud[k][q];
        const wave = c === 1 || c === 2;
        const last = out[out.length - 1];
        const z = levelZ(s, k);
        if (!c) {
            continue;
        }
        if (last && last[1] === z - s.lz / 2 && (last[2] !== 3) === wave) {
            last[1] = z + s.lz / 2;
            last[2] = Math.max(last[2], c);
        } else {
            out.push([Math.max(s.elev[q], z - s.lz / 2), z + s.lz / 2, c]);
        }
    }
    return out;
}

export interface Diagnostics {
    ridge: number;
    wind: { speed: number; dir: number };
    /** N·H/U: nad 1 se vlny lámou a lineární model přehání */
    nonlin: number;
    trapped: boolean;
    maxW: number;
    maxAlt: number;
    rotorShare: number;
    /** nejnižší výška lámání v oblasti, NaN = nikde */
    breakAlt: number;
}

export const inner = (n: number, margin = 0.14) => [Math.round(n * margin), Math.round(n * (1 - margin))];

export function diagnose(s: Scene): Diagnostics {
    const { prof: p, n } = s;
    const [a, b] = inner(n);
    const hs: number[] = [];
    let maxW = 0;
    let maxAlt = 0;
    let rot = 0;
    for (let j = a; j < b; j++) {
        for (let i = a; i < b; i++) {
            const q = j * n + i;
            // hřeben posuzujeme do 25 km od středu
            if (Math.hypot(i - n / 2, j - n / 2) * s.dx < 25000) {
                hs.push(s.elev[q]);
            }
            if (s.rotor[q] > 0.8) {
                rot++;
            }
        }
    }
    hs.sort((x, y) => x - y);
    const ridge = hs[Math.floor(hs.length * 0.98)];
    let breakAlt = NaN;
    for (let k = 1; k < s.nl && levelZ(s, k) <= CEILING; k++) {
        const z = levelZ(s, k);
        let cnt = 0;
        for (let j = a; j < b; j++) {
            for (let i = a; i < b; i++) {
                const q = j * n + i;
                if (z >= ridge && s.w[k][q] > maxW) {
                    maxW = s.w[k][q];
                    maxAlt = z;
                }
                cnt += s.brk[k][q];
            }
        }
        if (breakAlt !== breakAlt && cnt * s.dx * s.dx > 5e6) {
            breakAlt = z;
        }
    }
    const wind = windAt(p, ridge);
    const e = (wind.dir * Math.PI) / 180;
    const along = (alt: number) =>
        Math.max(1, -sample(p, p.u, alt) * Math.sin(e) - sample(p, p.v, alt) * Math.cos(e));
    const l2 = (alt: number) => {
        const U = along(alt);
        const Uzz = -sample(p, p.uzz, alt) * Math.sin(e) - sample(p, p.vzz, alt) * Math.cos(e);
        return sample(p, p.n2, alt) / (U * U) - Uzz / U;
    };
    const mean = (f: (z: number) => number, z0: number, z1: number) => {
        let t = 0;
        let c = 0;
        for (let z = z0; z <= z1; z += p.dz) {
            t += f(z);
            c++;
        }
        return t / c;
    };
    const N = Math.sqrt(mean(z => sample(p, p.n2, z), p.ref, ridge + 1500));
    const U = mean(along, ridge, ridge + 1500);
    return {
        ridge,
        wind,
        nonlin: (N * (ridge - p.ref)) / U,
        trapped: mean(l2, ridge, ridge + 1500) > 2 * mean(l2, ridge + 3000, ridge + 6000),
        maxW,
        maxAlt,
        rotorShare: rot / ((b - a) * (b - a)),
        breakAlt,
    };
}

/** Bilineární hodnota pole v desetinné poloze. */
export function bilinear(a: ArrayLike<number>, n: number, x: number, y: number): number {
    const cx = Math.min(n - 1.001, Math.max(0, x));
    const cy = Math.min(n - 1.001, Math.max(0, y));
    const i = Math.floor(cx);
    const j = Math.floor(cy);
    const u = cx - i;
    const v = cy - j;
    const q = j * n + i;
    return (a[q] * (1 - u) + a[q + 1] * u) * (1 - v) + (a[q + n] * (1 - u) + a[q + n + 1] * u) * v;
}

export interface Section {
    /** poloha podél větru [km], 0 = zvolený bod, kladně po větru */
    dist: number[];
    elev: number[];
    rotor: number[];
    /** [sloupec][hladina] */
    w: number[][];
    eta: number[][];
    cloud: number[][];
    brk: number[][];
    z: number[];
    /** polohy sloupců v síti */
    cells: [number, number][];
    /** jednotkový směr po větru v síti */
    dir: [number, number];
    dx: number;
    origin: [number, number];
}

export function crossSection(s: Scene, x: number, y: number, dir: number, half = 45): Section {
    const { n } = s;
    const a = (dir * Math.PI) / 180;
    // směr PO větru; řádky rostou k jihu
    const ex = -Math.sin(a);
    const ey = Math.cos(a);
    const cols = 181;
    const out: Section = {
        dist: [], elev: [], rotor: [], w: [], eta: [], cloud: [], brk: [], cells: [],
        z: Array.from({ length: s.nl }, (_, k) => levelZ(s, k)),
        dir: [ex, ey], dx: s.dx, origin: [x, y],
    };
    for (let c = 0; c < cols; c++) {
        const d = -half + (2 * half * c) / (cols - 1);
        const cx = x + (ex * d * 1000) / s.dx;
        const cy = y + (ey * d * 1000) / s.dx;
        if (cx < 1 || cy < 1 || cx > n - 2 || cy > n - 2) {
            continue;
        }
        const q = Math.round(cy) * n + Math.round(cx);
        out.cells.push([cx, cy]);
        out.dist.push(d);
        out.elev.push(bilinear(s.elev, n, cx, cy));
        out.rotor.push(bilinear(s.rotor, n, cx, cy));
        out.w.push(s.w.map(e => bilinear(e, n, cx, cy)));
        out.eta.push(s.eta.map(e => bilinear(e, n, cx, cy)));
        out.cloud.push(s.cloud.map(e => e[q]));
        out.brk.push(s.brk.map(e => e[q]));
    }
    return out;
}

/** 99. percentil stoupání ve vnitřní části (robustnější než maximum). */
export function strength(w: Float32Array[], n: number, margin = 0.25): number {
    const [a, b] = inner(n, margin);
    let best = 0;
    for (const f of w) {
        const v: number[] = [];
        for (let j = a; j < b; j++) {
            for (let i = a; i < b; i++) {
                v.push(f[j * n + i]);
            }
        }
        v.sort((x, y) => x - y);
        best = Math.max(best, v[Math.floor(v.length * 0.99)]);
    }
    return best;
}

export function correlation(a: number[], b: number[]): number {
    const n = a.length;
    const ma = a.reduce((s, v) => s + v, 0) / n;
    const mb = b.reduce((s, v) => s + v, 0) / n;
    let ab = 0;
    let aa = 0;
    let bb = 0;
    for (let i = 0; i < n; i++) {
        ab += (a[i] - ma) * (b[i] - mb);
        aa += (a[i] - ma) ** 2;
        bb += (b[i] - mb) ** 2;
    }
    return aa && bb ? ab / Math.sqrt(aa * bb) : 0;
}
