/** Terén z otevřených dlaždic Terrain Tiles (AWS Open Data, formát Terrarium). */
const URL_ = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
const EARTH = 40075016.686;

export interface Grid {
    n: number;
    /** krok sítě [m] ve středu oblasti */
    dx: number;
    lat: number;
    lon: number;
    /** levý horní roh a krok ve světových souřadnicích Mercatoru 0–1 */
    x0: number;
    y0: number;
    step: number;
}

export const toWorld = (lat: number, lon: number): [number, number] => {
    const s = Math.sin((lat * Math.PI) / 180);
    return [(lon + 180) / 360, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)];
};

export const fromWorld = (x: number, y: number): { lat: number; lon: number } => ({
    lon: x * 360 - 180,
    lat: (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI,
});

export function makeGrid(lat: number, lon: number, n: number, dx: number): Grid {
    const step = dx / (EARTH * Math.cos((lat * Math.PI) / 180));
    const [x, y] = toWorld(lat, lon);
    return { n, dx, lat, lon, step, x0: x - (n / 2) * step, y0: y - (n / 2) * step };
}

/** Poloha bodu v síti (desetinné indexy sloupce a řádku). */
export const toCell = (g: Grid, lat: number, lon: number): [number, number] => {
    const [x, y] = toWorld(lat, lon);
    return [(x - g.x0) / g.step, (y - g.y0) / g.step];
};

export const fromCell = (g: Grid, i: number, j: number) =>
    fromWorld(g.x0 + i * g.step, g.y0 + j * g.step);

const loadTile = (z: number, x: number, y: number): Promise<Uint8ClampedArray> =>
    new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            const c = document.createElement('canvas');
            c.width = c.height = 256;
            const ctx = c.getContext('2d', { willReadFrequently: true });
            if (!ctx) {
                reject(new Error('The browser did not allow the terrain to be read.'));
                return;
            }
            ctx.drawImage(img, 0, 0);
            resolve(ctx.getImageData(0, 0, 256, 256).data);
        };
        img.onerror = () => reject(new Error('The terrain could not be downloaded. Please try again.'));
        img.src = `${URL_}/${z}/${x}/${y}.png`;
    });

/** Průměrná výška [m n. m.] v každé buňce sítě. Moře má výšku 0. */
export async function loadTerrain(g: Grid): Promise<Float32Array> {
    const z = Math.min(12, Math.max(4, Math.ceil(Math.log2(1 / (g.step * 0.65 * 256)))));
    const px = 256 * 2 ** z;
    const max = 2 ** z;
    const tx0 = Math.floor((g.x0 * px) / 256);
    const ty0 = Math.max(0, Math.floor((g.y0 * px) / 256));
    const tx1 = Math.floor(((g.x0 + g.n * g.step) * px) / 256);
    const ty1 = Math.min(max - 1, Math.floor(((g.y0 + g.n * g.step) * px) / 256));
    const jobs: Promise<[string, Uint8ClampedArray]>[] = [];
    for (let y = ty0; y <= ty1; y++) {
        for (let x = tx0; x <= tx1; x++) {
            jobs.push(loadTile(z, ((x % max) + max) % max, y).then(d => [`${x}/${y}`, d]));
        }
    }
    const tiles = new Map(await Promise.all(jobs));
    const at = (X: number, Y: number): number => {
        const tx = Math.floor(X / 256);
        const ty = Math.floor(Y / 256);
        const t = tiles.get(`${tx}/${ty}`);
        if (!t) {
            return 0;
        }
        const o = ((Y - ty * 256) * 256 + (X - tx * 256)) * 4;
        return Math.max(0, t[o] * 256 + t[o + 1] + t[o + 2] / 256 - 32768);
    };
    const cell = g.step * px;
    const s = Math.max(2, Math.round(cell));
    const out = new Float32Array(g.n * g.n);
    for (let j = 0; j < g.n; j++) {
        for (let i = 0; i < g.n; i++) {
            let sum = 0;
            for (let b = 0; b < s; b++) {
                for (let a = 0; a < s; a++) {
                    sum += at(
                        Math.floor(g.x0 * px + (i + (a + 0.5) / s - 0.5) * cell),
                        Math.floor(g.y0 * px + (j + (b + 0.5) / s - 0.5) * cell),
                    );
                }
            }
            out[j * g.n + i] = sum / (s * s);
        }
    }
    return out;
}

/** Referenční hladina: spodní desetina výšek, tedy zhruba okolní nížina. */
export function referenceHeight(elev: Float32Array): number {
    const s = Float32Array.from(elev).sort();
    return Math.round(s[Math.floor(s.length * 0.1)]);
}

/** Výška nad referencí s plynulým zeslabením k okrajům, aby se výpočet na krajích nelámal. */
export function taper(elev: Float32Array, n: number, ref: number): Float32Array {
    const edge = n * 0.12;
    const f = (i: number) => {
        const d = Math.min(i, n - 1 - i) / edge;
        return d >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * d);
    };
    return elev.map((e, q) => Math.max(0, e - ref) * f(q % n) * f(Math.floor(q / n)));
}

/** Zhrubí síť 2 × 2 (pro rychlý výpočet časové řady). */
export function halve(a: Float32Array, n: number): Float32Array {
    const m = n / 2;
    const out = new Float32Array(m * m);
    for (let j = 0; j < m; j++) {
        for (let i = 0; i < m; i++) {
            const q = 2 * j * n + 2 * i;
            out[j * m + i] = (a[q] + a[q + 1] + a[q + n] + a[q + n + 1]) / 4;
        }
    }
    return out;
}

/**
 * Součinitel odporu povrchu podle průměrného sklonu: na rovině slabé tření, v členitých horách silné.
 * Hrubší síť sklony zahlazuje, proto se přepočítávají na síť 700 m.
 */
export function roughness(elev: Float32Array, n: number, dx: number): number {
    let sum = 0;
    let c = 0;
    for (let j = 1; j < n - 1; j++) {
        for (let i = 1; i < n - 1; i++) {
            const q = j * n + i;
            sum += Math.hypot(elev[q + 1] - elev[q - 1], elev[q + n] - elev[q - n]) / (2 * dx);
            c++;
        }
    }
    const slope = (sum / c) * Math.sqrt(dx / 700);
    return Math.min(0.03, Math.max(0.003, 0.003 + 0.09 * slope));
}
