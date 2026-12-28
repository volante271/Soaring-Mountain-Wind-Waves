import type { AltitudeMap, Section } from './analysis';
import { bilinear, CLOUD_KIND, inner } from './analysis';

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as RGB;
/** Stupně svislé rychlosti [m/s]: jemné u slabých vln, nad posledním jedna výrazná barva pro každý směr. */
export const W_STOPS = [0, 0.3, 1, 2, 4, 8];
export const W_MAX = W_STOPS[W_STOPS.length - 1];
/** pod touto hodnotou je mapa průhledná [m/s] a [m] */
const W_MIN = W_STOPS[1];
/** stupně vychýlení [m] */
export const SHAPE_STOPS = [0, 25, 50, 100, 250, 500, 1000];
const SHAPE_MIN = SHAPE_STOPS[1];
/** stoupání signální oranžová, klesání nenápadná šedá */
const UP = ['#f4f4f2', '#ffcb9c', '#ff9f4d', '#ff7a14', '#f55800', '#b52b00'].map(hex);
const DOWN = ['#f4f4f2', '#cfcfcf', '#adadad', '#8c8c8c', '#6c6c6c', '#4a4a4a'].map(hex);
/** mimo stupnici: stoupání žluté, klesání černé */
export const EXTREME_LIFT = '#ffe600';
export const EXTREME_SINK = '#000000';
const EXTREME_LIFT_RGB = hex(EXTREME_LIFT);
const EXTREME_SINK_RGB = hex(EXTREME_SINK);
/** tvar vlny: hřbet oranžový, údolí fialové */
const CREST = ['#f4f4f2', '#fdd9a0', '#f9bd64', '#ee9a2c', '#d47410', '#a85206', '#6b2f02'].map(hex);
const TROUGH = ['#f4f4f2', '#d3c8ee', '#b5a3e0', '#9379cf', '#7050b5', '#4f2e93', '#2f125f'].map(hex);
export const CLOUD = '#1459d6';
/** perleťové oblaky */
export const NACRE = '#d63fa8';
/** klesající vzduch ve vrstvě Wave top */
export const SINKING = '#787878';
/** pod úrovní hřebenů se nic nekreslí */
const BLANK = '#eeeeea';
export const BREAK = '#7a1fff';
/** rámeček spočtené oblasti */
export const FRAME = '#ff1493';

const ramp = (r: RGB[], t: number): RGB => {
    const x = Math.min(0.9999, Math.max(0, t)) * (r.length - 1);
    const i = Math.floor(x);
    return [0, 1, 2].map(c => r[i][c] + (r[i + 1][c] - r[i][c]) * (x - i)) as RGB;
};
/** Barva podle nerovnoměrných stupňů: mezi sousedními stupni plynulý přechod. */
const stepped = (stops: number[], colors: RGB[], v: number): RGB => {
    let i = 0;
    while (i < stops.length - 2 && v > stops[i + 1]) {
        i++;
    }
    return ramp(colors, (i + Math.min(1, (v - stops[i]) / (stops[i + 1] - stops[i]))) / (stops.length - 1));
};
export const wColor = (w: number): RGB => {
    const v = Math.abs(w);
    if (v > W_MAX) {
        return w > 0 ? EXTREME_LIFT_RGB : EXTREME_SINK_RGB;
    }
    return stepped(W_STOPS, w >= 0 ? UP : DOWN, v);
};
export const shapeColor = (h: number): RGB => stepped(SHAPE_STOPS, h >= 0 ? CREST : TROUGH, Math.abs(h));
export const css = (c: RGB) => `rgb(${c.map(Math.round).join(',')})`;
/** legenda má stupně rozložené rovnoměrně */
export const wLegend = `linear-gradient(90deg,${[...DOWN.slice(1).reverse(), ...UP].map(css).join(',')})`;
export const shapeLegend = `linear-gradient(90deg,${[...TROUGH.slice(1).reverse(), ...CREST].map(css).join(',')})`;

