import type { Climb, Section } from './analysis';
import { bilinear, inner } from './analysis';

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as RGB;
const RED = ['#efefef', '#f6b9b0', '#ec7f76', '#dc3c3d', '#9c1f28'].map(hex);
const BLUE = ['#efefef', '#b6d5f8', '#6aabf1', '#2370cd', '#0e3d7e'].map(hex);
export const ALT = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'].map(hex);

const ramp = (r: RGB[], t: number): RGB => {
    const x = Math.min(0.9999, Math.max(0, t)) * (r.length - 1);
    const i = Math.floor(x);
    return [0, 1, 2].map(c => r[i][c] + (r[i + 1][c] - r[i][c]) * (x - i)) as RGB;
};
export const wColor = (w: number, max: number): RGB =>
    ramp(w >= 0 ? RED : BLUE, Math.abs(w) / max);
export const css = (c: RGB) => `rgb(${c.map(Math.round).join(',')})`;
export const gradient = (f: (t: number) => RGB) =>
    `linear-gradient(90deg,${Array.from({ length: 9 }, (_, i) => css(f(i / 8))).join(',')})`;
export const altColor = (t: number) => ramp(ALT, t);
export const wLegend = (t: number) => wColor(2 * t - 1, 1);

export type MapLayer =
    | { kind: 'w'; data: Float32Array; max: number }
    | { kind: 'climb'; data: Climb; lo: number; hi: number }
    | { kind: 'rotor'; data: Float32Array };

/** Obrázek vnitřní části oblasti (okraje výpočtu se nezobrazují). */
export function drawMap(layer: MapLayer, n: number): HTMLCanvasElement {
    const S = 4;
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
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            // hodnota buňky platí v jejím středu na celočíselném indexu
            const gx = a + (x + 0.5) / S;
            const gy = a + (y + 0.5) / S;
            const o = (y * size + x) * 4;
            const near = Math.round(gy) * n + Math.round(gx);
            if (layer.kind === 'w') {
                const v = bilinear(layer.data, n, gx, gy);
                if (v !== v) {
                    put(o, [90, 90, 90], 110);
                } else {
                    put(o, wColor(v, layer.max), Math.max(0, Math.min(205, (Math.abs(v) / layer.max - 0.03) * 420)));
                }
            } else if (layer.kind === 'climb') {
                const v = layer.data.top[near];
                if (v === v) {
                    const hatch = layer.data.cloud[near] && (x + y) % 8 < 2;
                    put(o, hatch ? [20, 20, 20] : altColor((v - layer.lo) / (layer.hi - layer.lo)), 215);
                }
            } else {
                const v = bilinear(layer.data, n, gx, gy);
                if (v > 0.5) {
                    const strong = v > 1;
                    put(o, strong ? [220, 60, 61] : [251, 179, 21], strong && (x + y) % 8 < 2 ? 255 : 170);
                }
            }
        }
    }
    ctx.putImageData(img, 0, 0);
    return c;
}

export interface SectionView {
    x: (d: number) => number;
    y: (z: number) => number;
    dAt: (px: number) => number;
    zAt: (px: number) => number;
}

