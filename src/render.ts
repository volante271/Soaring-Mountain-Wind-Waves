import type { Climb, Section } from './analysis';
import { bilinear, inner } from './analysis';

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as RGB;
/** Stupně svislé rychlosti [m/s]: jemné u slabých vln, nad posledním jedna výrazná barva pro každý směr. */
export const W_STOPS = [0, 0.3, 1, 2, 4, 8];
export const W_MAX = W_STOPS[W_STOPS.length - 1];
/** pod touto hodnotou je mapa průhledná [m/s] a [m] */
const W_MIN = W_STOPS[1];
const SHAPE_MIN = 25;
/** stoupání signální oranžová, klesání nenápadná šedá */
const UP = ['#efefec', '#ffe0c7', '#ffb980', '#ff8c33', '#ff6200', '#c43300'].map(hex);
const DOWN = ['#efefec', '#dedede', '#c2c2c2', '#a0a0a0', '#7c7c7c', '#565656'].map(hex);
/** oblačnost, která je v modelu i bez vlny */
export const CLOUD_BASE = '#00a39b';
/** mimo stupnici: stoupání žluté, klesání černé */
export const EXTREME_LIFT = '#ffe600';
export const EXTREME_SINK = '#000000';
const EXTREME_LIFT_RGB = hex(EXTREME_LIFT);
const EXTREME_SINK_RGB = hex(EXTREME_SINK);
/** tvar vlny: hřbet oranžový, údolí fialové */
const CREST = ['#efefec', '#fbd9a5', '#f1a340', '#c96a07', '#7f3b08'].map(hex);
const TROUGH = ['#efefec', '#d5d0e8', '#a79bcb', '#6f55a5', '#3a1a6b'].map(hex);
export const CLOUD = '#1459d6';
export const BREAK = '#7a1fff';
/** rámeček spočtené oblasti */
export const FRAME = '#ff1493';
export const ROTOR = '#5a5a5a';
export const ROTOR_STRONG = '#000000';

const ramp = (r: RGB[], t: number): RGB => {
    const x = Math.min(0.9999, Math.max(0, t)) * (r.length - 1);
    const i = Math.floor(x);
    return [0, 1, 2].map(c => r[i][c] + (r[i + 1][c] - r[i][c]) * (x - i)) as RGB;
};
export const wColor = (w: number): RGB => {
    const v = Math.abs(w);
    if (v > W_MAX) {
        return w > 0 ? EXTREME_LIFT_RGB : EXTREME_SINK_RGB;
    }
    let i = 0;
    while (i < W_STOPS.length - 2 && v > W_STOPS[i + 1]) {
        i++;
    }
    return ramp(w >= 0 ? UP : DOWN, (i + (v - W_STOPS[i]) / (W_STOPS[i + 1] - W_STOPS[i])) / (W_STOPS.length - 1));
};
export const shapeColor = (h: number, max: number): RGB => ramp(h >= 0 ? CREST : TROUGH, Math.abs(h) / max);
export const css = (c: RGB) => `rgb(${c.map(Math.round).join(',')})`;
const gradient = (f: (t: number) => RGB) =>
    `linear-gradient(90deg,${Array.from({ length: 17 }, (_, i) => css(f(i / 8 - 1))).join(',')})`;
/** legenda má stupně rozložené rovnoměrně */
export const wLegend = `linear-gradient(90deg,${[...DOWN.slice(1).reverse(), ...UP].map(css).join(',')})`;
export const shapeLegend = gradient(t => shapeColor(t, 1));

/** Barvy výšek jako na mapách ADS-B Exchange (tar1090): [výška ve stopách, odstín], [odstín, světlost]. */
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
/** Barva nadmořské výšky v metrech. */
export const altColor = (m: number): RGB => {
    const h = lookup(ALT_HUE, m / 0.3048);
    const l = lookup(HUE_LIGHT, h) / 100;
    const a = 0.88 * Math.min(l, 1 - l);
    return [0, 8, 4].map(n => {
        const k = (n + h / 30) % 12;
        return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
    }) as RGB;
};
export const ALT_TOP = 13000;
/** Tmavý obrys a vyšší krytí skvrn, pro použití na barevném podkladu. */
const HIGHLIGHT = false;
export const altLegend = `linear-gradient(90deg,${Array.from({ length: 53 }, (_, i) => css(altColor((ALT_TOP * i) / 52))).join(',')})`;

export type MapLayer =
    /** brk = místa lámání ve zvolené výšce */
    | { kind: 'field'; data: Float32Array; max: number; shape: boolean; brk: Uint8Array }
    | { kind: 'climb'; data: Climb }
    | { kind: 'cloud'; data: Uint8Array }
    | { kind: 'rotor'; data: Float32Array };

