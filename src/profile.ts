/** Svislý profil atmosféry na rovnoměrné síti z modelové sondáže. */
export interface SoundingLevel {
    /** geopotenciální výška [m n. m.] */
    gh: number;
    /** teplota [K] */
    temp: number;
    /** tlak [hPa] */
    p: number;
    /** rychlost [m/s] a směr, odkud vane [°] */
    wind: number;
    dir: number;
    /** rosný bod [K] */
    dew: number;
}

export interface Profile {
    /** nadmořská výška hladiny z = 0 modelu */
    ref: number;
    dz: number;
    nz: number;
    /** složka větru k východu a k severu [m/s] */
    u: Float64Array;
    v: Float64Array;
    /** druhá derivace větru podle výšky */
    uzz: Float64Array;
    vzz: Float64Array;
    /** čtverec Bruntovy–Väisäläovy frekvence [1/s²] */
    n2: Float64Array;
    temp: Float64Array;
    /** deficit rosného bodu T − Td [K] */
    spread: Float64Array;
    /** nejvyšší hladina, kterou model skutečně dodal [m n. m.] */
    topData: number;
}

export const DZ = 200;
export const NZ = 81;

/** Dodané hodnoty sondáže → hladiny. Chybějící hodnoty přeskočí. */
export function parseSounding(d: Record<string, (number | null)[]>, i: number): SoundingLevel[] {
    const out: SoundingLevel[] = [];
    const num = (key: string): number | null => {
        const x = d[key]?.[i];
        return typeof x === 'number' && isFinite(x) ? x : null;
    };
    for (const key of Object.keys(d)) {
        const m = /^gh-(\d+)h$/.exec(key);
        if (!m) {
            continue;
        }
        const L = `${m[1]}h`;
        const gh = num(key);
        const temp = num(`temp-${L}`);
        const wind = num(`wind-${L}`);
        const dir = num(`windDir-${L}`);
        if (gh === null || temp === null || wind === null || dir === null) {
            continue;
        }
        let dew = num(`dewPoint-${L}`);
        if (dew === null) {
            const rh = Math.max(1, num(`rh-${L}`) ?? 50);
            const g = Math.log(rh / 100) + (17.625 * (temp - 273.15)) / (temp - 30.11);
            dew = 273.15 + (243.04 * g) / (17.625 - g);
        }
        out.push({ gh, temp, p: Number(m[1]), wind, dir, dew: Math.min(dew, temp) });
    }
    return out.sort((a, b) => a.gh - b.gh);
}

function smooth(a: Float64Array, passes: number): Float64Array {
    let s = Float64Array.from(a);
    for (let p = 0; p < passes; p++) {
        const t = Float64Array.from(s);
        for (let i = 1; i < s.length - 1; i++) {
            t[i] = 0.25 * s[i - 1] + 0.5 * s[i] + 0.25 * s[i + 1];
        }
        s = t;
    }
    return s;
}

export function buildProfile(levels: SoundingLevel[], ref: number): Profile {
    // Hladiny hluboko pod terénem jsou v modelech jen extrapolace.
    const L = levels.filter(l => l.gh > ref - 100);
    if (L.length < 4) {
        throw new Error('Model pro tento bod nedodal dost výškových hladin.');
    }
    const uv = L.map(l => {
        const a = (l.dir * Math.PI) / 180;
        return [-l.wind * Math.sin(a), -l.wind * Math.cos(a)];
    });
    const theta = L.map(l => l.temp * Math.pow(1000 / l.p, 0.2857));
    const at = (z: number, f: (i: number) => number, slopeTop = 0): number => {
        const last = L.length - 1;
        if (z <= L[0].gh) {
            return f(0);
        }
        if (z >= L[last].gh) {
            return f(last) + slopeTop * (z - L[last].gh);
        }
        let i = 0;
        while (L[i + 1].gh < z) {
            i++;
        }
        const t = (z - L[i].gh) / (L[i + 1].gh - L[i].gh);
        return f(i) * (1 - t) + f(i + 1) * t;
    };
    const make = (f: (i: number) => number, slope = 0) =>
        Float64Array.from({ length: NZ }, (_, k) => at(ref + k * DZ, f, slope));

    const u = smooth(make(i => uv[i][0]), 8);
    const v = smooth(make(i => uv[i][1]), 8);
    const temp = make(i => L[i].temp);
    const spread = make(i => L[i].temp - L[i].dew);
    const topData = L[L.length - 1].gh;

    // θ nad daty: horní troposféra 4 K/km, stratosféra 15 K/km
    const lnTh = make(i => Math.log(theta[i]), (topData > 10500 ? 0.015 : 0.004) / 320);
    // pod nejnižší hladinou se θ drží konstantní, stabilitu tam přebíráme z hladiny nad ní
    let n2 = new Float64Array(NZ);
    for (let k = 0; k < NZ; k++) {
        const a = Math.max(0, k - 1);
        const b = Math.min(NZ - 1, k + 1);
        n2[k] = (9.81 * (lnTh[b] - lnTh[a])) / ((b - a) * DZ);
    }
    const kMin = Math.min(NZ - 1, Math.max(0, Math.ceil((L[0].gh - ref) / DZ) + 1));
    for (let k = 0; k < kMin; k++) {
        n2[k] = n2[kMin];
    }
    n2 = smooth(n2, 4).map(x => Math.max(1e-6, x)) as Float64Array<ArrayBuffer>;

    const second = (a: Float64Array) => {
        const r = new Float64Array(NZ);
        for (let k = 1; k < NZ - 1; k++) {
            r[k] = (a[k - 1] - 2 * a[k] + a[k + 1]) / (DZ * DZ);
        }
        return r;
    };
    return { ref, dz: DZ, nz: NZ, u, v, uzz: second(u), vzz: second(v), n2, temp, spread, topData };
}

/** Hodnota profilu v nadmořské výšce. */
export function sample(p: Profile, a: Float64Array, alt: number): number {
    const x = Math.min(p.nz - 1.001, Math.max(0, (alt - p.ref) / p.dz));
    const i = Math.floor(x);
    return a[i] + (a[i + 1] - a[i]) * (x - i);
}

export function windAt(p: Profile, alt: number): { speed: number; dir: number } {
    const u = sample(p, p.u, alt);
    const v = sample(p, p.v, alt);
    return {
        speed: Math.hypot(u, v),
        dir: ((Math.atan2(-u, -v) * 180) / Math.PI + 360) % 360,
    };
}