export function drawSection(
    cv: HTMLCanvasElement,
    s: Section,
    o: { width: number; height: number; zMin: number; zMax: number; max: number; alt: number },
): SectionView {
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
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, o.width, o.height);

    // barevné pole w v rozlišení obrazovky / 2
    const bw = Math.ceil(pw / 2);
    const bh = Math.ceil(ph / 2);
    const buf = document.createElement('canvas');
    buf.width = bw;
    buf.height = bh;
    const bx = buf.getContext('2d') as CanvasRenderingContext2D;
    const img = bx.createImageData(bw, bh);
    const nz = s.z.length;
    const val = (a: number[][], cx: number, cz: number) => {
        const i = Math.min(a.length - 2, Math.floor(cx));
        const k = Math.min(nz - 2, Math.max(0, Math.floor(cz)));
        const u = cx - i;
        const v = Math.max(0, cz - k);
        return (a[i][k] * (1 - u) + a[i + 1][k] * u) * (1 - v) + (a[i][k + 1] * (1 - u) + a[i + 1][k + 1] * u) * v;
    };
    for (let j = 0; j < bh; j++) {
        const z = zAt(T + j * 2 + 1);
        const cz = (z - s.z[0]) / (s.z[1] - s.z[0]);
        for (let i = 0; i < bw; i++) {
            const cx = (i / Math.max(1, bw - 1)) * (s.dist.length - 1.001);
            const p = (j * bw + i) * 4;
            const rgb = wColor(val(s.w, cx, cz), o.max);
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

    // vlnové mraky: bílá plocha s šedým šrafováním
    const cw = pw / (s.dist.length - 1);
    const chh = Math.abs(y(s.z[1]) - y(s.z[0]));
    ctx.beginPath();
    s.cloud.forEach((col, i) =>
        col.forEach((on, k) => {
            if (on) {
                ctx.rect(x(s.dist[i]) - cw / 2, y(s.z[k]) - chh / 2, cw + 0.5, chh + 0.5);
            }
        }),
    );
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(60,60,60,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let q = -o.height; q < o.width; q += 7) {
        ctx.moveTo(q, o.height);
        ctx.lineTo(q + o.height, 0);
    }
    ctx.stroke();
    ctx.restore();

    // proudnice
    ctx.strokeStyle = 'rgba(25,25,25,0.55)';
    ctx.lineWidth = 1;
    const every = Math.max(2, Math.round((o.zMax - o.zMin) / 12 / (s.z[1] - s.z[0])));
    for (let k = 1; k < nz; k += every) {
        ctx.beginPath();
        s.dist.forEach((d, i) => {
            const py = y(s.z[k] + s.eta[i][k]);
            if (i) {
                ctx.lineTo(x(d), py);
            } else {
                ctx.moveTo(x(d), py);
            }
        });
        ctx.stroke();
    }

    // terén
    ctx.beginPath();
    ctx.moveTo(L, T + ph);
    s.dist.forEach((d, i) => ctx.lineTo(x(d), y(s.elev[i])));
    ctx.lineTo(L + pw, T + ph);
    ctx.closePath();
    ctx.fillStyle = '#4a4a46';
    ctx.fill();
    // riziko rotoru: pruh nad terénem
    s.dist.forEach((d, i) => {
        if (s.rotor[i] > 0.5) {
            ctx.fillStyle = s.rotor[i] > 1 ? '#dc3c3d' : '#fbb315';
            ctx.fillRect(x(d) - cw / 2, y(s.elev[i]) - 5, cw + 0.5, 5);
        }
    });
    // zvolená výška a bod
    ctx.strokeStyle = '#191919';
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(L, y(o.alt));
    ctx.lineTo(L + pw, y(o.alt));
    ctx.moveTo(x(0), T);
    ctx.lineTo(x(0), T + ph);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#4a4a46';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const dz = o.zMax - o.zMin > 6000 ? 2000 : 1000;
    for (let z = Math.ceil(o.zMin / dz) * dz; z <= o.zMax; z += dz) {
        ctx.fillText(`${z / 1000} km`, L - 4, Math.max(T + 5, y(z)));
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let d = Math.ceil(d0 / 20) * 20; d <= d1; d += 20) {
        ctx.fillText(d === 0 ? 'bod' : `${d > 0 ? '+' : '−'}${Math.abs(d)}`, x(d), T + ph + 3);
    }
    ctx.textAlign = 'left';
    ctx.fillText('návětří', L, T + ph + 16);
    ctx.textAlign = 'right';
    ctx.fillText('km po větru →', L + pw, T + ph + 16);
    return { x, y, dAt, zAt };
}