/** Barvy výšek z mapy ADS-B Exchange (tar1090) do 15,5 km: [výška ve stopách, odstín], [odstín, světlost]. */
const ALT_HUE = [[0, 20], [2000, 32.5], [4000, 43], [6000, 54], [8000, 72], [9000, 85], [11000, 140], [40000, 300], [51000, 360]];
const HUE_LIGHT = [
    [0, 53], [20, 50], [32, 54], [40, 52], [46, 51], [50, 46], [60, 43], [80, 41], [140, 41], [160, 40], [180, 40],
    [190, 44], [198, 50], [200, 58], [240, 58], [255, 55], [266, 55], [270, 58], [280, 58], [290, 47], [300, 43],
    [310, 48], [320, 48], [340, 52], [360, 53],
];
const lookup = (t: number[][], x: number): number => {
    if (x <= t[0][0]) {
        return t[0][1];
    }
    for (let i = 1; i < t.length; i++) {
        if (x <= t[i][0]) {
            return t[i - 1][1] + ((t[i][1] - t[i - 1][1]) * (x - t[i - 1][0])) / (t[i][0] - t[i - 1][0]);
        }
    }
    return t[t.length - 1][1];
};
/** Pokračování do 30 km: čím tmavší červená, tím výš [m, barva]. */
const ALT_HIGH: [number, RGB][] = [
    [15545, [241, 30, 30]], [19000, [196, 14, 28]], [23000, [140, 10, 30]], [27000, [92, 8, 30]], [30000, [58, 6, 26]],
];
/** Barva nadmořské výšky v metrech. */
export const altColor = (m: number): RGB => {
    if (m > ALT_HIGH[0][0]) {
        const x = Math.min(m, 30000);
        const i = Math.min(ALT_HIGH.length - 2, ALT_HIGH.findIndex(([z], k) => k < ALT_HIGH.length - 1 && x <= ALT_HIGH[k + 1][0] && x >= z));
        const [[z0, a], [z1, b]] = [ALT_HIGH[i], ALT_HIGH[i + 1]];
        return [0, 1, 2].map(c => a[c] + ((b[c] - a[c]) * (x - z0)) / (z1 - z0)) as RGB;
    }
    const h = lookup(ALT_HUE, m / 0.3048);
    const l = lookup(HUE_LIGHT, h) / 100;
    const a = 0.88 * Math.min(l, 1 - l);
    return [0, 8, 4].map(n => {
        const k = (n + h / 30) % 12;
        return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
    }) as RGB;
};
/** Tmavý obrys a vyšší krytí skvrn, pro použití na barevném podkladu. */
const HIGHLIGHT = false;
export const altLegend = (top: number) =>
    `linear-gradient(90deg,${Array.from({ length: 61 }, (_, i) => css(altColor((top * i) / 60))).join(',')})`;

export type MapLayer =
    /** brk = místa lámání ve zvolené výšce */
    | { kind: 'field'; data: Float32Array; shape: boolean; brk: Uint8Array }
    | { kind: 'height'; data: AltitudeMap }
    /** strop vlny; w = svislá rychlost ve zvolené výšce, show = od jaké rychlosti se kreslí */
    | { kind: 'top'; data: AltitudeMap; w: Float32Array; show: number; crown: Float32Array };