/** Obrázek vnitřní části oblasti (okraje výpočtu se nezobrazují). */
export function drawMap(layer: MapLayer, n: number): HTMLCanvasElement {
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
    const cloud = hex(CLOUD);
    const base = hex(CLOUD_BASE);
    const brk = hex(BREAK);
    const rotor = hex(ROTOR);
    const strong = hex(ROTOR_STRONG);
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
                        const rgb = layer.shape ? shapeColor(v, layer.max) : wColor(v);
                        put(o, rgb, Math.min(225, 110 + ((m / min - 1) / 2.5) * 115));
                    }
                }
            } else if (layer.kind === 'climb') {
                const { top, cloud: cl } = layer.data;
                const v = top[q];
                if (v === v) {
                    if (cl[q] && edge(c => cl[c] > 0, gx, gy)) {
                        put(o, [255, 255, 255], 255);
                    } else if (HIGHLIGHT && edge(c => top[c] === top[c], gx, gy)) {
                        put(o, [20, 20, 20], 235);
                    } else {
                        put(o, altColor(v), HIGHLIGHT ? 235 : 215);
                    }
                }
            } else if (layer.kind === 'cloud') {
                const v = layer.data[q];
                if (v === 3) {
                    put(o, base, 75);
                } else if (v) {
                    const e = edge(c => layer.data[c] === 1 || layer.data[c] === 2, gx, gy);
                    put(o, cloud, e ? 255 : v === 2 ? 170 : 85);
                }
            } else {
                const v = bilinear(layer.data, n, gx, gy);
                if (v > 0.5) {
                    put(o, v > 1 ? strong : rotor, v > 1 ? 255 : 200);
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
    /** dráha stoupání: [km po větru, výška, druh mraku] */
    path?: [number, number, number][];
    /** jen barvy a terén, bez proudnic, mraků a lámání */
    plain?: boolean;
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
    const view = { dAt, zAt, stretch: ph / (o.zMax - o.zMin) / (pw / ((d1 - d0) * 1000)) };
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
            const rgb = v === v ? wColor(v) : ([255, 255, 255] as RGB);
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

    if (!o.plain) {
        region((i, k) => s.cloud[i][k] === 3, 'rgba(0,163,155,0.26)', null);
        region((i, k) => s.cloud[i][k] === 1, 'rgba(20,89,214,0.28)', null);
        region((i, k) => s.cloud[i][k] === 2, 'rgba(20,89,214,0.55)', null);
        region((i, k) => s.cloud[i][k] === 1 || s.cloud[i][k] === 2, null, CLOUD);
        // proudnice
        ctx.strokeStyle = 'rgba(25,25,25,0.55)';
        ctx.lineWidth = 1;
        const every = Math.max(1, Math.round((o.zMax - o.zMin) / 14 / lz));
        for (let k = Math.min(1, every - 1); k < nz; k += every) {
            ctx.beginPath();
            s.dist.forEach((d, i) => (i ? ctx.lineTo(x(d), y(s.z[k] + s.eta[i][k])) : ctx.moveTo(x(d), y(s.z[k] + s.eta[i][k]))));
            ctx.stroke();
        }
        region((i, k) => s.brk[i][k] > 0, 'rgba(122,31,255,0.12)', BREAK, 1.6);
    }

    // vrstva nad daty modelu
    if (o.topData < o.zMax) {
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
        const label = 'above model data, estimate only';
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fillRect(L + 2, T + 2, ctx.measureText(label).width + 6, 14);
        ctx.fillStyle = '#191919';
        ctx.fillText(label, L + 5, T + 4);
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
        // bílý podklad ve zvláštním průchodu, aby mezi sloupci nevznikaly mezery
        for (const base of [true, false]) {
            s.dist.forEach((d, i) => {
                if (s.rotor[i] > 0.5) {
                    ctx.fillStyle = base ? '#ffffff' : s.rotor[i] > 1 ? ROTOR_STRONG : ROTOR;
                    ctx.fillRect(x(d) - cw / 2, y(s.elev[i]) - (base ? 8.5 : 7), cw + 0.7, base ? 8.5 : 5.5);
                }
            });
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
    // dráha stoupání, v mraku čárkovaně
    if (o.path && o.path.length > 1) {
        // poloha je po celých buňkách sítě, schody mezi nimi vyhladíme
        let P = o.path;
        for (let r = 0; r < 3; r++) {
            const S = P;
            P = S.map((p, i) => (i && i < S.length - 1 ? [(S[i - 1][0] + 2 * p[0] + S[i + 1][0]) / 4, p[1], p[2]] : p));
        }
        for (const [color, lw] of [['#ffffff', 5], ['#000000', 2.5]] as [string, number][]) {
            ctx.strokeStyle = color;
            ctx.lineWidth = lw;
            for (let i = 1; i < P.length; i++) {
                ctx.setLineDash(P[i][2] && color !== '#ffffff' ? [3, 3] : []);
                ctx.beginPath();
                ctx.moveTo(x(P[i - 1][0]), y(P[i - 1][1]));
                ctx.lineTo(x(P[i][0]), y(P[i][1]));
                ctx.stroke();
            }
        }
        ctx.setLineDash([]);
        const e = P[P.length - 1];
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(x(e[0]), y(e[1]), 4.5, 0, 7);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#4a4a46';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let z = Math.ceil(o.zMin / 2000) * 2000; z <= o.zMax; z += 2000) {
        ctx.fillText(`${z / 1000} km`, L - 4, Math.min(T + ph - 5, Math.max(T + 5, y(z))));
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const step = d1 - d0 > 50 ? 20 : 5;
    for (let d = Math.ceil(d0 / step) * step; d <= d1; d += step) {
        ctx.fillText(d === 0 ? 'point' : `${d > 0 ? '+' : '−'}${Math.abs(d)}`, Math.min(L + pw - 10, Math.max(L + 10, x(d))), T + ph + 3);
    }
    ctx.textAlign = 'left';
    ctx.fillText('upwind', L, T + ph + 16);
    ctx.textAlign = 'right';
    ctx.fillText('km downwind →', L + pw, T + ph + 16);
    return view;
}
