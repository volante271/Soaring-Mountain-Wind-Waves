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
    /** stabilita úplně suchého a úplně nasyceného vzduchu; n2 mezi nimi volí moisten() */
    dry?: Float64Array;
    wet?: Float64Array;
    temp: Float64Array;
    /** deficit rosného bodu T − Td [K] */
    spread: Float64Array;
    /** nejvyšší hladina, kterou model skutečně dodal [m n. m.] */
    topData: number;
    /** kolikrát v dané hladině zesílí vlna kvůli řidšímu vzduchu, √(ρ₀/ρ); bez údaje standardní pokles */
    thin?: Float64Array;
}

export const DZ = 200;
/** 22 km nad okolím: nad stropem 16 km zbývá místo pro tlumicí vrstvu */
export const NZ = 111;
/** 44 km nad okolím pro režim do 30 km */
export const NZ_HIGH = 221;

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

/** Rosný (vlastně jinový) bod [K] při stálém poměru 5 vodních molekul na milion, typickém pro stratosféru. */
export const stratoFrost = (hPa: number): number => 2663.5 / (12.537 - Math.log10(5e-6 * hPa * 100));

/**
 * Prodlouží sondáž o hladiny jiného modelu nad jejím vrcholem. Rozdíl obou modelů v místě napojení
 * se s výškou plynule ztrácí, aby na hranici nevznikl umělý skok.
 */
export function extendSounding(base: SoundingLevel[], high: SoundingLevel[]): SoundingLevel[] {
    if (base.length < 2 || high.length < 2) {
        return base;
    }
    const top = base[base.length - 1];
    const uv = (l: SoundingLevel) => {
        const a = (l.dir * Math.PI) / 180;
        return [-l.wind * Math.sin(a), -l.wind * Math.cos(a)];
    };
    let i = 0;
    while (i < high.length - 2 && high[i + 1].gh < top.gh) {
        i++;
    }
    const t = Math.min(1, Math.max(0, (top.gh - high[i].gh) / (high[i + 1].gh - high[i].gh)));
    const mix = (x: number, y: number) => x * (1 - t) + y * t;
    const [a, b, c] = [uv(high[i]), uv(high[i + 1]), uv(top)];
    const du = c[0] - mix(a[0], b[0]);
    const dv = c[1] - mix(a[1], b[1]);
    const dT = top.temp - mix(high[i].temp, high[i + 1].temp);
    const more = high.filter(l => l.gh > top.gh + 500 && l.p < top.p).map(l => {
        const f = Math.exp(-(l.gh - top.gh) / 4000);
        const [u, v] = uv(l);
        const U = u + du * f;
        const V = v + dv * f;
        const temp = l.temp + dT * f;
        return {
            ...l, temp, dew: Math.min(temp, l.p <= 100 ? stratoFrost(l.p) : l.dew),
            wind: Math.hypot(U, V), dir: ((Math.atan2(-U, -V) * 180) / Math.PI + 360) % 360,
        };
    });
    return [...base, ...more];
}

/** Hladká křivka přes dané body, která mezi nimi nepřekmitne (Fritsch a Carlson). */
export function monotone(x: number[], y: number[]): (q: number) => number {
    const n = x.length;
    const d = Array.from({ length: n - 1 }, (_, i) => (y[i + 1] - y[i]) / (x[i + 1] - x[i]));
    const m = y.map((_, i) => {
        if (i === 0 || i === n - 1) {
            return d[Math.min(i, n - 2)];
        }
        if (d[i - 1] * d[i] <= 0) {
            return 0;
        }
        const h0 = x[i] - x[i - 1];
        const h1 = x[i + 1] - x[i];
        return (3 * (h0 + h1)) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i]);
    });
    return q => {
        let i = 0;
        while (i < n - 2 && x[i + 1] < q) {
            i++;
        }
        const h = x[i + 1] - x[i];
        const t = Math.min(1, Math.max(0, (q - x[i]) / h));
        const t2 = t * t;
        const t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * y[i + 1] + (t3 - t2) * h * m[i + 1];
    };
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

/** počet vyhlazení větru 1-2-1, dvě odpovídají asi 200 m na každou stranu */
const SMOOTH = 2;