/** Obrázek vnitřní části oblasti (okraje výpočtu se nezobrazují). */
export function drawMap(layer: MapLayer, n: number, clouds: Uint8Array | null): HTMLCanvasElement {
    const S = n > 300 ? 3 : 4;
    const [a, b] = inner(n);
    const size = (b - a) * S;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d') as CanvasRenderingContext2D;
    const img = ctx.createImageData(size, size);
    const put = (o: number, rgb: RGB, alpha: number) => {
        img.data[o] = rgb[0];
        img.data[o + 1] = rgb[1];
        img.data[o + 2] = rgb[2];
        img.data[o + 3] = alpha;
    };
    /** Přikreslí barvu přes to, co už v obrazovém bodu je. */
    const over = (o: number, rgb: RGB, a: number) => {
        const under = img.data[o + 3] / 255;
        const out = a + under * (1 - a);
        for (let c = 0; c < 3; c++) {
            img.data[o + c] = (rgb[c] * a + img.data[o + c] * under * (1 - a)) / out;
        }
        img.data[o + 3] = out * 255;
    };
    const cloud = hex(CLOUD);
    const nacre = hex(NACRE);
    const sinking = hex(SINKING);
    const white: RGB = [255, 255, 255];
    const brk = hex(BREAK);
    const near = (gx: number, gy: number) => Math.round(gy) * n + Math.round(gx);
    /** Leží obrazový bod uvnitř příznaku těsně u jeho okraje? */
    const edge = (f: (q: number) => boolean, gx: number, gy: number, w = 1) =>
        f(near(gx, gy)) && !(f(near(gx + w / S, gy)) && f(near(gx - w / S, gy)) && f(near(gx, gy + w / S)) && f(near(gx, gy - w / S)));
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            // hodnota buňky platí v jejím středu na celočíselném indexu
            const gx = a + (x + 0.5) / S;
            const gy = a + (y + 0.5) / S;
            const o = (y * size + x) * 4;
            const q = near(gx, gy);
            if (layer.kind === 'field') {
                const v = bilinear(layer.data, n, gx, gy);
                if (layer.brk[q] && edge(c => layer.brk[c] > 0, gx, gy, 2)) {
                    put(o, brk, 255);
                } else if (v === v) {
                    // hodnoty kolem nuly nic neříkají, mapa pod nimi zůstává čistá
                    const m = Math.abs(v);
                    const min = layer.shape ? SHAPE_MIN : W_MIN;
                    if (m >= min) {
                        const rgb = layer.shape ? shapeColor(v) : wColor(v);
                        put(o, rgb, Math.min(235, 165 + ((m / min - 1) / 3) * 70));
                    }
                }
            } else if (layer.kind === 'top') {
                const v = bilinear(layer.w, n, gx, gy);
                const f = Math.min(1, Math.max(0, (Math.abs(v) / layer.show - 0.8) / 0.4));
                if (v < 0 && f > 0 && layer.crown[q] === layer.crown[q]) {
                    put(o, sinking, 155 * f);
                } else if (v > 0 && f > 0) {
                    // na okraji pruhu chybí hodnota některé ze sousedních buněk
                    const smooth = bilinear(layer.data, n, gx, gy);
                    const top = smooth === smooth ? smooth : layer.data[q];
                    if (top === top) {
                        put(o, altColor(top), 224 * f);
                    }
                }
            } else if (layer.kind === 'height') {
                const top = layer.data;
                const v = top[q];
                if (v === v) {
                    if (HIGHLIGHT && edge(c => top[c] === top[c], gx, gy)) {
                        put(o, [20, 20, 20], 235);
                    } else {
                        put(o, altColor(v), HIGHLIGHT ? 235 : 215);
                    }
                }
            }
            // mraky leží přes vrstvu: slabá výplň a modrý obrys s bílým lemem, aby byl vidět i na modré
            if (clouds?.[q]) {
                const rgb = clouds[q] === CLOUD_KIND.nacreous ? nacre : cloud;
                const any = (c: number) => clouds[c] > 0;
                if (edge(any, gx, gy)) {
                    over(o, rgb, 1);
                } else if (edge(any, gx, gy, 2)) {
                    over(o, white, 0.75);
                } else {
                    over(o, rgb, clouds[q] === CLOUD_KIND.possible ? 0.13 : 0.24);
                }
            }
        }
    }
    ctx.putImageData(img, 0, 0);
    return c;
}

export interface SectionView {
    dAt: (px: number) => number;
    zAt: (px: number) => number;
    /** svislá poloha čáry stropu [px] */
    topAt: (z: number) => number;
    /** kolikrát je svislé měřítko nataženo */
    stretch: number;
}

export interface SectionOptions {
    width: number;
    height: number;
    zMin: number;
    zMax: number;
    alt: number;
    /** nad touto výškou jsou vstupní data jen odhad */
    topData: number;
    /** kreslit vlnové mraky */
    clouds: boolean;
    /** výška hřebenů; pod ní se kreslí jen terén */
    ridge: number;
    /** popis větru */
    wind: string;
    /** jen barvy a terén, bez proudnic, mraků a lámání */
    plain?: boolean;
    /** ukazatel je na čáře stropu */
    hot?: boolean;
}

