import type { Profile } from './profile';
import { blendProfiles, ridgeWind, sample } from './profile';
import type { WaveField } from './solver';

/** Horní hranice výpočtu [m n. m.], běžná a v režimu do 30 km */
export const CEILING = 13000;
export const CEILING_HIGH = 30000;
/** Oblačnost nad touto výškou je už perleťová [m n. m.] */
const NACREOUS = 15000;
/** druhy vlnové oblačnosti */
export const CLOUD_KIND = { possible: 1, probable: 2, cap: 3, nacreous: 4 } as const;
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
    /** nadmořská výška, od které vzduch proudí; níž v údolích stojí */
    ref: number;
    /** dno údolí a výška hřebenů [m n. m.] */
    valley: number;
    ridge: number;
    /** horní hranice výpočtu [m n. m.] */
    top: number;
    /** slabší stoupání se nezobrazuje jako vlna [m/s] */
    show: number;
    /** rozestup uložených hladin [m] */
    lz: number;
    nl: number;
    /** w ve skutečné výšce */
    w: Float32Array[];
    /** vychýlení proudnice podle její PŮVODNÍ výšky */
    eta: Float32Array[];
    /** druh vlnového mraku podle CLOUD_KIND, 0 = žádný */
    cloud: Uint8Array[];
    /** 1 = vlna se tu pravděpodobně láme */
    brk: Uint8Array[];
    rotor: Float32Array;
    lambda: number;
    /** kde vlna zeslábne na polovinu své největší síly [m n. m.] */
    fade: Float32Array;
    /** pro každou hladinu index nejvyšší hladiny, kam sahá souvisle stoupající pruh; 0 = tady nestoupá */
    reach: Uint8Array[];
}

export type Tick = (done: number) => Promise<void> | void;

export const outLevels = (ref: number, dz: number, stride = 1, top = CEILING): number[] =>
    Array.from({ length: Math.ceil((top - ref) / (dz * stride)) + 2 }, (_, i) => i * stride);

/**
 * Plynulé váhy sondáží podle vzdálenosti. `upwind` je jednotkový směr proti větru v síti:
 * sondáže na návětrné straně váží víc, popisují vzduch, který na hory teprve přichází.
 */
export function soundingWeights(n: number, dx: number, offsets: [number, number][], width = 28000, upwind: [number, number] = [0, 0]): Float32Array[] {
    const s2 = 2 * width ** 2;
    const far = Math.max(1, ...offsets.map(([a, b]) => Math.hypot(a, b)));
    const side = offsets.map(([a, b]) => Math.exp((0.7 * (a * upwind[0] + b * upwind[1])) / far));
    const out = offsets.map(() => new Float32Array(n * n));
    for (let j = 0; j < n; j++) {
        for (let i = 0; i < n; i++) {
            const x = (i - n / 2) * dx;
            const y = (j - n / 2) * dx;
            const g = offsets.map(([a, b], p) => side[p] * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / s2));
            const sum = g.reduce((t, v) => t + v, 0);
            g.forEach((v, p) => (out[p][j * n + i] = v / sum));
        }
    }
    return out;
}

/**
 * Typická výška hřebenů [m n. m.] v zobrazené části. Z každého čtverce asi 5 km se vezme nejvyšší místo
 * a výšky nad údolím se zprůměrují tak, že vysoké hory rozhodují víc než pahorky mezi nimi.
 */
export function ridgeHeight(elev: Float32Array, n: number, valley: number): number {
    const [a, b] = inner(n);
    const size = Math.max(1, Math.round((7 * n) / 256));
    let s2 = 0;
    let s3 = 0;
    for (let y = a; y < b; y += size) {
        for (let x = a; x < b; x += size) {
            let h = 0;
            for (let j = y; j < Math.min(b, y + size); j++) {
                for (let i = x; i < Math.min(b, x + size); i++) {
                    h = Math.max(h, elev[j * n + i] - valley);
                }
            }
            s2 += h * h;
            s3 += h * h * h;
        }
    }
    return valley + (s2 > 0 ? s3 / s2 : 0);
}

