<div class="plugin__mobile-header">{title}</div>
<section class="plugin__content">
    <div
        class="plugin__title plugin__title--chevron-back"
        on:click={() => bcast.emit('rqstOpen', 'menu')}
    >
        {title}
    </div>

    <p class="hint">
        Klikněte do mapy v horách. Klik uvnitř spočtené oblasti posune řez, klik mimo ni spočítá novou.
    </p>

    <div class="row">
        <label>
            Model
            <select bind:value={model} on:change={() => loc && load(loc.lat, loc.lon)}>
                {#each MODELS as [id, label]}<option value={id}>{label}</option>{/each}
            </select>
        </label>
        <label>
            Vrstva
            <select bind:value={layer} on:change={redraw}>
                {#each LAYERS as [id, label]}<option value={id}>{label}</option>{/each}
            </select>
        </label>
    </div>
    <div class="row">
        <label>
            Výška: <b>{alt} m n. m.</b>
            <input type="range" min={altMin} max={altMax} step="100" bind:value={alt} on:input={redrawSoon} />
        </label>
        <label>
            Klesání kluzáku: <b>{num(sink)} m/s</b>
            <input type="range" min="0.4" max="3" step="0.1" bind:value={sink} on:input={redrawSoon} />
        </label>
    </div>

    {#if busy}<p class="note" role="status">{busy}</p>{/if}
    {#if error}<p class="note note--bad" role="alert">{error}</p>{/if}

    {#if scene && diag}
        <p class="when"><b>{timeLabel}</b> · {modelLabel}</p>
        <div class="legend">
            {#if layer === 'w'}
                <span>−{num(wMax)}</span><i style="background:{gradient(wLegend)}"></i><span>+{num(wMax)} m/s</span>
            {:else if layer === 'rotor'}
                <b style="background:#fbb315"></b> silné zpomalení větru
                <b style="background:#dc3c3d"></b> možný rotor
            {:else}
                <span>{alt}</span><i style="background:{gradient(altColor)}"></i><span>{altTop} m</span>
                <b class="hatch"></b> končí v mraku
            {/if}
        </div>

        <h3>Řez po větru</h3>
        <div class="section" bind:clientWidth={width}>
            <canvas bind:this={canvas} on:mousemove={hover} on:mouseleave={() => (tip = '')}></canvas>
            <div class="tip">{tip || 'Najeďte myší na řez a uvidíte hodnoty.'}</div>
        </div>
        <p class="hint">
            Červená stoupá, modrá klesá. Šrafovaně vlnový mrak. Pruh nad terénem: žlutá a červená = riziko
            rotoru. Čáry jsou proudnice.
        </p>

        <h3>Co to znamená</h3>
        <ul>
            <li>
                Vítr ve výšce hřebenů ({Math.round(diag.ridge)} m): <b>{Math.round(diag.wind.speed * 3.6)} km/h</b>
                od {Math.round(diag.wind.dir)}°{diag.wind.speed < 7 ? '. Na použitelnou vlnu spíš slabý.' : '.'}
            </li>
            <li>
                Nejsilnější stoupání v oblasti: <b>{num(diag.maxW)} m/s</b> v {diag.maxAlt} m.
            </li>
            <li>
                {diag.trapped
                    ? 'Vítr a stabilita s výškou přejí zachyceným vlnám: čekejte řadu vln za hřebenem.'
                    : 'Vlna se spíš šíří vzhůru: nejsilnější bude přímo nad hřebenem a těsně za ním.'}
                Přirozená délka vlny je asi {Math.round(diag.lambda)} km.
            </li>
            {#if diag.nonlin > 1}
                <li class="warn">
                    ⚠ Proudění je silně nelineární (NH/U = {num(diag.nonlin)}). Vlny se mohou lámat a vzduch hory
                    obtékat. Spočtené rychlosti berte jako horní odhad.
                </li>
            {/if}
            {#if diag.rotorShare > 0.002}
                <li class="warn">⚠ Pod vlnou vychází obrácené proudění u země. Počítejte s rotory a silnou turbulencí.</li>
            {/if}
            {#if scene.prof.topData < 7000}
                <li class="warn">
                    ⚠ Model dodal data jen do {Math.round(scene.prof.topData)} m. Výš jde o odhad, zkuste ECMWF.
                </li>
            {/if}
        </ul>

        <h3>Vývoj v čase</h3>
        {#if series.length}
            <div class="bars">
                {#each series as s}
                    <button
                        class:now={s.i === ti}
                        title="{fmt(s.ts)}: {num(s.w)} m/s"
                        aria-label="{fmt(s.ts)}: {num(s.w)} m/s"
                        on:click={() => pickTime(s.i)}
                    >
                        <span style="height:{Math.max(2, (s.w / seriesMax) * 64)}px"></span>
                    </button>
                {/each}
            </div>
            <div class="axis"><span>{fmt(series[0].ts)}</span><span>{fmt(series[series.length - 1].ts)}</span></div>
            <p class="hint">
                Silné stoupání mezi 2 a 6 km nad okolím, nejvyšší sloupec {num(seriesTop)} m/s. Klik přepne čas.
            </p>
        {:else}
            <p class="hint">Počítám časovou řadu…</p>
        {/if}

        <details>
            <summary>Tabulka hodnot v bodě</summary>
            <table>
                <thead><tr><th>Výška</th><th>Vítr</th><th>Směr</th><th>w</th><th>N</th><th>T−Td</th></tr></thead>
                <tbody>
                    {#each table as r}
                        <tr>
                            <td>{r.z} m</td><td>{Math.round(r.speed * 3.6)} km/h</td><td>{Math.round(r.dir)}°</td>
                            <td>{num(r.w)} m/s</td><td>{r.n.toFixed(4).replace('.', ',')} s⁻¹</td><td>{num(r.spread)} K</td>
                        </tr>
                    {/each}
                </tbody>
            </table>
        </details>

        <div class="row buttons">
            <button class="button" on:click={recenter}>Spočítat oblast kolem bodu</button>
            <button class="button" on:click={exportKml}>Stáhnout KML pro Google Earth</button>
        </div>
    {/if}

    <p class="hint foot">
        Zjednodušený lineární výpočet z jedné sondáže na návětrné straně. Nezahrnuje termiku, srážky ani denní
        brízy. Není to letecká předpověď: před letem ověřte oficiální meteorologické informace.
        Terén: Terrain Tiles (Mapzen, AWS Open Data).
    </p>
</section>

<script lang="ts">
    import bcast from '@windy/broadcast';
    import { getPointForecastData } from '@windy/fetch';
    import { map } from '@windy/map';
    import { singleclick } from '@windy/singleclick';
    import store from '@windy/store';

    import { onDestroy, onMount, tick } from 'svelte';

    import config from './pluginConfig';
    import {
        bilinear, buildScene, ceilingMap, climbMap, crossSection, diagnose, inner, OUT_LEVELS, wMap,
        type Diagnostics, type Scene, type Section,
    } from './analysis';
    import { buildKml } from './kml';
    import { buildProfile, parseSounding, sample, windAt } from './profile';
    import { altColor, drawMap, drawSection, gradient, wLegend, type MapLayer, type SectionView } from './render';
    import { solveWaves } from './solver';
    import { fromCell, halve, loadTerrain, makeGrid, referenceHeight, taper, toCell, type Grid } from './terrain';

    import type { LatLon } from '@windy/interfaces';

    const { name, title } = config;
    const N = 256;
    const DX = 700;
    const UPWIND_KM = 50;

    const MODELS = [
        ['ecmwf', 'ECMWF (svět)'],
        ['czeAladin', 'ALADIN (Česko)'],
        ['iconD2', 'ICON-D2 (střední Evropa)'],
        ['iconEu', 'ICON-EU (Evropa)'],
        ['arome', 'AROME (Francie, Alpy)'],
        ['icon', 'ICON (svět)'],
        ['gfs', 'GFS (svět)'],
    ] as const;
    const LAYERS = [
        ['w', 'Stoupání a klesání'],
        ['climb', 'Kam vynese stoupání odsud'],
        ['ceiling', 'Strop vlny'],
        ['rotor', 'Riziko rotoru'],
    ] as const;

    type Model = (typeof MODELS)[number][0];
    type Data = Record<string, (number | null)[]> & { ts: number[] };

    let model: Model = 'ecmwf';
    let layer: (typeof LAYERS)[number][0] = 'w';
    let alt = 3000;
    let sink = 0.8;
    let altMin = 500;
    let altMax = 10000;
    let busy = '';
    let error = '';
    let loc: LatLon | null = null;
    let point: [number, number] = [N / 2, N / 2];
    let grid: Grid | null = null;
    let elev: Float32Array | null = null;
    let elevKey = '';
    let ref = 0;
    let data: Data | null = null;
    let ti = 0;
    let scene: Scene | null = null;
    let diag: Diagnostics | null = null;
    let section: Section | null = null;
    let view: SectionView | null = null;
    let canvas: HTMLCanvasElement;
    let width = 0;
    let tip = '';
    let modelLabel = '';
    let series: { i: number; ts: number; w: number }[] = [];
    let table: { z: number; speed: number; dir: number; w: number; n: number; spread: number }[] = [];
    let wMax = 3;
    let job = 0;
    let solveJob = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let drawTimer: ReturnType<typeof setTimeout> | undefined;

    let overlay: L.ImageOverlay | null = null;
    let line: L.Polyline | null = null;

    const num = (x: number) => x.toFixed(1).replace('.', ',').replace('-', '−');
    const fmt = (ts: number) =>
        new Date(ts).toLocaleString('cs-CZ', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
    const pause = () => new Promise(r => setTimeout(r, 30));

    $: seriesTop = Math.max(0, ...series.map(s => s.w));
    $: seriesMax = Math.max(1, seriesTop);
    $: timeLabel = data ? fmt(data.ts[ti]) : '';
    $: altTop = Math.max(alt + 1000, altMax);
    $: if (canvas && section && width) {
        paintSection();
    }

    const nearest = (ts: number[], t: number) =>
        ts.reduce((best, x, i) => (Math.abs(x - t) < Math.abs(ts[best] - t) ? i : best), 0);

    const fetchSounding = async (lat: number, lon: number): Promise<Data> => {
        const res = await getPointForecastData(model, { lat, lon, step: 3 }, { header: true, sounding: true });
        const s = res.data?.sounding as unknown as Data | undefined;
        if (!s?.ts?.length || parseSounding(s, 0).length < 4) {
            throw new Error('Tento model tu nedodává výšková data. Zkuste ECMWF nebo jiné místo.');
        }
        return s;
    };

    const upwind = (g: Grid, dir: number): LatLon => {
        const a = (dir * Math.PI) / 180;
        const c = (UPWIND_KM * 1000) / g.dx;
        return fromCell(g, N / 2 + Math.sin(a) * c, N / 2 - Math.cos(a) * c);
    };

    async function load(lat: number, lon: number) {
        const id = ++job;
        solveJob++;
        error = '';
        busy = 'Stahuji terén a sondáž…';
        loc = { lat, lon };
        try {
            const g = makeGrid(lat, lon, N, DX);
            const key = `${lat.toFixed(4)}/${lon.toFixed(4)}`;
            const [e, center] = await Promise.all([
                key === elevKey && elev ? Promise.resolve(elev) : loadTerrain(g),
                fetchSounding(lat, lon),
            ]);
            if (id !== job) {
                return;
            }
            const r = referenceHeight(e);
            const i = nearest(center.ts, store.get('timestamp'));
            const dir = windAt(buildProfile(parseSounding(center, i), r), r + 1500).dir;
            const up = upwind(g, dir);
            // Profil má popisovat vzduch, který na hory teprve přitéká.
            const d = await fetchSounding(up.lat, up.lon).catch(() => center);
            if (id !== job) {
                return;
            }
            const moved = key !== elevKey;
            grid = g;
            elev = e;
            elevKey = key;
            ref = r;
            data = d;
            ti = nearest(d.ts, store.get('timestamp'));
            modelLabel = MODELS.find(m => m[0] === model)?.[1] ?? model;
            altMin = Math.ceil(r / 100) * 100;
            altMax = altMin + 9500;
            if (moved) {
                point = [N / 2, N / 2];
            }
            await compute();
            if (id !== job) {
                return;
            }
            if (moved && diag) {
                alt = Math.round((diag.ridge + 1000) / 100) * 100;
                redraw();
            }
            if (id === job) {
                await computeSeries(id);
            }
        } catch (err) {
            if (id === job) {
                clearMap();
                scene = null;
                series = [];
                busy = '';
                error = err instanceof Error ? err.message : 'Data se nepodařilo načíst. Zkuste to znovu.';
            }
        }
    }

    async function compute() {
        const id = ++solveJob;
        if (!elev || !data) {
            return;
        }
        busy = 'Počítám vlny…';
        await pause();
        if (id !== solveJob) {
            return;
        }
        try {
            const prof = buildProfile(parseSounding(data, ti), ref);
            const field = solveWaves(taper(elev, N, ref), N, DX, prof, OUT_LEVELS);
            scene = buildScene(elev, N, prof, field, windAt(prof, ref + 1000).dir);
            diag = diagnose(scene);
            error = '';
        } catch (err) {
            scene = null;
            clearMap();
            error = err instanceof Error ? err.message : 'Výpočet selhal.';
        }
        busy = '';
        redraw();
        await tick();
    }

    async function computeSeries(id: number) {
        series = [];
        if (!elev || !data) {
            return;
        }
        const d = data;
        const half = N / 2;
        const h = halve(taper(elev, N, ref), N);
        const from = nearest(d.ts, Date.now());
        const out: typeof series = [];
        const [a, b] = inner(half, 0.25);
        for (let i = from; i < Math.min(d.ts.length, from + 25); i++) {
            await pause();
            if (id !== job) {
                return;
            }
            try {
                const f = solveWaves(h, half, DX * 2, buildProfile(parseSounding(d, i), ref), [10, 15, 20, 25, 30], false);
                let best = 0;
                for (const w of f.w) {
                    const v: number[] = [];
                    for (let j = a; j < b; j++) {
                        for (let q = a; q < b; q++) {
                            v.push(w[j * half + q]);
                        }
                    }
                    v.sort((x, y) => x - y);
                    best = Math.max(best, v[Math.floor(v.length * 0.99)]);
                }
                out.push({ i, ts: d.ts[i], w: best });
            } catch {
                // termín bez úplných dat vynecháme
            }
        }
        series = out;
    }

    function clearMap() {
        overlay?.remove();
        line?.remove();
        overlay = null;
        line = null;
    }

    function redrawSoon() {
        clearTimeout(drawTimer);
        drawTimer = setTimeout(redraw, 60);
    }

    function redraw() {
        if (!scene || !grid || !diag) {
            return;
        }
        wMax = Math.max(2, Math.min(8, Math.ceil(diag.maxW * 0.7)));
        let L_: MapLayer;
        if (layer === 'w') {
            L_ = { kind: 'w', data: wMap(scene, alt), max: wMax };
        } else if (layer === 'rotor') {
            L_ = { kind: 'rotor', data: scene.field.rotor };
        } else {
            const c = layer === 'climb' ? climbMap(scene, alt, sink) : ceilingMap(scene, alt, sink);
            L_ = { kind: 'climb', data: c, lo: alt, hi: Math.max(alt + 1000, altMax) };
        }
        const url = drawMap(L_, N).toDataURL();
        const [a, b] = inner(N);
        const nw = fromCell(grid, a, a);
        const se = fromCell(grid, b, b);
        const bounds: L.LatLngBoundsExpression = [[se.lat, nw.lon], [nw.lat, se.lon]];
        if (overlay) {
            overlay.setBounds(bounds);
            overlay.setUrl(url);
        } else {
            overlay = new L.ImageOverlay(url, bounds, { opacity: 0.85 }).addTo(map);
        }

        const dir = diag.wind.dir;
        section = crossSection(scene, point[0], point[1], dir);
        const ends = section.ends.map(([x, y]) => {
            const p = fromCell(grid as Grid, x, y);
            return [p.lat, p.lon] as [number, number];
        });
        line?.remove();
        line = new L.Polyline(ends, { color: '#191919', weight: 2, dashArray: '6 5' }).addTo(map);

        const s = scene;
        table = [];
        for (let z = Math.ceil((s.prof.ref + 1) / 500) * 500; z <= s.prof.ref + 9500; z += 500) {
            table.push({
                z,
                ...windAt(s.prof, z),
                w: bilinear(wMap(s, z).map(v => (v !== v ? 0 : v)), N, point[0], point[1]),
                n: Math.sqrt(sample(s.prof, s.prof.n2, z)),
                spread: sample(s.prof, s.prof.spread, z),
            });
        }
    }

    function paintSection() {
        if (!section || !scene) {
            return;
        }
        view = drawSection(canvas, section, {
            width, height: 300,
            zMin: Math.max(0, scene.prof.ref - 200), zMax: scene.prof.ref + 9500,
            max: wMax, alt,
        });
    }

    function hover(e: MouseEvent) {
        if (!section || !view) {
            return;
        }
        const d = view.dAt(e.offsetX);
        const z = view.zAt(e.offsetY);
        const s = section;
        const i = Math.round(((d - s.dist[0]) / (s.dist[s.dist.length - 1] - s.dist[0])) * (s.dist.length - 1));
        const k = Math.round((z - s.z[0]) / (s.z[1] - s.z[0]));
        if (i < 0 || i >= s.dist.length || k < 0 || k >= s.z.length) {
            tip = '';
            return;
        }
        tip =
            z < s.elev[i]
                ? `Terén ${Math.round(s.elev[i])} m n. m.`
                : `${Math.round(s.z[k])} m · ${num(s.w[i][k])} m/s · ${num(Math.abs(d))} km ${d >= 0 ? 'po větru' : 'proti větru'}${s.cloud[i][k] ? ' · vlnový mrak' : ''}`;
    }

    function pickTime(i: number) {
        if (data) {
            setTime(i);
            store.set('timestamp', data.ts[i]);
        }
    }

    function setTime(i: number) {
        if (i !== ti) {
            ti = i;
            compute();
        }
    }

    const onTimestamp = (t: number) => {
        clearTimeout(timer);
        timer = setTimeout(() => data && !busy.startsWith('Stahuji') && setTime(nearest(data.ts, t)), 300);
    };

    const onClick = ({ lat, lon }: LatLon) => {
        if (grid && scene) {
            const [x, y] = toCell(grid, lat, lon);
            const [a, b] = inner(N);
            if (x > a && x < b && y > a && y < b) {
                point = [x, y];
                redraw();
                return;
            }
        }
        load(lat, lon);
    };

    function recenter() {
        if (grid) {
            const p = fromCell(grid, point[0], point[1]);
            load(p.lat, p.lon);
        }
    }

    function exportKml() {
        if (!scene || !grid) {
            return;
        }
        const kml = buildKml(scene, grid, sink, `Horské vlny ${timeLabel}`);
        const href = URL.createObjectURL(new Blob([kml], { type: 'application/vnd.google-earth.kml+xml' }));
        const a = document.createElement('a');
        a.href = href;
        a.download = 'horske-vlny.kml';
        a.click();
        setTimeout(() => URL.revokeObjectURL(href), 10000);
    }

    export const onopen = (params?: Partial<Record<'lat' | 'lon', number | string>>) => {
        const lat = Number(params?.lat);
        const lon = Number(params?.lon);
        if (params?.lat !== undefined && params?.lon !== undefined && isFinite(lat) && isFinite(lon)) {
            load(lat, lon);
        }
    };

    onMount(() => {
        singleclick.on(name, onClick);
        store.on('timestamp', onTimestamp);
    });

    onDestroy(() => {
        job++;
        solveJob++;
        clearTimeout(timer);
        clearTimeout(drawTimer);
        singleclick.off(name, onClick);
        store.off('timestamp', onTimestamp);
        clearMap();
    });
</script>

<style lang="less">
    .hint { font-size: 12px; line-height: 1.5; opacity: 0.8; margin: 6px 0 10px; }
    .foot { margin-top: 18px; }
    .row { display: flex; gap: 14px; margin-bottom: 10px; }
    .row label { flex: 1; min-width: 0; font-size: 12px; }
    .row select, .row input { display: block; width: 100%; margin-top: 4px; }
    .row select { padding: 5px; color: #191919; background: #fff; border: 0; border-radius: 4px; }
    .buttons { flex-wrap: wrap; margin-top: 14px; }
    .buttons button { cursor: pointer; }
    h3 { font-size: 15px; margin: 18px 0 6px; }
    .note { padding: 8px 10px; border-radius: 4px; background: rgba(255, 255, 255, 0.14); font-size: 13px; }
    .note--bad { background: #9c1f28; color: #fff; }
    .when { margin: 8px 0 4px; font-size: 13px; }
    .legend {
        display: flex; align-items: center; gap: 7px; font-size: 12px;
        i { flex: 1; height: 10px; border-radius: 3px; }
        b { width: 14px; height: 14px; border-radius: 3px; }
        .hatch { background: repeating-linear-gradient(135deg, #191919 0 2px, #6aabf1 2px 6px); }
    }
    .section { width: 100%; }
    canvas { display: block; border-radius: 4px; cursor: crosshair; }
    .tip { font-size: 12px; min-height: 18px; margin-top: 4px; font-variant-numeric: tabular-nums; }
    ul { margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.55; }
    .warn { font-weight: bold; }
    .bars {
        display: flex; align-items: flex-end; gap: 2px; height: 68px;
        button {
            flex: 1; height: 100%; padding: 0; border: 0; background: none; cursor: pointer;
            display: flex; align-items: flex-end;
        }
        span { display: block; width: 100%; background: #6aabf1; border-radius: 4px 4px 0 0; }
        button:hover span { background: #cce3fd; }
        .now span { background: #fbb315; }
    }
    .axis { display: flex; justify-content: space-between; font-size: 11px; opacity: 0.8; margin-top: 4px; }
    summary { cursor: pointer; font-size: 13px; margin-top: 10px; }
    table { width: 100%; font-size: 12px; font-variant-numeric: tabular-nums; border-collapse: collapse; }
    th, td { text-align: right; padding: 3px 4px; }
</style>
