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
/** 22 km nad okolím: nad stropem 13 km zbývá místo pro tlumicí vrstvu */
export const NZ = 111;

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
        throw new Error('The model did not provide enough altitude levels for this point.');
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
    // V nasyceném vzduchu uvolněné teplo stabilitu snižuje: N² = g/T (dT/dz + Γm)
    const lnP = make(i => Math.log(L[i].p), -1 / 6500);
    for (let k = 0; k < NZ; k++) {
        const wet = Math.min(1, Math.max(0, 1.5 - spread[k]));
        if (wet > 0) {
            const a = Math.max(0, k - 1);
            const b = Math.min(NZ - 1, k + 1);
            const T = temp[k];
            const es = 6.112 * Math.exp((17.67 * (T - 273.15)) / (T - 29.65));
            const r = (0.622 * es) / Math.max(1, Math.exp(lnP[k]) - es);
            const gm = (0.00976 * (1 + (2.5e6 * r) / (287 * T))) / (1 + (2.5e6 ** 2 * r * 0.622) / (1005 * 287 * T * T));
            const moist = (9.81 / T) * ((temp[b] - temp[a]) / ((b - a) * DZ) + gm);
            n2[k] = Math.min(n2[k], (1 - wet) * n2[k] + wet * moist);
        }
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

/** Vážený průměr profilů (všechny mají stejnou síť). */
export function blendProfiles(ps: Profile[], w: number[]): Profile {
    if (ps.length === 1) {
        return ps[0];
    }
    const mix = (f: (p: Profile) => Float64Array) => {
        const r = new Float64Array(NZ);
        ps.forEach((p, i) => f(p).forEach((x, k) => (r[k] += w[i] * x)));
        return r;
    };
    return {
        ...ps[0],
        u: mix(p => p.u), v: mix(p => p.v), uzz: mix(p => p.uzz), vzz: mix(p => p.vzz),
        n2: mix(p => p.n2), temp: mix(p => p.temp), spread: mix(p => p.spread),
        topData: Math.min(...ps.map(p => p.topData)),
    };
}

/** Hustota vzduchu vůči hladině moře ve standardní atmosféře. */
export const densityRatio = (alt: number): number =>
    alt < 11000 ? Math.pow(1 - 2.25577e-5 * alt, 4.2559) : 0.2971 * Math.exp((11000 - alt) / 6341.6);

/** Opadání v dané výšce ze zadané hodnoty pro 0 m MSA. */
export const sinkAt = (sink: number, alt: number): number => sink / Math.sqrt(densityRatio(alt));