/** Je vzduch vychýlený o `up` v mraku? Vrací, kolik stupňů chybí do nasycení, NaN = bez mraku. */
const deficitIn = (spread: number, up: number): number => {
    const d = spread - 0.008 * up;
    return d < 0.5 && (spread < 1 || up > 30) ? d : NaN;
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

/** Klouzavý průměr v okně 2r + 1, třikrát za sebou: ponechá jen útvary širší než vlny. */
function wideMean(a: Float32Array, n: number, r: number) {
    const line = new Float64Array(n);
    for (let pass = 0; pass < 6; pass++) {
        const step = pass % 2 ? n : 1;
        const next = pass % 2 ? 1 : n;
        for (let j = 0; j < n; j++) {
            const o = j * next;
            for (let i = 0; i < n; i++) {
                line[i] = a[o + i * step];
            }
            let sum = line[0] * (r + 1);
            for (let i = 1; i <= r; i++) {
                sum += line[Math.min(n - 1, i)];
            }
            for (let i = 0; i < n; i++) {
                a[o + i * step] = sum / (2 * r + 1);
                sum += line[Math.min(n - 1, i + r + 1)] - line[Math.max(0, i - r)];
            }
        }
    }
}

/** Největší hodnota ve čtverci 2r + 1 kolem každé buňky. */
function maxAround(a: Float32Array, n: number, r: number) {
    const line = new Float32Array(n);
    const at = new Int32Array(n);
    for (let pass = 0; pass < 2; pass++) {
        const step = pass ? n : 1;
        const next = pass ? 1 : n;
        for (let j = 0; j < n; j++) {
            const o = j * next;
            for (let i = 0; i < n; i++) {
                line[i] = a[o + i * step];
            }
            // fronta kandidátů na maximum, od největšího
            let head = 0;
            let tail = 0;
            for (let i = 0; i < n + r; i++) {
                if (i < n) {
                    while (tail > head && line[at[tail - 1]] <= line[i]) {
                        tail--;
                    }
                    at[tail++] = i;
                }
                const c = i - r;
                if (c >= 0) {
                    while (at[head] < c - r) {
                        head++;
                    }
                    a[o + c * step] = line[at[head]];
                }
            }
        }
    }
}

/** Vychýlení vzduchu, který je právě ve výšce Z nad referencí. */
function dispAt(eta: Float32Array[], lz: number, nl: number, q: number, Z: number): number {
    let k = Math.min(nl - 2, Math.max(0, Math.floor(Z / lz)));
    while (k > 0 && k * lz + eta[k][q] > Z) {
        k--;
    }
    while (k < nl - 2 && (k + 1) * lz + eta[k + 1][q] < Z) {
        k++;
    }
    const z0 = k * lz + eta[k][q];
    const z1 = (k + 1) * lz + eta[k + 1][q];
    const t = Math.min(1, Math.max(0, (Z - z0) / (z1 - z0)));
    return eta[k][q] * (1 - t) + eta[k + 1][q] * t;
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
    elev: Float32Array, profs: Profile[], weights: Float32Array[], field: WaveField, lambda: number,
    area: { valley?: number; top?: number; show?: number } = {}, tick?: Tick,
): Promise<Scene> {
    const { n, dx, w, eta } = field;
    const nn = n * n;
    const nl = field.levels.length;
    const dz = profs[0].dz;
    const stride = field.levels[1] - field.levels[0];
    const lz = dz * stride;
    const ref = profs[0].ref;
    const { valley = ref, top = CEILING, show = 0.5 } = area;
    const ridge = ridgeHeight(elev, n, valley);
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

    // 2) převod na skutečné výšky
    const z = new Float64Array(nl);
    const wc = new Float64Array(nl);
    const bc = new Uint8Array(nl);
    for (let q = 0; q < nn; q++) {
        if (tick && q % (n * 4) === 0) {
            await tick(0.4 + (0.3 * q) / nn);
        }
        // co výpočtu u země chybí (průměr oblasti, vyhlazení, okraje), doplníme s útlumem do výšky
        const miss = Math.max(elev[q], ref) - ref - eta[0][q];
        for (let k = 0; k < nl; k++) {
            const e = eta[k][q] + miss * Math.exp((-k * lz) / 2500);
            z[k] = k * lz + Math.max(-1500, Math.min(2500, e));
            if (k && z[k] < z[k - 1] + 0.15 * lz) {
                z[k] = z[k - 1] + 0.15 * lz;
            }
            eta[k][q] = z[k] - k * lz;
            wc[k] = w[k][q];
            bc[k] = brk[k][q];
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
        }
    }

    // 3) mraky: jen ty, které vytvořila vlna nebo přetékání hřebene
    const up = new Float32Array(nn);
    const broad = new Float32Array(nn);
    const spreadFrom = (q: number, z0: number) => {
        const x = Math.min(prof.nz - 1.001, Math.max(0, z0 / dz));
        const i = Math.floor(x);
        let v = 0;
        for (let p = 0; p < np; p++) {
            const a = profs[p].spread;
            v += (np > 1 ? weights[p][q] : 1) * (a[i] + (a[i + 1] - a[i]) * (x - i));
        }
        return v;
    };
    const high = valley + 0.55 * (ridge - valley);
    for (let k = 0; k < nl; k++) {
        await tick?.(0.7 + (0.2 * k) / nl);
        const Z = k * lz;
        for (let q = 0; q < nn; q++) {
            up[q] = dispAt(eta, lz, nl, q, Z);
        }
        broad.set(up);
        wideMean(broad, n, Math.round(12000 / dx));
        for (let q = 0; q < nn; q++) {
            const z = Z + ref;
            if (z < elev[q]) {
                continue;
            }
            const d = deficitIn(spreadFrom(q, Z - up[q]), up[q]);
            if (d !== d) {
                continue;
            }
            // čepice leží na hřebeni; bez zdvihu přes hory by nevznikla
            if (elev[q] > high && z < elev[q] + 900) {
                const calm = deficitIn(spreadFrom(q, Z), 0);
                cloud[k][q] = calm === calm ? 0 : CLOUD_KIND.cap;
                continue;
            }
            // nízká oblačnost v údolích s vlnou nesouvisí a spolehlivě ji spočítat nejde
            if (z < ridge) {
                continue;
            }
            // co by vzniklo i jen širokým zdvihem přes celé pohoří, není vlnový mrak
            const b = deficitIn(spreadFrom(q, Z - broad[q]), broad[q]);
            if (b !== b) {
                cloud[k][q] = z > NACREOUS ? CLOUD_KIND.nacreous : d < -0.8 ? CLOUD_KIND.probable : CLOUD_KIND.possible;
            }
        }
    }

    // 4) strop vlny: kde zeslábne na polovinu své největší síly. Síla je rychlost opravená o řídnutí vzduchu.
    const fade = new Float32Array(nn).fill(top);
    const best = new Float32Array(nn);
    const open = new Uint8Array(nn).fill(1);
    const before = new Float32Array(nn);
    const env = new Float32Array(nn);
    const around = Math.max(1, Math.round((11 * n) / 256));
    for (let k = 0; k < nl; k++) {
        await tick?.(0.9 + (0.08 * k) / nl);
        const z = ref + k * lz;
        if (z < ridge) {
            continue;
        }
        const thin = prof.thin?.[Math.min(prof.nz - 1, field.levels[k])] ?? Math.exp((k * lz) / 17000);
        for (let q = 0; q < nn; q++) {
            env[q] = Math.abs(w[k][q]) / thin;
        }
        maxAround(env, n, around);
        for (let q = 0; q < nn; q++) {
            const v = env[q];
            if (v > best[q]) {
                best[q] = v;
                open[q] = 1;
                fade[q] = top;
            } else if (open[q] && v < 0.5 * best[q]) {
                const f = (before[q] - 0.5 * best[q]) / Math.max(1e-6, before[q] - v);
                fade[q] = Math.min(top, z - lz + lz * Math.min(1, Math.max(0, f)));
                open[q] = 0;
            }
            before[q] = v;
        }
    }
    wideMean(fade, n, Math.max(1, Math.round((2 * n) / 256)));

    // 5) kam až souvisle sahá stoupající pruh; s výškou se smí naklánět o buňku na každých 200 m
    const reach = w.map(() => new Uint8Array(nn));
    const step = Math.max(1, Math.round((stride * n) / 256));
    const rise = show / 2;
    for (let k = nl - 1; k >= 0; k--) {
        const W = w[k];
        const above = reach[k + 1];
        const R = reach[k];
        for (let j = 0; j < n; j++) {
            for (let i = 0; i < n; i++) {
                const q = j * n + i;
                if (W[q] < rise) {
                    continue;
                }
                let r = k + 1;
                if (above) {
                    for (let y = Math.max(0, j - step); y <= Math.min(n - 1, j + step); y += step) {
                        for (let x = Math.max(0, i - step); x <= Math.min(n - 1, i + step); x += step) {
                            r = Math.max(r, above[y * n + x]);
                        }
                    }
                }
                R[q] = r;
            }
        }
    }

    // Zpomalení na návětří je blokování, ne rotor. Rotor hledáme jen za vyšším terénem,
    // ve slabém větru je zpomalení běžné a neškodné.
    const wind = ridgeWind(prof, valley, ridge);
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
    return { n, dx, elev, profs, weights, prof, ref, valley, ridge, top, show, lz, nl, w, eta, cloud, brk, rotor, lambda, fade, reach };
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
    // pod touto výškou vzduch v údolí stojí
    return s.elev.map((e, q) => (e > alt ? NaN : alt < s.ref ? 0 : A[q] * (1 - t) + B[q] * t));
}

/** Vychýlení vzduchu ve výšce alt proti průměru oblasti, pod terénem NaN. */
export function shapeMap(s: Scene, alt: number): Float32Array {
    const Z = alt - s.ref;
    const out = new Float32Array(s.n * s.n);
    const [a, b] = inner(s.n);
    let sum = 0;
    let cnt = 0;
    for (let q = 0; q < out.length; q++) {
        if (s.elev[q] > alt || alt < s.ref) {
            out[q] = NaN;
            continue;
        }
        out[q] = dispAt(s.eta, s.lz, s.nl, q, Z);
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

/** Výška [m n. m.] v každé buňce, NaN = nic */
export type AltitudeMap = Float32Array;

/** Strop vlny ve stoupajících pruzích zvolené výšky. Jinde NaN. */
export function topMap(s: Scene, alt: number): AltitudeMap {
    const w = wMap(s, alt);
    const k = Math.min(s.nl - 1, Math.max(0, Math.round((alt - s.ref) / s.lz)));
    return w.map((v, q) => {
        if (!(v >= s.show * 0.8)) {
            return NaN;
        }
        const r = s.reach[k][q];
        const strip = r ? levelZ(s, r - 1) + s.lz / 2 : alt;
        return Math.max(alt, s.elev[q], Math.min(s.top, s.fade[q], strip));
    });
}

/** Nejnižší výška, kde se vlna pravděpodobně láme. */
export function breakMap(s: Scene): AltitudeMap {
    const nn = s.n * s.n;
    const top = new Float32Array(nn).fill(NaN);
    for (let q = 0; q < nn; q++) {
        for (let k = 0; k < s.nl && levelZ(s, k) <= s.top; k++) {
            if (s.brk[k][q]) {
                top[q] = levelZ(s, k);
                break;
            }
        }
    }
    return top;
}

export const breakAt = (s: Scene, alt: number): Uint8Array => s.brk[Math.round(Math.min(s.nl - 1, Math.max(0, (alt - s.ref) / s.lz)))];

/** Druh vlnového mraku kdekoli nad místem (CLOUD_KIND), perleťový má přednost jen tam, kde jiný není. */
export function cloudMap(s: Scene): Uint8Array {
    const { n } = s;
    const out = new Uint8Array(n * n);
    for (let k = 0; k < s.nl && levelZ(s, k) <= s.top; k++) {
        const c = s.cloud[k];
        for (let q = 0; q < c.length; q++) {
            if (c[q] && (!out[q] || (c[q] === CLOUD_KIND.probable && out[q] === CLOUD_KIND.possible))) {
                out[q] = c[q];
            }
        }
    }
    // osamocené buňky jsou jen šum výpočtu
    return out.map((v, q) => {
        const i = q % n;
        const j = Math.floor(q / n);
        if (!v || !i || !j || i === n - 1 || j === n - 1) {
            return v;
        }
        let c = 0;
        for (const d of [-n - 1, -n, -n + 1, -1, 1, n - 1, n, n + 1]) {
            c += out[q + d] ? 1 : 0;
        }
        return c >= 5 ? v : 0;
    });
}

/** Vrstvy mraků nad bodem: [spodní hranice, horní hranice, druh]. */
export function cloudLayers(s: Scene, q: number): [number, number, number][] {
    const out: [number, number, number][] = [];
    const lens = (c: number) => c === CLOUD_KIND.possible || c === CLOUD_KIND.probable;
    for (let k = 0; k < s.nl; k++) {
        const c = s.cloud[k][q];
        const last = out[out.length - 1];
        const z = levelZ(s, k);
        if (!c) {
            continue;
        }
        if (last && last[1] === z - s.lz / 2 && (last[2] === c || (lens(last[2]) && lens(c)))) {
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
    const { ridge } = s;
    let maxW = 0;
    let maxAlt = 0;
    let rot = 0;
    for (let j = a; j < b; j++) {
        for (let i = a; i < b; i++) {
            const q = j * n + i;
            if (s.rotor[q] > 0.8) {
                rot++;
            }
        }
    }
    let breakAlt = NaN;
    for (let k = 1; k < s.nl && levelZ(s, k) <= s.top; k++) {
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
        if (breakAlt !== breakAlt && cnt * s.dx * s.dx > (s.dx > 1500 ? 45e6 : 5e6)) {
            breakAlt = z;
        }
    }
    const wind = ridgeWind(p, s.valley, ridge);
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
        nonlin: (N * (ridge - s.valley)) / U,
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
    /** strop vlny ve stoupajících pruzích, jinde NaN */
    top: number[];
    /** vítr podél řezu v každé hladině [m/s], kladně po směru řezu */
    along: number[];
}

export function crossSection(s: Scene, x: number, y: number, dir: number, half = 45, tops?: AltitudeMap): Section {
    const { n } = s;
    const a = (dir * Math.PI) / 180;
    // směr PO větru; řádky rostou k jihu
    const ex = -Math.sin(a);
    const ey = Math.cos(a);
    const cols = 181;
    const out: Section = {
        dist: [], elev: [], rotor: [], w: [], eta: [], cloud: [], brk: [], cells: [],
        z: Array.from({ length: s.nl }, (_, k) => levelZ(s, k)),
        top: [],
        along: Array.from({ length: s.nl }, (_, k) => {
            const z = levelZ(s, k);
            // v síti míří řádky k jihu, vítr v k severu
            return sample(s.prof, s.prof.u, z) * ex - sample(s.prof, s.prof.v, z) * ey;
        }),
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
        out.top.push(tops ? tops[q] : NaN);
    }
    return out;
}

/** Obvyklá velikost kmitu [m] na každé hladině profilu, z řešení s hladinami `levels`. */
export function amplitudes(f: WaveField, nz: number): Float64Array {
    const { n, levels } = f;
    const [a, b] = inner(n, 0.2);
    const at = f.eta.map(e => {
        const v: number[] = [];
        for (let j = a; j < b; j++) {
            for (let i = a; i < b; i++) {
                v.push(e[j * n + i]);
            }
        }
        const m = v.reduce((x, y) => x + y, 0) / v.length;
        // sinusovka se střední kvadratickou odchylkou σ má amplitudu √2·σ
        return Math.min(500, Math.sqrt((2 * v.reduce((x, y) => x + (y - m) ** 2, 0)) / v.length));
    });
    return Float64Array.from({ length: nz }, (_, k) => {
        let i = 0;
        while (i < levels.length - 2 && levels[i + 1] < k) {
            i++;
        }
        const t = Math.min(1, Math.max(0, (k - levels[i]) / (levels[i + 1] - levels[i])));
        return at[i] * (1 - t) + at[i + 1] * t;
    });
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