/** Středy největších souvislých ploch: [sloupec, hladina]. Malé plochy se nepopisují. */
function largest(f: (i: number, k: number) => boolean, cols: number, nz: number, count: number): [number, number][] {
    const seen = new Uint8Array(cols * nz);
    const found: { size: number; at: [number, number] }[] = [];
    for (let c = 0; c < seen.length; c++) {
        if (seen[c] || !f(Math.floor(c / nz), c % nz)) {
            continue;
        }
        const stack = [c];
        const cells: number[] = [];
        seen[c] = 1;
        while (stack.length) {
            const q = stack.pop() as number;
            cells.push(q);
            const i = Math.floor(q / nz);
            const k = q % nz;
            for (const [a, b] of [[i - 1, k], [i + 1, k], [i, k - 1], [i, k + 1]]) {
                if (a >= 0 && a < cols && b >= 0 && b < nz && !seen[a * nz + b] && f(a, b)) {
                    seen[a * nz + b] = 1;
                    stack.push(a * nz + b);
                }
            }
        }
        // prostřední sloupec plochy a v něm prostřední hladina, popisek tak leží vždy uvnitř
        cells.sort((a, b) => a - b);
        const mid = Math.floor(cells[cells.length >> 1] / nz);
        const col = cells.filter(q => Math.floor(q / nz) === mid);
        found.push({ size: cells.length, at: [mid, col[col.length >> 1] % nz] });
    }
    return found.filter(v => v.size >= 12).sort((a, b) => b.size - a.size).slice(0, count).map(v => v.at);
}