export function buildProfile(levels: SoundingLevel[], ref: number, nz = NZ): Profile {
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
    const gh = L.map(l => l.gh);
    const last = L.length - 1;
    const make = (f: (i: number) => number, slope = 0) => {
        const y = L.map((_, i) => f(i));
        const g = monotone(gh, y);
        return Float64Array.from({ length: nz }, (_, k) => {
            const z = ref + k * DZ;
            return z <= gh[0] ? y[0] : z >= gh[last] ? y[last] + slope * (z - gh[last]) : g(z);
        });
    };

    // hladiny jsou ve skutečnosti ostřejší, než by se zdálo; vyhlazujeme jen tolik, aby se nelámala druhá derivace
    const u = smooth(make(i => uv[i][0]), SMOOTH);
    const v = smooth(make(i => uv[i][1]), SMOOTH);
    const temp = make(i => L[i].temp);
    const spread = make(i => L[i].temp - L[i].dew);
    const topData = L[L.length - 1].gh;

    // θ nad daty: horní troposféra 4 K/km, stratosféra 15 K/km
    const lnTh = make(i => Math.log(theta[i]), (topData > 25000 ? 0.03 : topData > 10500 ? 0.015 : 0.004) / (topData > 25000 ? 900 : 320));
    // pod nejnižší hladinou se θ drží konstantní, stabilitu tam přebíráme z hladiny nad ní
    let n2 = new Float64Array(nz);
    for (let k = 0; k < nz; k++) {
        const a = Math.max(0, k - 1);
        const b = Math.min(nz - 1, k + 1);
        n2[k] = (9.81 * (lnTh[b] - lnTh[a])) / ((b - a) * DZ);
    }
    const kMin = Math.min(nz - 1, Math.max(0, Math.ceil((L[0].gh - ref) / DZ) + 1));
    for (let k = 0; k < kMin; k++) {
        n2[k] = n2[kMin];
    }
    // V nasyceném vzduchu uvolněné teplo stabilitu snižuje: N² = g/T (dT/dz + Γm)
    const lnP = make(i => Math.log(L[i].p), -1 / 6500);
    const moist = n2.map((dry, k) => {
        const a = Math.max(0, k - 1);
        const b = Math.min(nz - 1, k + 1);
        const T = temp[k];
        const es = 6.112 * Math.exp((17.67 * (T - 273.15)) / (T - 29.65));
        const r = (0.622 * es) / Math.max(1, Math.exp(lnP[k]) - es);
        const gm = (0.00976 * (1 + (2.5e6 * r) / (287 * T))) / (1 + (2.5e6 ** 2 * r * 0.622) / (1005 * 287 * T * T));
        return Math.min(dry, (9.81 / T) * ((temp[b] - temp[a]) / ((b - a) * DZ) + gm));
    });
    const wet = smooth(moist, 1).map(x => Math.max(1e-6, x));
    n2 = smooth(n2, 1).map(x => Math.max(1e-6, x)) as Float64Array<ArrayBuffer>;

    const second = (a: Float64Array) => {
        const r = new Float64Array(nz);
        for (let k = 1; k < nz - 1; k++) {
            r[k] = (a[k - 1] - 2 * a[k] + a[k + 1]) / (DZ * DZ);
        }
        return r;
    };
    const rho = lnP.map((x, k) => Math.exp(x) / temp[k]);
    const thin = rho.map(x => Math.sqrt(rho[0] / x));
    return { ref, dz: DZ, nz, u, v, uzz: second(u), vzz: second(v), n2, dry: n2, wet, temp, spread, topData, thin };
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

/** O kolik metrů musí v husté vrstvě mraků vzduch klesnout, než se odpaří voda z kapek (asi 0,2 g/kg). */
const DROPLETS = 180;

/**
 * Stabilita podle toho, jakou část kmitu je vzduch nasycený.
 * Vzduch, kterému do nasycení chybí s stupňů, je v mraku jen tehdy, když ho vlna zvedne o víc než s / 0,008 m.
 * Při kmitu s amplitudou A je to podíl arccos(mez / A) / π. Zbytek kmitu se chová jako suchý vzduch.
 */
export function moisten(p: Profile, amp: Float64Array): Profile {
    const { dry, wet } = p;
    if (!dry || !wet) {
        return p;
    }
    const n2 = dry.map((d, k) => {
        let near = 0;
        for (let i = -2; i <= 2; i++) {
            near += p.spread[Math.min(p.nz - 1, Math.max(0, k + i))] / 5;
        }
        const limit = p.spread[k] / 0.008 - DROPLETS * Math.min(1, Math.max(0, 1 - near));
        const f = Math.acos(Math.min(1, Math.max(-1, limit / Math.max(30, amp[k])))) / Math.PI;
        return (1 - f) * d + f * wet[k];
    });
    return { ...p, n2 };
}

/** Vážený průměr profilů (všechny mají stejnou síť). */
export function blendProfiles(ps: Profile[], w: number[]): Profile {
    if (ps.length === 1) {
        return ps[0];
    }
    const mix = (f: (p: Profile) => Float64Array) => {
        const r = new Float64Array(ps[0].nz);
        ps.forEach((p, i) => f(p).forEach((x, k) => (r[k] += w[i] * x)));
        return r;
    };
    return {
        ...ps[0],
        u: mix(p => p.u), v: mix(p => p.v), uzz: mix(p => p.uzz), vzz: mix(p => p.vzz),
        n2: mix(p => p.n2),
        dry: mix(p => p.dry ?? p.n2), wet: mix(p => p.wet ?? p.n2), thin: ps.every(p => p.thin) ? mix(p => p.thin as Float64Array) : undefined,
        temp: mix(p => p.temp), spread: mix(p => p.spread),
        topData: Math.min(...ps.map(p => p.topData)),
    };
}

/** Vítr zprůměrovaný mezi dvěma nadmořskými výškami. */
export function meanWind(p: Profile, z0: number, z1: number): { speed: number; dir: number } {
    let u = 0;
    let v = 0;
    const n = Math.max(1, Math.round((z1 - z0) / 100));
    for (let i = 0; i <= n; i++) {
        const z = z0 + ((z1 - z0) * i) / n;
        u += sample(p, p.u, z) / (n + 1);
        v += sample(p, p.v, z) / (n + 1);
    }
    return { speed: Math.hypot(u, v), dir: ((Math.atan2(-u, -v) * 180) / Math.PI + 360) % 360 };
}

/** Vítr, který narazí na hřebeny: průměr od tří čtvrtin výšky hor po 500 m nad ně. */
export const ridgeWind = (p: Profile, valley: number, ridge: number) =>
    meanWind(p, valley + 0.7 * (ridge - valley), ridge + 500);

/** Do jaké části výšky hor nad údolím se místo přízemního větru bere vítr z její horní hranice. */
const SHELTER = 0.6;

/**
 * Vítr, který hory opravdu rozvlní. U dna údolí je slabý a často vane jinam než vzduch, který přes hřebeny
 * přechází, a výpočet by podle něj stočil celou vlnu. Pod 60 % výšky hor proto platí vítr z této úrovně.
 * Ověřeno na družicových snímcích Krušných hor, Karpat a Centrálního masivu.
 */
export function overRidges(p: Profile, valley: number, ridge: number): Profile {
    const from = valley + SHELTER * (ridge - valley);
    if (from <= p.ref) {
        return p;
    }
    const lift = (a: Float64Array) => {
        const top = sample(p, a, from);
        return a.map((x, k) => (p.ref + k * p.dz < from ? top : x));
    };
    const u = lift(p.u);
    const v = lift(p.v);
    const bend = (a: Float64Array) =>
        a.map((x, k) => (k < 1 || k > p.nz - 2 ? 0 : (a[k - 1] - 2 * x + a[k + 1]) / (p.dz * p.dz)));
    return { ...p, u, v, uzz: bend(u), vzz: bend(v) };
}

/**
 * Tloušťka vzduchu [m], který v údolí stojí: jeho pohybová energie nestačí na výstup k hřebenům
 * proti stabilitě, ½U² < ∫N²(H − z)dz (Sheppard, 1956). Počítá se jen vítr ve směru hřebenového větru.
 * `p` musí začínat na dně údolí.
 */
export function stagnantDepth(p: Profile, ridge: number): number {
    const H = ridge - p.ref;
    if (H < 200) {
        return 0;
    }
    const a = (ridgeWind(p, p.ref, ridge).dir * Math.PI) / 180;
    const step = 25;
    const n2 = p.dry ?? p.n2;
    let need = 0;
    let was = 0;
    for (let z = H - step / 2; z > 0; z -= step) {
        need += sample(p, n2, p.ref + z) * (H - z) * step;
        const along = Math.max(0, -sample(p, p.u, p.ref + z) * Math.sin(a) - sample(p, p.v, p.ref + z) * Math.cos(a));
        const gap = need - 0.5 * along * along;
        if (gap > 0) {
            // plynule mezi kroky, aby malá změna větru neudělala skok
            const f = was < 0 ? gap / (gap - was) : 0;
            return Math.min(0.85 * H, Math.max(0, z + step * f));
        }
        was = gap;
    }
    return 0;
}
