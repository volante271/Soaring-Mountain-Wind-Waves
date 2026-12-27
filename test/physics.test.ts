import { solveWaves } from '../src/solver';
import { buildScene, climbFrom, climbMap, cloudLayers, crossSection, outLevels, soundingWeights } from '../src/analysis';
import { buildProfile, NZ, DZ, densityRatio, sinkAt, type Profile } from '../src/profile';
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
// 7) opadání podle hustoty (MSA: 0,413 v 9 km → 0,3813; 13 km → 0,2168)
ok('hustota 9 km', densityRatio(9000), 0.3813, 0.001);
ok('hustota 13 km', densityRatio(13000), 0.2168, 0.001);
ok('opadání 0,8 m/s ve 13 km', sinkAt(0.8, 13000), 1.72, 0.01);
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
// 10) stoupání: vlna se naklání proti větru a dráha ji sleduje; výš než svisle, vyšší opadání = níž
{
    const dx = 700, h = ridge(dx, 6000, 500, 'x'), p = prof(() => 16, () => 0.01);
    const S = await buildScene(h.map(q => q), [p], one, await solveWaves(h, n, dx, p, outLevels(0, DZ)), 10);
    const sec = S.w[Math.round(4000 / DZ)]; let b = 100; for (let i = 90; i < 170; i++) if (sec[128 * n + i] > sec[128 * n + b]) b = i;
    console.log('w v 2,5 km', sec[128*n+b].toFixed(2), 'sloupec', b, Array.from({length:20},(_,k)=>S.w[k*2+6][128*n+b].toFixed(2)).join(' '));
    const lo = climbFrom(S, b, 128, 4000, 0.5), hi = climbFrom(S, b, 128, 4000, 0.8);
    console.log('dostup', lo?.top, lo?.end, 'posun', lo && lo.path[lo.path.length - 1][0] - b, '| opadání 0,8:', hi?.top);
    ok('dráha jde proti větru', lo && lo.path[lo.path.length - 1][0] < b ? 1 : 0, 1, 0);
    ok('větší opadání nevynese výš', (hi?.top ?? 0) <= (lo?.top ?? 0) ? 1 : 0, 1, 0);
    const M = climbMap(S, 4000, 0.5).top[128 * n + b];
    ok('mapa a bod se shodují', M, lo?.top ?? 0, 1);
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
console.log(bad ? `NEPROŠLO: ${bad}` : 'vše v pořádku');
process.exit(bad ? 1 : 0);
})();