export function drawSection(cv: HTMLCanvasElement, s: Section, o: SectionOptions): SectionView {
    const dpr = window.devicePixelRatio || 1;
    cv.width = o.width * dpr;
    cv.height = o.height * dpr;
    cv.style.width = `${o.width}px`;
    cv.style.height = `${o.height}px`;
    const ctx = cv.getContext('2d') as CanvasRenderingContext2D;
    ctx.scale(dpr, dpr);
    const L = 38;
    const B = 30;
    const T = 6;
    const R = 6;
    const pw = o.width - L - R;
    const ph = o.height - T - B;
    const d0 = s.dist[0];
    const d1 = s.dist[s.dist.length - 1];
    const x = (d: number) => L + ((d - d0) / (d1 - d0)) * pw;
    const y = (z: number) => T + (1 - (z - o.zMin) / (o.zMax - o.zMin)) * ph;
    const dAt = (px: number) => d0 + ((px - L) / pw) * (d1 - d0);
    const zAt = (py: number) => o.zMin + (1 - (py - T) / ph) * (o.zMax - o.zMin);
    // na horním okraji řezu musí zůstat čára stropu celá vidět
    const yt = (z: number) => Math.max(T + 5, y(z));
    const view = { dAt, zAt, topAt: yt, stretch: ph / (o.zMax - o.zMin) / (pw / ((d1 - d0) * 1000)) };
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, o.width, o.height);

    // barevné pole w v polovičním rozlišení obrazovky
    const bw = Math.ceil(pw / 2);
    const bh = Math.ceil(ph / 2);
    const buf = document.createElement('canvas');
    buf.width = bw;
    buf.height = bh;
    const bx = buf.getContext('2d') as CanvasRenderingContext2D;
    const img = bx.createImageData(bw, bh);
    const nz = s.z.length;
    const lz = s.z[1] - s.z[0];
    const val = (a: number[][], cx: number, cz: number) => {
        const i = Math.min(a.length - 2, Math.floor(cx));
        const k = Math.min(nz - 2, Math.max(0, Math.floor(cz)));
        const u = cx - i;
        const v = Math.min(1, Math.max(0, cz - k));
        return (a[i][k] * (1 - u) + a[i + 1][k] * u) * (1 - v) + (a[i][k + 1] * (1 - u) + a[i + 1][k + 1] * u) * v;
    };
    for (let j = 0; j < bh; j++) {
        const cz = (zAt(T + j * 2 + 1) - s.z[0]) / lz;
        for (let i = 0; i < bw; i++) {
            const v = val(s.w, (i / Math.max(1, bw - 1)) * (s.dist.length - 1.001), cz);
            const rgb = v === v ? wColor(v) : UP[0];
            const p = (j * bw + i) * 4;
            img.data[p] = rgb[0];
            img.data[p + 1] = rgb[1];
            img.data[p + 2] = rgb[2];
            img.data[p + 3] = 255;
        }
    }
    bx.putImageData(img, 0, 0);
    ctx.save();
    ctx.beginPath();
    ctx.rect(L, T, pw, ph);
    ctx.clip();
    ctx.drawImage(buf, L, T, pw, ph);

    const cw = pw / (s.dist.length - 1);
    const ch = Math.abs(y(s.z[1]) - y(s.z[0]));
    /** Plocha buněk splňujících podmínku a tenký obrys kolem ní. */
    const region = (f: (i: number, k: number) => boolean, fill: string | null, stroke: string | null, lw = 1) => {
        if (fill) {
            ctx.beginPath();
            for (let i = 0; i < s.dist.length; i++) {
                for (let k = 0; k < nz; k++) {
                    if (f(i, k)) {
                        ctx.rect(x(s.dist[i]) - cw / 2, y(s.z[k]) - ch / 2, cw, ch);
                    }
                }
            }
            ctx.fillStyle = fill;
            ctx.fill();
        }
        if (stroke) {
            ctx.beginPath();
            for (let i = 0; i < s.dist.length; i++) {
                for (let k = 0; k < nz; k++) {
                    if (!f(i, k)) {
                        continue;
                    }
                    const l = x(s.dist[i]) - cw / 2;
                    const t = y(s.z[k]) - ch / 2;
                    if (i === 0 || !f(i - 1, k)) {
                        ctx.moveTo(l, t);
                        ctx.lineTo(l, t + ch);
                    }
                    if (i === s.dist.length - 1 || !f(i + 1, k)) {
                        ctx.moveTo(l + cw, t);
                        ctx.lineTo(l + cw, t + ch);
                    }
                    if (k === nz - 1 || !f(i, k + 1)) {
                        ctx.moveTo(l, t);
                        ctx.lineTo(l + cw, t);
                    }
                    if (k === 0 || !f(i, k - 1)) {
                        ctx.moveTo(l, t + ch);
                        ctx.lineTo(l + cw, t + ch);
                    }
                }
            }
            ctx.strokeStyle = stroke;
            ctx.lineWidth = lw;
            ctx.stroke();
        }
    };

    const labels: [string, number, number, string][] = [];
    // pod úrovní hřebenů zůstává prázdno
    const yr = y(o.ridge);
    ctx.fillStyle = BLANK;
    ctx.fillRect(L, yr, pw, T + ph - yr);
    if (!o.plain) {
        if (o.clouds) {
            const kind = (i: number, k: number) => s.cloud[i][k];
            const blue = (i: number, k: number) => kind(i, k) > 0 && kind(i, k) !== CLOUD_KIND.nacreous;
            const pearl = (i: number, k: number) => kind(i, k) === CLOUD_KIND.nacreous;
            region((i, k) => kind(i, k) === CLOUD_KIND.possible, 'rgba(20,89,214,0.12)', null);
            region((i, k) => blue(i, k) && kind(i, k) !== CLOUD_KIND.possible, 'rgba(20,89,214,0.26)', null);
            region(blue, null, CLOUD, 1.2);
            region(pearl, 'rgba(214,63,168,0.24)', NACRE, 1.2);
            for (const [name, f, c] of [
                ['Cap cloud', (i: number, k: number) => kind(i, k) === CLOUD_KIND.cap, CLOUD],
                ['Lenticular', (i: number, k: number) => blue(i, k) && kind(i, k) !== CLOUD_KIND.cap, CLOUD],
                ['Nacreous', pearl, NACRE],
            ] as [string, (i: number, k: number) => boolean, string][]) {
                for (const [i, k] of largest(f, s.dist.length, nz, 2)) {
                    labels.push([name, x(s.dist[i]), y(s.z[k]), c]);
                }
            }
        }
        ctx.save();
        ctx.beginPath();
        ctx.rect(L, T, pw, yr - T);
        ctx.clip();
        // proudnice
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.lineWidth = 1.5;
        ctx.lineJoin = 'round';
        const every = Math.max(1, Math.round((o.zMax - o.zMin) / 14 / lz));
        for (let k = Math.min(1, every - 1); k < nz; k += every) {
            ctx.beginPath();
            s.dist.forEach((d, i) => (i ? ctx.lineTo(x(d), y(s.z[k] + s.eta[i][k])) : ctx.moveTo(x(d), y(s.z[k] + s.eta[i][k]))));
            ctx.stroke();
            // šipky po směru větru
            const v = s.along[k];
            if (Math.abs(v) > 2) {
                for (const part of [0.22, 0.62]) {
                    const i = Math.round(part * (s.dist.length - 1));
                    const j = Math.min(s.dist.length - 1, i + 2);
                    const py = y(s.z[k] + s.eta[i][k]);
                    if (py < T + 4 || py > yr - 4 || s.z[k] + s.eta[i][k] < s.elev[i]) {
                        continue;
                    }
                    const slope = Math.atan2(y(s.z[k] + s.eta[j][k]) - py, x(s.dist[j]) - x(s.dist[i]));
                    ctx.save();
                    ctx.translate(x(s.dist[i]), py);
                    ctx.rotate(slope + (v < 0 ? Math.PI : 0));
                    ctx.beginPath();
                    ctx.moveTo(5, 0);
                    ctx.lineTo(-4, -3.8);
                    ctx.lineTo(-4, 3.8);
                    ctx.closePath();
                    ctx.fillStyle = '#000000';
                    ctx.fill();
                    ctx.restore();
                }
            }
        }
        region((i, k) => s.brk[i][k] > 0, 'rgba(122,31,255,0.12)', BREAK, 1.6);
        // souvislá vrstva, ve které vlna končí
        const deep = (i: number, k: number) => s.brk[i][k] > 0 && Math.abs(s.z[k] - s.layer[i]) < 2000;
        for (const [i, k] of largest(deep, s.dist.length, nz, 1)) {
            // nad vrstvou, ať se nekryje s popiskem stropu
            let up = k;
            for (let m = k; m < nz && s.z[m] < s.layer[i] + 3000; m++) {
                up = s.brk[i][m] > 0 ? m : up;
            }
            labels.unshift(['Breaking layer', x(s.dist[i]), y(s.z[up]) - 12, BREAK]);
        }
        if (s.tropopause < o.zMax - 300) {
            const t = y(s.tropopause);
            ctx.strokeStyle = 'rgba(25,25,25,0.6)';
            ctx.lineWidth = 1;
            ctx.setLineDash([1, 3]);
            ctx.beginPath();
            ctx.moveTo(L, t);
            ctx.lineTo(L + pw, t);
            ctx.stroke();
            ctx.setLineDash([]);
            labels.push(['Tropopause', L + pw - 36, t, '#4a4a46']);
        }
        ctx.restore();
    }

    const notes: string[] = [];
    if (o.zMax > 20000 && !o.plain) {
        notes.push('Above 13 km: indicative only');
    }
    // vrstva nad daty modelu
    if (o.topData < o.zMax - 300) {
        const t = y(o.topData);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillRect(L, T, pw, t - T);
        ctx.strokeStyle = '#4a4a46';
        ctx.setLineDash([2, 3]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(L, t);
        ctx.lineTo(L + pw, t);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#191919';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        notes.push('above model data, estimate only');
    }

    // terén
    ctx.beginPath();
    ctx.moveTo(L, T + ph);
    s.dist.forEach((d, i) => ctx.lineTo(x(d), y(s.elev[i])));
    ctx.lineTo(L + pw, T + ph);
    ctx.closePath();
    ctx.fillStyle = '#5a4430';
    ctx.fill();
    if (!o.plain) {
        // strop vlny v barvách mapy, s bílým lemem, pod ukazatelem s tmavým
        for (const base of [true, false]) {
            ctx.lineCap = 'round';
            for (let i = 1; i < s.dist.length; i++) {
                const [a, b] = [s.top[i - 1], s.top[i]];
                if (a !== a || b !== b) {
                    continue;
                }
                ctx.strokeStyle = base ? (o.hot ? '#191919' : '#ffffff') : css(altColor((a + b) / 2));
                ctx.lineWidth = (base ? 7 : 4) + (o.hot ? 1.5 : 0);
                ctx.beginPath();
                ctx.moveTo(x(s.dist[i - 1]), yt(a));
                ctx.lineTo(x(s.dist[i]), yt(b));
                ctx.stroke();
            }
            ctx.lineCap = 'butt';
        }
        // popisek u nejdelšího souvislého kusu
        let run: [number, number] = [0, 0];
        for (let i = 0, from = 0; i <= s.dist.length; i++) {
            if (i === s.dist.length || s.top[i] !== s.top[i]) {
                if (i - from > run[1] - run[0]) {
                    run = [from, i];
                }
                from = i + 1;
            }
        }
        if (run[1] - run[0] > 2) {
            const i = Math.floor((run[0] + run[1]) / 2);
            const edge = s.top[i] >= o.zMax - 400;
            const py = yt(s.top[i]);
            labels.unshift([edge ? `Wave top ${o.zMax / 1000} km or higher` : 'Wave top', x(s.dist[i]), py + (py < T + 30 ? 23 : py < T + 45 ? 14 : -13), '#191919']);
        }
    }
    // zvolená výška a bod
    ctx.strokeStyle = '#191919';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(L, y(o.alt));
    ctx.lineTo(L + pw, y(o.alt));
    ctx.moveTo(x(0), T);
    ctx.lineTo(x(0), T + ph);
    ctx.stroke();
    ctx.setLineDash([]);
    const tag = (text: string, px: number, py: number, color: string, align: CanvasTextAlign = 'center') => {
        ctx.font = '11px sans-serif';
        const w = ctx.measureText(text).width;
        const left = Math.min(L + pw - w - 5, Math.max(L + 4, align === 'center' ? px - w / 2 : px));
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.fillRect(left - 3, py - 7, w + 6, 14);
        ctx.fillStyle = color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, left, py + 0.5);
    };
    if (!o.plain) {
        const taken: [number, number][] = [];
        for (const [text, px, py, color] of labels) {
            if (!taken.some(([a, b]) => Math.abs(a - px) < 70 && Math.abs(b - py) < 15)) {
                tag(text, px, Math.min(T + ph - 8, Math.max(T + 8, py)), color);
                taken.push([px, py]);
            }
        }
        notes.unshift(o.wind);
    }
    notes.filter(Boolean).forEach((t, i) => tag(t, L + 5, T + 9 + i * 15, '#191919', 'left'));
    ctx.restore();

    ctx.fillStyle = '#4a4a46';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const every = o.zMax > 20000 ? 5000 : 2000;
    for (let z = Math.ceil(o.zMin / every) * every; z <= o.zMax; z += every) {
        ctx.fillText(`${z / 1000} km`, L - 4, Math.min(T + ph - 5, Math.max(T + 5, y(z))));
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const step = d1 - d0 > 150 ? 50 : d1 - d0 > 50 ? 20 : 5;
    for (let d = Math.ceil(d0 / step) * step; d <= d1; d += step) {
        ctx.fillText(d === 0 ? 'point' : `${d > 0 ? '+' : '−'}${Math.abs(d)}`, Math.min(L + pw - 10, Math.max(L + 10, x(d))), T + ph + 3);
    }
    ctx.textAlign = 'left';
    ctx.fillText('upwind', L, T + ph + 16);
    ctx.textAlign = 'right';
    ctx.fillText('km downwind →', L + pw, T + ph + 16);
    return view;
}
