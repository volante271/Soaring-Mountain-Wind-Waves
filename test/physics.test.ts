import { solveWaves } from '../src/solver';
import { buildScene, CEILING_HIGH, cloudLayers, crossSection, outLevels, soundingWeights, SWAY, topReason, topSlice } from '../src/analysis';
import { buildProfile, extendSounding, moisten, monotone, NZ, NZ_HIGH, DZ, overRidges, stagnantDepth, stratoFrost, type Profile } from '../src/profile';
(async () => {
let bad = 0;
const ok = (name: string, got: number, want: number, tol: number) => {
    const pass = Math.abs(got - want) <= tol;
    if (!pass) bad++;
    console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: ${got.toFixed(3)} (očekáváno ${want.toFixed(3)} ± ${tol.toFixed(3)})`);
};
const prof = (U: (z: number) => number, N: (z: number) => number, V = 0): Profile => {
    const z = Array.from({ length: NZ }, (_, i) => i * DZ);
    const f = (g: (z: number) => number) => Float64Array.from(z, g);
    const zz = new Float64Array(NZ);
    return { ref: 0, dz: DZ, nz: NZ, u: f(U), v: f(() => V), uzz: zz, vzz: zz, n2: f(q => N(q) ** 2),
        temp: f(() => 280), spread: f(() => 10), topData: 16000 };
};
const n = 256;
const ridge = (dx: number, a: number, H: number, axis: 'x' | 'y') => {
    const h = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = ((axis === 'x' ? i : j) - n / 2) * dx;
        h[j * n + i] = (H * a * a) / (x * x + a * a);
    }
    return h;
};
// 1) Queney: hydrostatické vlny nad hřebenem, η = H a (a cos lz − x sin lz)/(x²+a²)
{
    const dx = 1000, a = 10000, U = 10, N = 0.01, l = N / U;
    const F = await solveWaves(ridge(dx, a, 100, 'x'), n, dx, prof(() => U, () => N), [0, 5, 10, 15], { friction: 2e-5, surface: false });
    const rho = (z: number) => Math.exp(z / 17000);
    for (const [o, k] of [[0, 0], [1, 5], [2, 10], [3, 15]]) {
        const z = k * DZ;
        let e = 0, m = 0;
        const mean = F.eta[o].reduce((s, q) => s + q, 0) / (n * n);
        for (let i = 78; i < 178; i++) {
            const x = (i - n / 2) * dx;
            const w = (100 * a * (a * Math.cos(l * z) - x * Math.sin(l * z))) / (x * x + a * a) * rho(z);
            e = Math.max(e, Math.abs(F.eta[o][128 * n + i] - mean - w + (100 * Math.PI * a) / (n * dx) * Math.cos(l * z) * rho(z)));
            m = Math.max(m, Math.abs(w));
        }
        ok(`Queney η, z=${z} m, max. chyba/amplituda`, e / m, 0, 0.2);
    }
    const drag = F.rotor.reduce((s, q) => Math.max(s, q), 0);
    ok('zpomalení u hřebene = NH/2U', drag, 0.05, 0.004);
}
// 2) zachycené vlny ve dvou vrstvách: l1² − K² = k², podmínka k·cot(kD) = −μ
{
    const dx = 700, U = 20, N1 = 0.018, N2 = 0.006, D = 3900;
    const F = await solveWaves(ridge(dx, 2500, 300, 'x'), n, dx, prof(() => U, z => (z < D ? N1 : N2)), [8]);
    const l1 = N1 / U, l2 = N2 / U;
    let K = 0;
    for (let q = l1 - 1e-7; q > l2; q -= 1e-7) {
        const k = Math.sqrt(l1 * l1 - q * q), mu = Math.sqrt(q * q - l2 * l2);
        if (k * D > Math.PI / 2 && k * D < Math.PI && Math.abs(k / Math.tan(k * D) + mu) < 3e-6) { K = q; break; }
    }
    const row = F.w[0].subarray(128 * n, 129 * n);
    const zc: number[] = [];
    for (let i = 140; i < 215; i++) if (row[i] < 0 && row[i + 1] >= 0) zc.push(i + row[i] / (row[i] - row[i + 1]));
    const lam = ((zc[zc.length - 1] - zc[0]) / (zc.length - 1)) * dx / 1000;
    ok('délka závětrné vlny [km]', lam, 2 * Math.PI / K / 1000, 0.5);
    const amp = (a: number, b: number) => Math.max(...Array.from(row.subarray(a, b), Math.abs));
    ok('vlny jsou v závětří, ne v návětří (poměr)', amp(60, 105) / amp(150, 195), 0, 0.25);
}
// 3) orientace: jižní vítr (v>0, k severu) → závětří v horních řádcích
{
    const dx = 700, p = prof(() => 0, z => (z < 3900 ? 0.018 : 0.006), 20);
    const F = await solveWaves(ridge(dx, 2500, 300, 'y'), n, dx, p, [8]);
    const col = Array.from({ length: n }, (_, j) => Math.abs(F.w[0][j * n + 128]));
    ok('jižní vítr: návětří/závětří', Math.max(...col.slice(150, 195)) / Math.max(...col.slice(60, 105)), 0, 0.25);
}
// 4) reálný profil včetně obratu větru zůstane konečný; čas
{
    const P = [950, 925, 900, 850, 800, 700, 600, 500, 400, 300, 200, 150];
    const G = [560, 780, 1010, 1480, 1960, 3010, 4200, 5570, 7180, 9150, 11800, 13600];
    const lv = P.map((p, i) => ({ p, gh: G[i], temp: 280 - 6 * (G[i] / 1000), dew: 272 - 6 * (G[i] / 1000), wind: 12 + i * 2, dir: (200 + i * 20) % 360 }));
    const F = await (async () => { const t = Date.now(); const r = await solveWaves(ridge(700, 3000, 700, 'x'), n, 700, buildProfile(lv, 400), outLevels(400, DZ)); console.log('čas', Date.now() - t, 'ms'); return r; })();
    const mx = Math.max(...F.w.map(a => a.reduce((s, q) => Math.max(s, Math.abs(q)), 0)));
    ok('stáčení větru: konečné max |w|', Number.isFinite(mx) && mx < 40 ? 0 : 1, 0, 0);
    console.log('max |w|', mx.toFixed(1));
}
// 5) vysoký hřeben: u země vzduch na návětří stoupá, v závětří klesá a kopíruje terén
const one = [new Float32Array(n * n).fill(1)];
{
    const dx = 700, h = ridge(dx, 5000, 1000, 'x'), p = prof(() => 10, () => 0.012);
    const S = await buildScene(h.map(q => q), [p], one, await solveWaves(h, n, dx, p, outLevels(0, DZ)), 10);
    const at = (i: number) => { const q = 128 * n + i; const k = Math.ceil(h[q] / DZ); return S.w[k][q]; };
    ok('návětrný svah stoupá', at(123) > 1 ? 1 : 0, 1, 0);
    ok('závětrný svah klesá', at(133) < -1 ? 1 : 0, 1, 0);
    ok('nejnižší proudnice = terén [m]', S.eta[0][128 * n + 128], 1000, 1);
    console.log('lámání po hladinách', S.brk.slice(0, 20).map(b => b.subarray(128 * n, 129 * n).reduce((x, y) => x + y, 0)).join(' '));
    ok('NH/U = 1,2: vlna se láme nad hřebenem', S.brk.some(b => b.subarray(128 * n + 115, 128 * n + 145).some(x => x)) ? 1 : 0, 1, 0);
}
// 6) mírný kopec se nesmí lámat a omezení nesmí výsledek změnit
{
    const dx = 700, h = ridge(dx, 5000, 200, 'x'), p = prof(() => 15, () => 0.01);
    const L = outLevels(0, DZ), F = await solveWaves(h, n, dx, p, L), raw = F.w[20].slice();
    const S = await buildScene(h.map(q => q), [p], one, F, 10);
    ok('mírný kopec: počet lámání', S.brk.slice(0, 40).reduce((t, b) => t + b.reduce((x, y) => x + y, 0), 0), 0, 0);
    const mx = (a: Float32Array) => a.reduce((x, y) => Math.max(x, Math.abs(y)), 0);
    ok('mírný kopec: síla vlny beze změny', mx(S.w[20]) / mx(raw), 1, 0.12);
}
// 8) přízemní tření zeslabí vzdálené zachycené vlny
{
    const dx = 700, p = prof(() => 20, z => (z < 3900 ? 0.018 : 0.006)), h = ridge(dx, 2500, 300, 'x');
    const far = async (surface: boolean) => { const F = await solveWaves(h, n, dx, p, [8], { surface }); return Math.max(...Array.from(F.w[0].subarray(128 * n + 170, 128 * n + 205), Math.abs)); };
    const r = (await far(true)) / (await far(false));
    ok('tření: vlny 30–55 km za hřebenem / bez tření', r, 0.65, 0.3);
    const F = await solveWaves(h, n, dx, p, [15]);
    ok('převládající délka vlny [km]', F.lambda, 9.4, 1.5);
}
// 9) pět stejných sondáží dá totéž co jedna; váhy dávají 1
{
    const dx = 1400, m = 128, h0 = new Float32Array(m * m);
    for (let q = 0; q < m * m; q++) h0[q] = 600 / (1 + (((q % m) - 64) * dx / 5000) ** 2);
    const p = prof(() => 18, () => 0.011), W = soundingWeights(m, dx, [[0, 0], [42000, 0], [-42000, 0], [0, 42000], [0, -42000]]);
    ok('součet vah', W.reduce((t, w) => t + w[777], 0), 1, 1e-6);
    const A = await solveWaves(h0, m, dx, p, [10, 20]);
    let B: any; for (const w of W) B = await solveWaves(h0, m, dx, p, [10, 20], { weight: w, into: B });
    ok('5 stejných sondáží = 1', Math.max(...A.w[1].map((v, q) => Math.abs(v - B.w[1][q]))), 0, 1e-3);
}
// 10) strop vlny: známá výchylka; nikdy pod lenticularis; zachycená vlna končí níž; nulový vítr nahoře = 'wind'
{
    const dx = 700, h = ridge(dx, 6000, 500, 'x');
    const run = async (N: (z: number) => number, U: (z: number) => number = () => 16, cloudAt = 0) => { const p = prof(U, N); if (cloudAt) p.spread = Float64Array.from({ length: NZ }, (_, k) => (Math.abs(k * DZ - cloudAt) < 500 ? 0.75 : 12)); return buildScene(h.map(q => q), [p], one, await solveWaves(h, n, dx, p, outLevels(0, DZ)), 10); };
    const S = await run(() => 0.011), M = topSlice(S);
ok('řez u stropu jen tam, kde strop je', M.swing.every((v, q) => S.crown[q] === S.crown[q] ? v === v : v === 0) ? 1 : 0, 1, 0);
    // pruhy musí být vidět po celé ploše se stropem, i když je tam pohyb slabý
    let shown = 0, all = 0; for (let j = 60; j < 196; j++) for (let i = 60; i < 196; i++) { const q = j * n + i; if (S.crown[q] === S.crown[q]) { all++; if (Math.abs(M.swing[q]) > 0.25) shown++; } }
    ok('podíl plochy se stropem, kde jsou pruhy', shown / all, 0.75, 0.25);
    // strop v bodě souhlasí s výchylkou spočtenou zvlášť
    const q0 = 128 * n + 128, amp = (k: number) => { let a = -1e9, b = 1e9; for (let y = -11; y <= 11; y++) for (let x = -11; x <= 11; x++) { const v = S.eta[k][q0 + y * n + x]; a = Math.max(a, v); b = Math.min(b, v); } return (a - b) / 2; };
    let hi = 0; for (let k = 0; k < S.nl; k++) if (k * DZ >= S.ridge && k * DZ <= 16000 && amp(k) >= SWAY && (!hi || k * DZ - hi <= 2000)) hi = k * DZ;
    ok('strop = nejvyšší místo s výchylkou 150 m', S.crown[q0], hi, 700);
    const med = (T: Float32Array) => { const v = Array.from(T).filter(x => x === x).sort((a, b) => a - b); return v[v.length >> 1]; };
    // úzký hřeben: pod slabě stabilním vzduchem je vlna zachycená a s výškou slábne
    const thin = ridge(dx, 2500, 400, 'x'), narrow = async (N: (z: number) => number) => { const p = prof(() => 20, N); return med((await buildScene(thin.map(q => q), [p], one, await solveWaves(thin, n, dx, p, outLevels(0, DZ)), 10)).crown); };
    const low = await narrow(z => (z < 3900 ? 0.018 : 0.006)), high = await narrow(() => 0.013);
    console.log('strop volné vlny', high.toFixed(0), 'zachycené', low.toFixed(0));
    ok('zachycená vlna končí níž', low < high - 1500 ? 1 : 0, 1, 0);
    const W = await run(() => 0.011, z => (z < 6000 ? 16 : Math.max(0.5, 16 - (z - 6000) / 150)));
    console.log('vítr končí v 8,4 km, strop', med(W.crown).toFixed(0), topReason(W, 128, 128));
    ok('vlna nepřekročí výšku, kde vítr skončí', med(W.crown) > 5000 && med(W.crown) < 8800 ? 1 : 0, 1, 0);
    // mrak ve výšce, kde je výchylka už slabší
    const C = await run(z => (z < 3900 ? 0.02 : 0.004), () => 16, 6500); let above = 0, cells = 0;
    for (let j = 60; j < 196; j++) for (let i = 60; i < 196; i++) for (let k = 0; k < C.nl; k++) if (C.cloud[k][j * n + i] === 2) { cells++; if (k * DZ > (C.crown[j * n + i] || 0) + 700) above++; }
    ok('lenticularis v testu existuje', cells > 50 ? 1 : 0, 1, 0);
    ok(`lenticularis nad stropem (z ${cells} políček)`, cells ? above / cells : 0, 0, 0.02);
}
// 10b) vítr u dna údolí se nahradí větrem pod hřebeny, výš se nic nemění; směr pruhů
{
    const p = prof(z => (z < 400 ? 2 : 15), () => 0.011), o = overRidges(p, 0, 1000);
    ok('vítr u dna', o.u[0], 15, 1e-9); ok('nad 60 % výšky hor beze změny', Math.max(...Array.from(o.u.slice(3), (x, k) => Math.abs(x - p.u[k + 3]))), 0, 1e-9);
    ok('stojící vzduch až nad 60 %: beze změny', overRidges(p, -900, 100) === p ? 1 : 0, 1, 0);
    for (const deg of [0, 30, 90, 150]) {
        const h = new Float32Array(n * n), a = (deg * Math.PI) / 180, dx = 700;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const e = (i - 128) * dx, s = (j - 128) * dx, d = e * Math.cos(a) + s * Math.sin(a), l = e * Math.sin(a) - s * Math.cos(a); h[j * n + i] = 400 / (1 + (d / 3000) ** 2) * Math.exp(-((l / 40000) ** 2)); }
        const q = prof(() => 15 * Math.cos(a), () => 0.011, -15 * Math.sin(a)), F = await solveWaves(h, n, dx, q, [10, 15]);
        const off = Math.abs(F.crests - deg); ok(`směr pruhů za hřebenem ${deg}°`, Math.min(off, 180 - off), 0, 3);
    }
}
// 11) mrak má spodní i horní hranici
{
    const dx = 700, h = ridge(dx, 6000, 600, 'x'), p = prof(() => 16, () => 0.01);
    p.spread = Float64Array.from({ length: NZ }, (_, k) => (Math.abs(k * DZ - 5000) < 700 ? 1.5 : 12));
    const S = await buildScene(h.map(q => q), [p], one, await solveWaves(h, n, dx, p, outLevels(0, DZ)), 10);
    let best: [number, number, number][] = []; for (let i = 80; i < 180; i++) { const c = cloudLayers(S, 128 * n + i); if (c.length > best.length) best = c; }
    console.log('mrak', JSON.stringify(best));
    ok('mrak existuje a nahoře končí pod 7 km', best.length && best[best.length - 1][1] < 7000 ? 1 : 0, 1, 0);
    ok('řez má sloupce', crossSection(S, 128, 128, 270).dist.length, 181, 60);
}
// 12) vlhkost: suchý vzduch beze změny, nasycený slabší stabilita, ale nikdy pod plně vlhkou
{
    const P = [900, 800, 700, 600, 500, 400, 300, 200], G = [1000, 1950, 3000, 4200, 5550, 7150, 9100, 11750], T = [3, -2, -8, -15, -23, -34, -48, -58];
    const mk = (s: number) => buildProfile(P.map((p, i) => ({ p, gh: G[i], temp: 273.15 + T[i], dew: 273.15 + T[i] - s, wind: 20, dir: 270 })), 500);
    const A = new Float64Array(NZ).fill(300), at = (p: Profile) => p.n2[12], dry = mk(12), sat = mk(0.1), near = mk(1.5);
    ok('suchý vzduch: stabilita beze změny', at(moisten(dry, A)) / at(dry), 1, 1e-9);
    const f = (at(near) - at(moisten(near, A))) / (at(near) - near.wet![12]);
    ok('1,5 °C pod nasycením, kmit 300 m: podíl v mraku', f, Math.acos(1.5 / 0.008 / 300) / Math.PI, 0.02);
    const g = (at(sat) - at(moisten(sat, A))) / (at(sat) - sat.wet![12]);
    ok('hustý mrak: podíl v mraku mezi 0,5 a 1', g, 0.68, 0.06);
}
// 13) otáčení Země: svislé vlnové číslo m² = K²(N² − σ²)/(σ² − f²)
{
    const dx = 2100, K = (2 * Math.PI) / ((n * dx) / 2), U = 10, N = 0.02, h = new Float32Array(n * n);
    for (let q = 0; q < n * n; q++) h[q] = 100 * Math.cos(K * (q % n) * dx);
    for (const f of [0, 1.2e-4]) {
        const p = prof(() => U, () => N);
        const F = await solveWaves(h, n, dx, p, [0, 5], { friction: 1e-6, surface: false, coriolis: f, withRotor: false });
        const ph = F.w.map(w => { let a = 0, b = 0; for (let i = 0; i < n; i++) { a += w[i] * Math.cos(K * i * dx); b += w[i] * Math.sin(K * i * dx); } return Math.atan2(b, a); });
        let d = ph[0] - ph[1]; while (d < 0) d += 2 * Math.PI; while (d > 2 * Math.PI) d -= 2 * Math.PI;
        const s = K * U, m = K * Math.sqrt((N * N - s * s) / (s * s - f * f));
        let want = (m * 1000) % (2 * Math.PI);
        ok(`svislý posun fáze na 1 km, f = ${f}`, Math.min(d, 2 * Math.PI - d), Math.min(want, 2 * Math.PI - want), 0.02);
    }
}
// 14) do 30 km: hydrostatická vlna podle Queneyho i se zesílením řídnoucím vzduchem, bez odrazu shora
{
    const dx = 1000, a = 10000, U = 20, N = 0.02, l = N / U, z30 = Array.from({ length: NZ_HIGH }, (_, i) => i * DZ), F_ = (g: (z: number) => number) => Float64Array.from(z30, g);
    const p: Profile = { ref: 0, dz: DZ, nz: NZ_HIGH, u: F_(() => U), v: F_(() => 0), uzz: F_(() => 0), vzz: F_(() => 0), n2: F_(() => N * N), temp: F_(() => 220), spread: F_(() => 10), topData: 31000, thin: F_(z => Math.exp(z / 13000)) };
    const F = await solveWaves(ridge(dx, a, 50, 'x'), n, dx, p, [75, 100, 125, 145], { friction: 1e-5, surface: false, withRotor: false });
    F.levels.forEach((k, o) => {
        const z = k * DZ, g = Math.exp(z / 13000); let e = 0, m = 0;
        const mean = F.eta[o].reduce((s, q) => s + q, 0) / (n * n);
        for (let i = 88; i < 168; i++) {
            const x = (i - n / 2) * dx, w = ((50 * a * (a * Math.cos(l * z) - x * Math.sin(l * z))) / (x * x + a * a)) * g;
            e = Math.max(e, Math.abs(F.eta[o][128 * n + i] - mean - w + ((50 * Math.PI * a) / (n * dx)) * Math.cos(l * z) * g)); m = Math.max(m, Math.abs(w));
        }
        ok(`Queney do 30 km, z=${z / 1000} km, chyba/amplituda (amplituda ${m.toFixed(0)} m)`, e / m, 0, 0.25);
    });
    // celý řetězec do 30 km: konečné hodnoty, růst zastaví lámání
    const h = ridge(700, 5000, 900, 'x'), L = outLevels(0, DZ, 2, CEILING_HIGH);
    const S = await buildScene(h.map(q => q), [p], one, await solveWaves(h, n, 700, p, L), 10, { top: CEILING_HIGH });
    const mx = S.w.map(w => w.reduce((x, y) => Math.max(x, Math.abs(y)), 0));
    console.log('max |w| po 4 km', mx.filter((_, i) => i % 10 === 0).map(x => x.toFixed(1)).join(' '), '| lámání', S.brk.filter((_, i) => i % 10 === 0).map(b => (b.some(v => v) ? 1 : 0)).join(''));
    ok('do 30 km konečné', mx.every(Number.isFinite) && Math.max(...mx) < 60 ? 1 : 0, 1, 0);
}
// 15) stojící vzduch: ½U² = N²(H−h)²/2 → h = H − U/N
{
    const p = prof(() => 6, () => 0.012);
    ok('stojící vzduch, U = 6, N = 0,012, H = 1200', stagnantDepth(p, 1200), 700, 15);
    ok('silný vítr: nic nestojí', stagnantDepth(prof(() => 20, () => 0.012), 1200), 0, 0);
    ok('slabý vítr: nejvýš 85 %', stagnantDepth(prof(() => 1, () => 0.015), 1200), 1020, 1);
}
// 16) navázání dat nad 13 km, jinový bod a hladká křivka
{
    const lo = [[500, 5500, -20, 20], [300, 9100, -45, 30], [150, 13200, -58, 34]].map(([p, gh, t, w]) => ({ p, gh, temp: 273.15 + t, dew: 210, wind: w, dir: 270 }));
    const hi = [[150, 13500, -54, 30], [100, 16000, -61, 25], [50, 20300, -69, 15], [10, 29600, -78, 51]].map(([p, gh, t, w]) => ({ p, gh, temp: 273.15 + t, dew: 200, wind: w, dir: 270 }));
    const e = extendSounding(lo, hi);
    ok('hladiny rostou', e.every((l, i) => !i || l.gh > e[i - 1].gh) && e.length === 6 ? 1 : 0, 1, 0);
    ok('nahoře platí vyšší model', e[5].wind, 51, 0.5);
    ok('jinový bod ve 30 hPa [°C]', stratoFrost(30) - 273.15, -87.7, 1);
    const p = buildProfile(e, 500, NZ_HIGH);
    ok('profil do 30 km', p.n2.every(x => x > 0 && x < 2e-3) && p.nz === NZ_HIGH ? 1 : 0, 1, 0);
    ok('zesílení ve 29 km', p.thin![145], 6.2, 0.2);
    const g = monotone([0, 1, 2, 3], [0, 0, 5, 5]); let bad2 = 0; for (let q = 0; q <= 3; q += 0.05) if (g(q) < -1e-9 || g(q) > 5 + 1e-9) bad2++;
    ok('křivka nepřekmitne', bad2, 0, 0);
}
console.log(bad ? `NEPROŠLO: ${bad}` : 'vše v pořádku');
process.exit(bad ? 1 : 0);
})();
