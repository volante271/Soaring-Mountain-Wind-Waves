import type { Profile } from './profile';
import { sample, windAt } from './profile';
import type { WaveField } from './solver';

export interface Scene {
    n: number;
    elev: Float32Array;
    prof: Profile;
    /** w ve skutečné výšce, eta podle PŮVODNÍ výšky proudnice */
    field: WaveField;
    /** vychýlení vzduchu, který je právě v dané skutečné výšce [m] */
    disp: Float32Array[];
}

/**
 * Lineární řešení chápeme podél proudnic: vzduch z výšky z₀ je v z₀ + η(x, z₀).
 * Nejnižší proudnice tak přesně kopíruje terén. Tady pole převedeme na skutečné výšky.
 * Bez toho by nad vysokým hřebenem vyšla fáze vlny posunutá.
 */
export function buildScene(elev: Float32Array, n: number, prof: Profile, field: WaveField, windDir: number): Scene {
    const nl = field.levels.length;
    const { dz, ref } = prof;
    const nn = n * n;
    const w = field.w.map(() => new Float32Array(nn));
    const disp = field.w.map(() => new Float32Array(nn));
    const z = new Float64Array(nl);
    for (let q = 0; q < nn; q++) {
        // co výpočtu u země chybí (průměr oblasti, vyhlazení, okraje), doplníme s útlumem do výšky
        const miss = elev[q] - ref - field.eta[0][q];
        for (let k = 0; k < nl; k++) {
            const e = field.eta[k][q] + miss * Math.exp((-k * dz) / 2500);
            z[k] = k * dz + Math.max(-1500, Math.min(2500, e));
            if (k && z[k] < z[k - 1] + 0.15 * dz) {
                z[k] = z[k - 1] + 0.15 * dz;
            }
            field.eta[k][q] = z[k] - k * dz;
        }
        let i = 0;
        for (let k = 0; k < nl; k++) {
            const Z = k * dz;
            while (i < nl - 2 && z[i + 1] < Z) {
                i++;
            }
            const t = Math.min(1, Math.max(0, (Z - z[i]) / (z[i + 1] - z[i])));
            w[k][q] = field.w[i][q] * (1 - t) + field.w[i + 1][q] * t;
            disp[k][q] = field.eta[i][q] * (1 - t) + field.eta[i + 1][q] * t;
        }
    }

    // Zpomalení na návětří je blokování, ne rotor. Rotor hledáme jen za vyšším terénem.
    const a = (windDir * Math.PI) / 180;
    const ux = Math.sin(a);
    const uy = -Math.cos(a);
    const rotor = field.rotor.map((r, q) => {
        if (r <= 0.5) {
            return r;
        }
        const x = q % n;
        const y = Math.floor(q / n);
        for (let c = 1; c * field.dx < 30000; c++) {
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
    return { n, elev, prof, field: { ...field, w, rotor }, disp };
}

/** Nejvyšší výška, kterou zobrazujeme [m nad referencí] */
export const OUT_LEVELS = Array.from({ length: 51 }, (_, i) => i);

/** Spodní index hladiny a váha pro nadmořskou výšku. */
function lev(s: Scene, alt: number): [number, number] {
    const x = Math.min(
        s.field.levels.length - 1.001,
        Math.max(0, (alt - s.prof.ref) / s.prof.dz),
    );
    const k = Math.floor(x);
    return [k, x - k];
}

/** Vertikální rychlost ve výšce alt, pod terénem NaN. */
export function wMap(s: Scene, alt: number): Float32Array {
    const [k, t] = lev(s, alt);
    const A = s.field.w[k];
    const B = s.field.w[k + 1];
    return s.elev.map((e, q) => (e > alt ? NaN : A[q] * (1 - t) + B[q] * t));
}

/** Vznikne tu vlnový mrak? Vzduch vystoupal víc, než kolik chybělo do nasycení (asi 8 K/km). */
const saturated = (p: Profile, k: number, up: number) =>
    up > 0 && up > sample(p, p.spread, p.ref + k * p.dz - up) / 0.008;

export const cloudy = (s: Scene, k: number, q: number): boolean => saturated(s.prof, k, s.disp[k][q]);

export interface Climb {
    /** dosažitelná výška [m n. m.], NaN = nestoupá */
    top: Float32Array;
    /** 1 = stoupání vede do mraku */
    cloud: Uint8Array;
}

/** Kam až vynese téměř svislé stoupání z výšky alt při daném klesání kluzáku. */
export function climbMap(s: Scene, alt: number, sink: number): Climb {
    const nn = s.n * s.n;
    const top = new Float32Array(nn).fill(NaN);
    const cloud = new Uint8Array(nn);
    const nl = s.field.levels.length;
    const { ref, dz } = s.prof;
    const [k0, t0] = lev(s, alt);
    for (let q = 0; q < nn; q++) {
        if (s.elev[q] > alt) {
            continue;
        }
        let prev = s.field.w[k0][q] * (1 - t0) + s.field.w[k0 + 1][q] * t0;
        if (prev <= sink) {
            continue;
        }
        let zPrev = Math.max(alt, ref);
        let z = zPrev;
        for (let k = k0 + 1; k < nl; k++) {
            const zk = ref + k * dz;
            const w = s.field.w[k][q];
            if (w <= sink) {
                z = zPrev + ((prev - sink) / (prev - w)) * (zk - zPrev);
                break;
            }
            z = zk;
            if (cloudy(s, k, q)) {
                cloud[q] = 1;
                break;
            }
            prev = w;
            zPrev = zk;
        }
        if (z - alt >= 100) {
            top[q] = z;
        }
    }
    return { top, cloud };
}

/** Nejvyšší výška s dostatečným stoupáním kdekoli nad alt. */
export function ceilingMap(s: Scene, alt: number, sink: number): Climb {
    const nn = s.n * s.n;
    const top = new Float32Array(nn).fill(NaN);
    const cloud = new Uint8Array(nn);
    const { ref, dz } = s.prof;
    for (let q = 0; q < nn; q++) {
        for (let k = s.field.levels.length - 1; k >= 0; k--) {
            const z = ref + k * dz;
            if (z < alt || z < s.elev[q]) {
                break;
            }
            if (s.field.w[k][q] > sink) {
                top[q] = z;
                cloud[q] = cloudy(s, k, q) ? 1 : 0;
                break;
            }
        }
    }
    return { top, cloud };
}

export interface Diagnostics {
    ridge: number;
    wind: { speed: number; dir: number };
    /** N·H/U: nad 1 se vlny lámou a lineární model přehání */
    nonlin: number;
    /** délka volné vlny 2πU/N [km] */
    lambda: number;
    trapped: boolean;
    maxW: number;
    maxAlt: number;
    rotorShare: number;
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
            if (Math.hypot(i - n / 2, j - n / 2) * s.field.dx < 25000) {
                hs.push(s.elev[q]);
            }
            if (s.field.rotor[q] > 0.8) {
                rot++;
            }
        }
    }
    hs.sort((x, y) => x - y);
    const ridge = hs[Math.floor(hs.length * 0.98)];
    for (let k = 1; k < s.field.levels.length; k++) {
        const z = p.ref + k * p.dz;
        if (z < ridge) {
            continue;
        }
        const w = s.field.w[k];
        for (let j = a; j < b; j++) {
            for (let i = a; i < b; i++) {
                if (w[j * n + i] > maxW) {
                    maxW = w[j * n + i];
                    maxAlt = z;
                }
            }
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
        lambda: (2 * Math.PI * U) / N / 1000,
        trapped: mean(l2, ridge, ridge + 1500) > 2 * mean(l2, ridge + 3000, ridge + 6000),
        maxW,
        maxAlt,
        rotorShare: rot / ((b - a) * (b - a)),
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
    cloud: boolean[][];
    z: number[];
    /** krajní body v síti */
    ends: [[number, number], [number, number]];
}

export function crossSection(s: Scene, x: number, y: number, dir: number, half = 45): Section {
    const { n, prof: p, field: f } = s;
    const a = (dir * Math.PI) / 180;
    // směr PO větru; řádky rostou k jihu
    const ex = -Math.sin(a);
    const ey = Math.cos(a);
    const cols = 181;
    const out: Section = {
        dist: [], elev: [], rotor: [], w: [], eta: [], cloud: [],
        z: f.levels.map(k => p.ref + k * p.dz),
        ends: [[0, 0], [0, 0]],
    };
    const [lo, hi] = [1, n - 2];
    for (let c = 0; c < cols; c++) {
        const d = -half + (2 * half * c) / (cols - 1);
        const cx = x + (ex * d * 1000) / f.dx;
        const cy = y + (ey * d * 1000) / f.dx;
        if (cx < lo || cy < lo || cx > hi || cy > hi) {
            continue;
        }
        if (!out.dist.length) {
            out.ends[0] = [cx, cy];
        }
        out.ends[1] = [cx, cy];
        const eta = f.eta.map(e => bilinear(e, n, cx, cy));
        out.dist.push(d);
        out.elev.push(bilinear(s.elev, n, cx, cy));
        out.rotor.push(bilinear(f.rotor, n, cx, cy));
        out.w.push(f.w.map(e => bilinear(e, n, cx, cy)));
        out.eta.push(eta);
        out.cloud.push(s.disp.map((e, k) => saturated(p, k, bilinear(e, n, cx, cy))));
    }
    return out;
}
