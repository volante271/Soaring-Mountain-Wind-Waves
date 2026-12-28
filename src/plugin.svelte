<div class="plugin__mobile-header">{title}</div>
<section class="plugin__content">
    <div class="plugin__title plugin__title--chevron-back" on:click={() => bcast.emit('rqstOpen', 'menu')}>{title}</div>

    <div class="hv-tabs" role="tablist">
        {#each TABS as [id, label]}
            <button role="tab" aria-selected={tab === id} on:click={() => setTab(id)}>{label}</button>
        {/each}
    </div>

    {#if tab === 'help'}
        <Help />
    {:else if tab === 'opacity'}
        <div class="hv-row">
            <label>
                Plugin opacity: <b>{opacity} %</b>
                <input type="range" min="10" max="100" step="5" bind:value={opacity} on:input={applyOpacity} />
            </label>
        </div>
        <p class="hv-hint">
            Lower values let more of the basemap show through the plugin's colours. The pink frame and the
            cross-section line stay visible. The setting is remembered on this device.
        </p>
    {:else}
    <p class="hv-hint">
        Click on mountains in the map. A click inside the pink frame moves the cross-section, a click outside it
        calculates a new area.
    </p>

    <div class="hv-row">
        <label>
            Model
            <select bind:value={model} on:change={() => loc && load(loc.lat, loc.lon)}>
                {#each MODELS as [id, label]}<option value={id}>{label}</option>{/each}
            </select>
        </label>
    </div>
    <div class="hv-row">
        <label>
            Layer
            <select bind:value={layer} on:change={redraw}>
                {#each layers as [id, label]}<option value={id}>{label}</option>{/each}
            </select>
        </label>
    </div>
    <div class="hv-row">
        <label>
            Altitude: <b>{alt} m AMSL</b>
            <input type="range" min={altMin} max={CEILING} step="100" bind:value={alt} on:input={redrawSoon} />
        </label>
        {#if mode === 'fly'}
            <label>
                Glider sink rate (0 m ISA): <b>{num(sink)} m/s</b>
                <input type="range" min="0.4" max="3" step="0.1" bind:value={sink} on:input={redrawSoon} />
            </label>
        {/if}
    </div>
    {#if mode === 'fly'}
        <p class="hv-hint">
            At {alt} m this is {num(sinkAt(sink, alt))} m/s. The value you set is the input of the calculation. The sink
            rate grows as air density falls with altitude, and the plugin accounts for that.
        </p>
    {/if}

    <div class="hv-task" role="status">
        {#if task}{taskText}{#if task.cancel}<button on:click={task.cancel}>Cancel</button>{/if}{:else if notice}{notice}{/if}
    </div>
    {#if error}<p class="hv-note hv-note--bad" role="alert">{error}</p>{/if}

    {#if scene && diag}
        <p class="hv-when"><b>{fmt(sceneTs)}</b> · {modelLabel}{scene.n > N ? ' · fine grid 350 m' : ''}</p>
        <div class="hv-legend">
            {#if layer === 'w'}
                <div class="hv-alt">
                    <i style="background:{wLegend}"></i>
                    <div>{#each W_TICKS as t}<span>{t}</span>{/each}</div>
                </div>
                <span>m/s</span>
            {:else if layer === 'shape'}
                <span>trough −{SHAPE_MAX}</span><i style="background:{shapeLegend}"></i><span>+{SHAPE_MAX} m crest</span>
            {:else if layer === 'rotor'}
                <b style="background:{ROTOR_STRONG};border:1px solid #fff"></b> possible rotor
                <b style="background:{ROTOR};border:1px solid #fff"></b> strong slowdown of the wind
            {:else if layer === 'cloud'}
                <b style="background:{CLOUD};opacity:.45"></b> possible
                <b style="background:{CLOUD}"></b> probable
                <b style="background:{CLOUD_BASE}"></b> cloud even without a wave
            {:else}
                <div class="hv-alt">
                    <i style="background:{altLegend}"></i>
                    <div><span>0</span><span>3.25</span><span>6.5</span><span>9.75</span><span>13 km</span></div>
                </div>
            {/if}
        </div>
        {#if extremeLift}
            <p class="hv-extreme">
                <b style="background:{EXTREME_LIFT}"></b>
                <span>Yellow: lift above {W_MAX} m/s ({extremeLift}). This may be an extreme wave or a model error.</span>
            </p>
        {/if}
        {#if extremeSink}
            <p class="hv-extreme">
                <b style="background:{EXTREME_SINK};border:1px solid #fff"></b>
                <span>Black: sink above {W_MAX} m/s ({extremeSink}). This may be an extreme wave or a model error.</span>
            </p>
        {/if}
        <p class="hv-hint">
            {LAYER_HINT[layer]}
            {#if layer === 'w' || layer === 'shape'}Uncoloured places inside the frame are close to zero or below the terrain.{/if}
            {#if hasBreak && (layer === 'w' || layer === 'shape')}Violet outline: the wave is probably breaking there.{/if}
        </p>
        {#if empty}<p class="hv-note" role="status">{empty}</p>{/if}

        <h3>Cross-section along the wind</h3>
        <div class="hv-section" bind:clientWidth={width}>
            <canvas bind:this={canvas} on:mousemove={hover} on:click={hover} on:mouseleave={() => (tip = '')}></canvas>
            <div class="hv-tip">{tip || (phone ? 'Tap the cross-section to see values.' : 'Move the mouse over the cross-section to see values.')}</div>
        </div>
        <label class="hv-check">
            <input type="checkbox" bind:checked={trueRatio} on:change={redraw} /> True aspect ratio
        </label>
        <p class="hv-hint">
            {trueRatio ? 'Vertical and horizontal scales are the same.' : `The vertical scale is stretched about ${Math.round(stretch)}×, real waves are flatter.`}
            Orange rises, grey sinks. Blue is wave cloud, turquoise is cloud present even without a wave, violet is wave
            breaking. A black strip along the ground is a possible rotor, dark grey a strong slowdown of the wind. The lines
            are streamlines.
        </p>

        {#if mode === 'fly'}
            <h3>Climb from the point</h3>
            <p class="hv-text">{climbText}</p>
        {/if}

        <h3>What it means</h3>
        <ul>
            <li>
                Wind at ridge height ({Math.round(diag.ridge)} m): <b>{Math.round(diag.wind.speed * 3.6)} km/h</b>
                from the {side(diag.wind.dir)} ({Math.round(diag.wind.dir)}°){diag.wind.speed < 7 ? '. Rather weak for a pronounced wave.' : '.'}
            </li>
            <li>Strongest lift in the area: <b>{num(diag.maxW)} m/s</b> at {diag.maxAlt} m.</li>
            {#if diag.maxW >= 0.3}
                <li>
                    The dominant wavelength is about {Math.round(scene.lambda)} km{crest ? `, at ${alt} m the crests rise by up to ${crest} m` : ''}.
                    {diag.trapped
                        ? 'Wind and stability change with height in a way that favours trapped waves, so the wave may repeat several times behind the ridge.'
                        : 'The wave spreads mostly upwards and is strongest above the ridge and just behind it.'}
                </li>
            {/if}
            {#each clouds as c}<li>{c}</li>{/each}
            {#if diag.breakAlt === diag.breakAlt}
                <li class="hv-warn">
                    From about {Math.round(diag.breakAlt / 100) * 100} m the wave is probably breaking in places. Expect severe
                    turbulence there and a weaker wave above.
                </li>
            {/if}
            {#if diag.nonlin > 1}
                <li class="hv-warn">
                    Some of the air may flow around the mountains (NH/U = {num(diag.nonlin)}). The calculation is less
                    reliable here.
                </li>
            {/if}
            {#if diag.rotorShare > 0.002}
                <li class="hv-warn">
                    Slowed or even reversed flow is expected near the ground behind the ridges, so turbulent rotors are possible.
                </li>
            {/if}
            {#if scene.prof.topData < CEILING}
                <li>The model provided data up to {Math.round(scene.prof.topData / 100) * 100} m, anything higher is only an estimate.</li>
            {/if}
        </ul>

        {#if trust}
            <h3>{trust.combo ? 'Confidence' : 'Agreement of soundings'}: {trust.level}</h3>
            <ul>{#each trust.lines as l}<li>{l}</li>{/each}</ul>
            <p class="hv-hint">This only says how well the input data agree. It is not verified accuracy.</p>
        {/if}

        <h3>Development over time</h3>
        {#if series.length}
            <div class="hv-bars">
                {#each series as s}
                    <button
                        class:hv-now={s.ts === sceneTs}
                        title="{fmt(s.ts)}: {num(s.w)} m/s"
                        aria-label="{fmt(s.ts)}: {num(s.w)} m/s"
                        on:click={() => pickTime(s.i)}
                    >
                        <span style="height:{Math.max(2, (s.w / seriesMax) * 64)}px"></span>
                    </button>
                {/each}
            </div>
            <div class="hv-axis"><span>{fmt(series[0].ts)}</span><span>{fmt(series[series.length - 1].ts)}</span></div>
            <p class="hv-hint">
                Strong lift between 2 and 6 km above the surroundings, {hourly ? 'hourly' : 'every 3 hours'}. The highest bar is
                {num(seriesTop)} m/s. Click a bar to switch the time.
            </p>
        {:else}
            <p class="hv-hint">Not calculated yet.</p>
        {/if}

        <h3>Comparison with ICON-D2</h3>
        {#if d2}
            <canvas bind:this={canvas2}></canvas>
            <p class="hv-text">{d2.text}</p>
            <p class="hv-hint">Same section, colours and time. Data: DWD via Open-Meteo.com, CC BY 4.0. ICON-D2 does not capture waves shorter than about 10 km.</p>
        {:else}
            <p class="hv-hint">Vertical air motion along the section from an independent model. The position of the section is sent to Open-Meteo.</p>
            {#if d2Error}<p class="hv-note">{d2Error}</p>{/if}
            <button class="button" on:click={compareD2} disabled={!!task}>Compare with ICON-D2</button>
        {/if}

        <details>
            <summary>Table of values at the point</summary>
            <table>
                <thead><tr><th>Altitude</th><th>Wind</th><th>From</th><th>w</th><th>N</th><th>T−Td</th></tr></thead>
                <tbody>
                    {#each table as r}
                        <tr>
                            <td>{r.z} m</td><td>{Math.round(r.speed * 3.6)} km/h</td><td>{Math.round(r.dir)}°</td>
                            <td>{num(r.w)} m/s</td><td>{r.n.toFixed(4)} s⁻¹</td><td>{num(r.spread)} K</td>
                        </tr>
                    {/each}
                </tbody>
            </table>
        </details>

        {#if askFine}
            <div class="hv-note">
                {#if phone}
                    The fine calculation needs a lot of memory. On an older phone the page may reload by itself.
                {/if}
                It may take up to {fineSeconds} s. It refines the terrain, not the weather input.
                <div class="hv-row hv-buttons">
                    <button class="button" on:click={runFine}>Start</button>
                    <button class="button" on:click={() => (askFine = false)}>Cancel</button>
                </div>
            </div>
        {:else}
            <div class="hv-row hv-buttons">
                <button class="button" on:click={recenter}>Calculate area around the point</button>
                {#if scene.n === N}<button class="button" on:click={() => (askFine = true)} disabled={!!task}>Fine calculation</button>{/if}
                <button class="button" on:click={exportKml}>Download KML for Google Earth</button>
            </div>
        {/if}
    {/if}

    <p class="hv-disclaimer">
        This tool must not be used as a basis for assessing the safety of any flight. Both the data and the calculation
        method may contain fundamental errors.
    </p>
    <p class="hv-hint">
        Tip: For the best readability, use one of the static outdoor maps or the aerial map as the basemap.
    </p>
    {/if}
</section>

<script lang="ts">
    import bcast from '@windy/broadcast';
    import { getPointForecastData } from '@windy/fetch';
    import { map } from '@windy/map';
    import { singleclick } from '@windy/singleclick';
    import store from '@windy/store';

    import { onDestroy, onMount } from 'svelte';

    import config from './pluginConfig';
    import Help from './Help.svelte';
    import {
        bilinear, breakAt, breakMap, buildScene, CEILING, ceilingMap, climbFrom, climbMap, cloudLayers, cloudMap,
        correlation, crossSection, diagnose, inner, localProfile, outLevels, shapeMap, soundingWeights, strength, wMap,
        type ClimbPath, type Diagnostics, type Scene, type Section,
    } from './analysis';
    import { buildKml } from './kml';
    import { d2At, fetchIconD2 } from './openmeteo';
    import { buildProfile, DZ, parseSounding, sample, sinkAt, windAt, type Profile } from './profile';
    import {
        altLegend, CLOUD, CLOUD_BASE, drawMap, drawSection, EXTREME_LIFT, EXTREME_SINK, FRAME, ROTOR, ROTOR_STRONG, shapeLegend, W_MAX, W_STOPS, wLegend,
        type MapLayer, type SectionView,
    } from './render';
    import { solveWaves, type SolveStats, type WaveField } from './solver';
    import { fromCell, halve, loadTerrain, makeGrid, referenceHeight, taper, toCell, type Grid } from './terrain';

    import type { LatLon } from '@windy/interfaces';

    const { name, title } = config;
    const N = 256;
    const DX = 700;
    /** sondáže se berou proti větru, aby popisovaly přitékající vzduch */
    const UPWIND = 25000;
    const SPREAD = 42000;
    const W_TICKS = [...W_STOPS.slice(1).reverse().map(v => `−${v}`), ...W_STOPS.map(String)];
    const SHAPE_MAX = 500;
    const CHECK_LEVELS = [10, 15, 20, 25, 30];

    const TABS = [['waves', 'Waves'], ['fly', 'Flying'], ['opacity', 'Plugin opacity'], ['help', 'Help']] as const;
    const MODELS = [
        ['combo', 'Combination: ECMWF + ALADIN + ICON-D2 (slower)'],
        ['ecmwf', 'ECMWF (world)'],
        ['czeAladin', 'ALADIN (Czechia)'],
        ['iconD2', 'ICON-D2 (central Europe)'],
        ['iconEu', 'ICON-EU (Europe)'],
        ['arome', 'AROME (France, Alps)'],
        ['icon', 'ICON (world)'],
        ['gfs', 'GFS (world)'],
    ] as const;
    const WAVE_LAYERS = [
        ['shape', 'Wave shape'], ['w', 'Lift and sink'], ['cloud', 'Wave clouds'], ['break', 'Wave breaking'], ['rotor', 'Rotor'],
    ] as const;
    const FLY_LAYERS = [
        ['w', 'Lift and sink'], ['climb', 'How high the lift takes you from here'], ['ceiling', 'Wave ceiling'],
        ['break', 'Wave breaking'], ['rotor', 'Rotor risk'],
    ] as const;
    type Tab = (typeof TABS)[number][0];
    type LayerId = (typeof WAVE_LAYERS)[number][0] | (typeof FLY_LAYERS)[number][0];
    const LAYER_HINT: Record<LayerId, string> = {
        shape: 'How much the air at the chosen altitude is raised or lowered against the area average.',
        w: 'Vertical air speed at the chosen altitude.',
        cloud: 'Where the wave lifts air to saturation, at any altitude.',
        break: 'The colour is the lowest altitude where the wave is probably breaking.',
        rotor: 'Slowed or reversed flow near the ground behind the ridges.',
        climb: 'The colour is the altitude the wave reaches from the chosen altitude. White outline: possible cloud on the way.',
        ceiling: 'The colour is the highest altitude with sufficient lift. White outline: possible cloud.',
    };

    type Model = (typeof MODELS)[number][0];
    type RealModel = Exclude<Model, 'combo'>;
    type Data = Record<string, (number | null)[]> & { ts: number[] };
    class Cancelled extends Error {}

    let tab: Tab = 'waves';
    /** poslední zvolený režim, platí i při otevřené nápovědě nebo nastavení */
    let mode: 'waves' | 'fly' = 'waves';
    let model: Model = 'combo';
    let layer: LayerId = 'shape';
    let lastLayer: Record<'waves' | 'fly', LayerId> = { waves: 'shape', fly: 'w' };
    let alt = 3000;
    let sink = 0.8;
    let altMin = 500;
    let error = '';
    let notice = '';
    let loc: LatLon | null = null;
    let pointLL: LatLon | null = null;
    let point: [number, number] = [N / 2, N / 2];
    /** základní síť; jemná se počítá jen na vyžádání */
    let baseGrid: Grid | null = null;
    let elev: Float32Array | null = null;
    let elevKey = '';
    let ref = 0;
    let soundings: { data: Data; off: [number, number] }[] = [];
    let checks: { label: string; data: Data | null }[] = [];
    let ti = 0;
    let hourly = false;
    let scene: Scene | null = null;
    let sceneGrid: Grid | null = null;
    let sceneTs = 0;
    let diag: Diagnostics | null = null;
    let section: Section | null = null;
    let sectionDir = 270;
    let view: SectionView | null = null;
    let canvas: HTMLCanvasElement;
    let canvas2: HTMLCanvasElement;
    let width = 0;
    let trueRatio = false;
    let stretch = 1;
    let tip = '';
    let empty = '';
    let hasBreak = false;
    let crest = 0;
    let clouds: string[] = [];
    let climbPath: ClimbPath | null = null;
    let climbText = '';
    let trust: { combo: boolean; level: string; lines: string[] } | null = null;
    let modelLabel = '';
    let series: { i: number; ts: number; w: number }[] = [];
    let table: { z: number; speed: number; dir: number; w: number; n: number; spread: number }[] = [];
    /** kde se vyskytuje rychlost mimo stupnici, prázdné = nikde */
    let extremeLift = '';
    let extremeSink = '';
    let d2: { section: Section; text: string } | null = null;
    let d2Error = '';
    let askFine = false;
    const phone = window.innerWidth < 800 || (window.innerWidth < 1100 && !!window.matchMedia?.('(pointer: coarse)').matches);

    let job = 0;
    let solveJob = 0;
    let seriesJob = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let drawTimer: ReturnType<typeof setTimeout> | undefined;
    let overlay: L.ImageOverlay | null = null;
    let line: L.Polyline | null = null;
    let frame: L.Polyline | null = null;

    const num = (x: number) => x.toFixed(1).replace('-', '−');
    const fmt = (ts: number) =>
        new Date(ts).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const side = (d: number) =>
        ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(d / 45) % 8];
    const round100 = (z: number) => Math.round(z / 100) * 100;

    // ---------- paměť voleb a rychlosti zařízení ----------
    const recall = (k: string) => {
        try {
            return localStorage.getItem(`horske-vlny-${k}`);
        } catch {
            return null;
        }
    };
    const remember = (k: string, v: string) => {
        try {
            localStorage.setItem(`horske-vlny-${k}`, v);
        } catch {
            // bez úložiště se jen nic nezapamatuje
        }
    };
    /** doba jednoho běžného výpočtu na tomto zařízení [ms] */
    let unit = Number(recall('unit')) || (phone ? 4000 : 1300);

    /** krytí barev pluginu na mapě [%] */
    let opacity = Math.min(100, Math.max(10, Number(recall('opacity')) || 85));

    // ---------- odpočet ----------
    interface Task {
        label: string;
        t0: number;
        /** odhad celkové doby [ms], 0 = nelze odhadnout */
        est: number;
        done: number;
        /** naposledy ukázaný zbytek [s]; odpočet se nevrací nahoru */
        shown: number;
        cancel?: () => void;
    }
    let task: Task | null = null;
    let now = 0;
    const clock = setInterval(() => task && (now = performance.now()), 250);
    $: taskText = describe(task, now);

    function describe(t: Task | null, at: number): string {
        if (!t) {
            return '';
        }
        if (t.est < 3000) {
            return `${t.label}…`;
        }
        const run = Math.max(0, at - t.t0);
        if (run < 1500) {
            return `${t.label}, may take up to ${Math.ceil(t.est / 1000)} s`;
        }
        // jakmile je hotová znatelná část, odhad se řídí skutečným postupem
        const real = t.done > 0.12 ? (run / t.done) * 1.1 : t.est;
        const left = Math.min(t.shown, Math.ceil((real - run) / 1000));
        t.shown = left;
        return left > 0 ? `${t.label}… ${left} s left` : `${t.label}… just a moment`;
    }
    function begin(label: string, est = 0, cancel?: () => void): Task {
        const t = { label, t0: performance.now(), est: est * 1.4, done: 0, shown: Infinity, cancel };
        now = t.t0;
        task = t;
        return t;
    }
    const finish = (t: Task) => {
        if (task === t) {
            task = null;
        }
    };

    /** Pravidelně pouští prohlížeč ke slovu, aby šla ovládat mapa a běžel odpočet. */
    function pacer(t: Task, alive: () => boolean, from: number, to: number) {
        let last = performance.now();
        return async (p: number) => {
            const at = performance.now();
            if (at - last < 25) {
                return;
            }
            t.done = from + (to - from) * p;
            await new Promise(r => setTimeout(r, 0));
            last = performance.now();
            if (!alive()) {
                throw new Cancelled();
            }
        };
    }

    // ---------- odvozené hodnoty ----------
    $: layers = mode === 'fly' ? FLY_LAYERS : WAVE_LAYERS;
    $: seriesTop = Math.max(0, ...series.map(s => s.w));
    $: seriesMax = Math.max(1, seriesTop);
    /** základ + pět sondáží na čtyřnásobné síti, s rezervou */
    $: fineSeconds = Math.ceil((unit * 4.6 * (soundings.length + 0.6) * 1.4) / 1000);
    $: if (canvas && section && width) {
        paintSection();
    }
    $: if (canvas2 && d2 && width) {
        paintD2();
    }

    function setTab(t: Tab) {
        tab = t;
        if (t !== 'waves' && t !== 'fly') {
            return;
        }
        remember('tab', t);
        if (t !== mode) {
            lastLayer[mode] = layer;
            mode = t;
            layer = lastLayer[t];
        }
        redraw();
    }

    function applyOpacity() {
        remember('opacity', String(opacity));
        overlay?.setOpacity(opacity / 100);
    }

    const nearest = (ts: number[], t: number) =>
        ts.reduce((best, x, i) => (Math.abs(x - t) < Math.abs(ts[best] - t) ? i : best), 0);

    async function fetchSounding(m: RealModel, p: LatLon): Promise<Data> {
        for (const step of [1, 3] as const) {
            try {
                const res = await getPointForecastData(m, { lat: p.lat, lon: p.lon, step }, { header: true, sounding: true });
                const s = res.data?.sounding as unknown as Data | undefined;
                if (s?.ts?.length && parseSounding(s, 0).length >= 4) {
                    return s;
                }
            } catch {
                // hodinový krok nemusí být dostupný, zkusíme tříhodinový
            }
        }
        throw new Error('This model provides no altitude data here. Try ECMWF or another place.');
    }

    const profileAt = (d: Data, ts: number): Profile | null => {
        const i = nearest(d.ts, ts);
        if (Math.abs(d.ts[i] - ts) > 1.6 * 3.6e6) {
            return null;
        }
        try {
            return buildProfile(parseSounding(d, i), ref);
        } catch {
            return null;
        }
    };

    async function load(lat: number, lon: number) {
        const id = ++job;
        solveJob++;
        seriesJob++;
        error = '';
        notice = '';
        askFine = false;
        loc = { lat, lon };
        const t = begin('Downloading data');
        try {
            const g = makeGrid(lat, lon, N, DX);
            const key = `${lat.toFixed(4)}/${lon.toFixed(4)}`;
            const main: RealModel = model === 'combo' ? 'ecmwf' : model;
            const [e, center] = await Promise.all([
                key === elevKey && elev ? Promise.resolve(elev) : loadTerrain(g),
                fetchSounding(main, { lat, lon }),
            ]);
            if (id !== job) {
                return;
            }
            const r = referenceHeight(e);
            const i = nearest(center.ts, store.get('timestamp'));
            const a = (windAt(buildProfile(parseSounding(center, i), r), r + 1500).dir * Math.PI) / 180;
            const at = ([x, y]: [number, number]) =>
                fromCell(g, N / 2 + (x + Math.sin(a) * UPWIND) / DX, N / 2 + (y - Math.cos(a) * UPWIND) / DX);
            const offs: [number, number][] = [[0, 0], [SPREAD, 0], [-SPREAD, 0], [0, SPREAD], [0, -SPREAD]];
            const others: [RealModel, string][] = model === 'combo' ? [['czeAladin', 'ALADIN'], ['iconD2', 'ICON-D2']] : [];
            const [five, extra] = await Promise.all([
                Promise.all(offs.map(o => fetchSounding(main, at(o)).catch(() => null))),
                Promise.all(others.map(([m]) => fetchSounding(m, at([0, 0])).catch(() => null))),
            ]);
            if (id !== job) {
                return;
            }
            const moved = key !== elevKey;
            baseGrid = g;
            elev = e;
            elevKey = key;
            ref = r;
            soundings = five.flatMap((d, k) => (d && d.ts[0] === center.ts[0] && d.ts.length === center.ts.length ? [{ data: d, off: offs[k] }] : []));
            if (!soundings.length) {
                soundings = [{ data: center, off: [0, 0] }];
            }
            checks = others.map(([, label], k) => ({ label, data: extra[k] }));
            const ts = soundings[0].data.ts;
            hourly = ts.length > 1 && ts[1] - ts[0] < 5.4e6;
            ti = nearest(ts, store.get('timestamp'));
            modelLabel = MODELS.find(m => m[0] === model)?.[1].replace(' (slower)', '') ?? model;
            altMin = Math.ceil(r / 100) * 100;
            if (moved) {
                pointLL = { lat, lon };
                scene = null;
            }
            finish(t);
            await compute(moved);
            if (id === job) {
                await computeSeries();
            }
        } catch (err) {
            finish(t);
            if (id === job && !(err instanceof Cancelled)) {
                clearMap();
                scene = null;
                series = [];
                trust = null;
                error = err instanceof Error ? err.message : 'The data could not be loaded. Please try again.';
            }
        }
    }

    function show(s: Scene, g: Grid, ts: number, first: boolean) {
        scene = s;
        sceneGrid = g;
        sceneTs = ts;
        diag = diagnose(s);
        point = pointLL ? toCell(g, pointLL.lat, pointLL.lon) : [g.n / 2, g.n / 2];
        if (first) {
            alt = Math.min(CEILING, round100(diag.ridge + 1000));
        }
        d2 = null;
        d2Error = '';
        redraw();
    }

    /** Vlny ze všech sondáží; stats říkají, jak se sondáže shodují. */
    async function solveAll(h: Float32Array, n: number, dx: number, profs: Profile[], offs: [number, number][], levels: number[],
        t: Task, alive: () => boolean, from: number, to: number) {
        const weights = profs.length > 1 ? soundingWeights(n, dx, offs) : [new Float32Array(0)];
        const stats: SolveStats[] = [];
        let field: (WaveField & SolveStats) | undefined;
        const step = ((to - from) * 0.9) / profs.length;
        for (let p = 0; p < profs.length; p++) {
            field = await solveWaves(h, n, dx, profs[p], levels, {
                weight: profs.length > 1 ? weights[p] : undefined,
                into: field,
                tick: pacer(t, alive, from + p * step, from + (p + 1) * step),
            });
            stats.push({ rms: field.rms, lambda: field.lambda });
        }
        return { field: field as WaveField, weights, stats, tick: pacer(t, alive, from + (to - from) * 0.9, to) };
    }

    async function compute(first = false) {
        const id = ++solveJob;
        const alive = () => id === solveJob;
        if (!elev || !baseGrid || !soundings.length) {
            return;
        }
        const ts = soundings[0].data.ts[ti];
        const used = soundings.map(s => ({ prof: profileAt(s.data, ts), off: s.off })).filter(s => s.prof) as { prof: Profile; off: [number, number] }[];
        const e = elev;
        const g = baseGrid;
        const extra = used.length > 1 ? used.length + 0.4 : 0;
        const total = 1.4 + extra + checks.length * 0.3;
        const t = begin('Calculating waves', unit * total, () => {
            solveJob++;
            task = null;
            notice = scene ? 'Calculation cancelled, the last finished result stays on the map.' : 'Calculation cancelled.';
        });
        notice = '';
        try {
            if (!used.length) {
                throw new Error('The model provided no altitude data for this time. Choose another time or model.');
            }
            const h = taper(e, N, ref);
            const levels = outLevels(ref, DZ);
            const t1 = performance.now();
            const a = await solveAll(h, N, DX, [used[0].prof], [[0, 0]], levels, t, alive, 0, 1.2 / total);
            const took = performance.now() - t1;
            unit = took;
            remember('unit', String(Math.round(took)));
            show(await buildScene(e, [used[0].prof], a.weights, a.field, a.stats[0].lambda, a.tick), g, ts, first);
            let stats = a.stats;
            if (used.length > 1) {
                const profs = used.map(u => u.prof);
                const b = await solveAll(h, N, DX, profs, used.map(u => u.off), levels, t, alive, 1.4 / total, (1.4 + extra) / total);
                stats = b.stats;
                const s = await buildScene(e, profs, b.weights, b.field, b.stats[0].lambda, b.tick);
                if (!alive()) {
                    return;
                }
                show(s, g, ts, false);
            }
            await assess(h, used[0].prof, stats, ts, pacer(t, alive, (1.4 + extra) / total, 1));
            error = '';
        } catch (err) {
            if (!(err instanceof Cancelled) && alive()) {
                scene = null;
                trust = null;
                clearMap();
                error = err instanceof RangeError ? 'The browser ran out of memory. Close other tabs and try again.'
                    : err instanceof Error ? err.message : 'The calculation failed.';
            }
        }
        finish(t);
    }

    /** Shoda sondáží a modelů. Kontrolní modely se počítají na hrubší síti, porovnává se stejné se stejným. */
    async function assess(h: Float32Array, base: Profile, stats: SolveStats[], ts: number, tick: (p: number) => Promise<void>) {
        const lines: string[] = [];
        const r = stats.map(s => s.rms);
        const spread = Math.max(...r) / Math.max(0.05, Math.min(...r));
        const calm = Math.max(...r) < 0.1;
        if (stats.length > 1) {
            lines.push(calm ? `All ${stats.length} soundings show only a negligible wave.`
                : spread < 1.6 ? `Wave strength is similar across the ${stats.length} soundings in the area.`
                    : `Wave strength differs by up to ${num(spread)}× between the ${stats.length} soundings in the area.`);
        } else {
            lines.push('Only one sounding is available, so agreement cannot be assessed.');
        }
        let agree = 0;
        let count = 0;
        if (checks.length) {
            const m = N / 2;
            const hh = halve(h, N);
            const run = (p: Profile) => solveWaves(hh, m, DX * 2, p, CHECK_LEVELS, { withRotor: false, withEta: false, tick });
            const pick = (w: Float32Array[]) => {
                const [a, b] = inner(m, 0.2);
                const v: number[] = [];
                for (const f of w.slice(0, 3)) {
                    for (let j = a; j < b; j += 2) {
                        for (let i = a; i < b; i++) {
                            v.push(f[j * m + i]);
                        }
                    }
                }
                return v;
            };
            const main = await run(base);
            const s0 = strength(main.w, m);
            const v0 = pick(main.w);
            for (const c of checks) {
                const p = c.data && profileAt(c.data, ts);
                if (!p) {
                    lines.push(`${c.label}: no data for this place or time.`);
                    continue;
                }
                count++;
                const f = await run(p);
                const s1 = strength(f.w, m);
                const same = correlation(v0, pick(f.w));
                const weak = s0 < 0.4 && s1 < 0.4;
                const strong = s1 / Math.max(0.05, s0);
                const ok = weak || (strong > 0.5 && strong < 2 && same > 0.3);
                agree += ok ? 1 : 0;
                lines.push(weak ? `${c.label}: almost no wave either.`
                    : `${c.label}: ${num(s1)} m/s, ECMWF ${num(s0)} m/s, waves ${same > 0.6 ? 'in the same places' : same > 0.3 ? 'in roughly the same places' : 'in different places'}.`);
            }
        }
        const even = stats.length > 1 && (calm || spread < 1.8);
        const combo = checks.length > 0;
        trust = {
            combo,
            level: combo
                ? count === 0 ? 'cannot be assessed, ECMWF only' : agree === count && even ? 'higher' : agree === 0 || spread > 3 ? 'low' : 'medium'
                : stats.length < 2 ? 'cannot be assessed' : even ? 'good' : spread > 3 ? 'poor' : 'medium',
            lines,
        };
    }

    async function runFine() {
        askFine = false;
        if (!baseGrid || !soundings.length) {
            return;
        }
        const id = ++solveJob;
        seriesJob++;
        const alive = () => id === solveJob;
        const ts = soundings[0].data.ts[ti];
        const used = soundings.map(s => ({ prof: profileAt(s.data, ts), off: s.off })).filter(s => s.prof) as { prof: Profile; off: [number, number] }[];
        const n = N * 2;
        const dx = DX / 2;
        notice = '';
        const t = begin('Fine calculation', unit * 4.6 * (used.length + 0.6), () => {
            solveJob++;
            task = null;
            notice = 'Fine calculation cancelled, the standard result stays.';
        });
        try {
            const g = makeGrid(baseGrid.lat, baseGrid.lon, n, dx);
            const e = await loadTerrain(g);
            if (!alive()) {
                return;
            }
            // na telefonu ukládáme každou druhou hladinu, paměti stačí polovina
            const levels = outLevels(ref, DZ, phone ? 2 : 1);
            const r = await solveAll(taper(e, n, ref), n, dx, used.map(u => u.prof), used.map(u => u.off), levels, t, alive, 0, 1);
            const s = await buildScene(e, used.map(u => u.prof), r.weights, r.field, r.stats[0].lambda, r.tick);
            if (alive()) {
                show(s, g, ts, false);
            }
        } catch (err) {
            if (!(err instanceof Cancelled) && alive()) {
                notice = err instanceof RangeError ? 'Not enough memory for the fine calculation, the standard result stays.' : 'The fine calculation failed, the standard result stays.';
            }
        }
        finish(t);
        if (alive() && !series.length) {
            computeSeries();
        }
    }

    async function computeSeries() {
        const id = ++seriesJob;
        series = [];
        if (!elev || !soundings.length) {
            return;
        }
        const alive = () => id === seriesJob;
        const d = soundings[0].data;
        const m = N / 2;
        const h = halve(taper(elev, N, ref), N);
        const from = nearest(d.ts, Date.now());
        const idx = d.ts.map((_, i) => i).filter(i => i >= from && d.ts[i] <= d.ts[from] + 72 * 3.6e6);
        while (task) {
            await new Promise(r => setTimeout(r, 200));
            if (!alive()) {
                return;
            }
        }
        const t = begin('Calculating development over time', unit * 0.2 * idx.length, () => {
            seriesJob++;
            task = null;
            notice = 'Calculation of the development over time cancelled.';
        });
        const out: typeof series = [];
        try {
            for (let c = 0; c < idx.length; c++) {
                const p = profileAt(d, d.ts[idx[c]]);
                const tick = pacer(t, alive, c / idx.length, (c + 1) / idx.length);
                if (!p) {
                    continue;
                }
                const f = await solveWaves(h, m, DX * 2, p, CHECK_LEVELS, { withRotor: false, withEta: false, tick });
                if (!alive()) {
                    return;
                }
                out.push({ i: idx[c], ts: d.ts[idx[c]], w: strength(f.w, m) });
                if (c % 6 === 5) {
                    series = out.slice();
                }
            }
            series = out;
        } catch (err) {
            if (!(err instanceof Cancelled)) {
                notice = 'The development over time could not be calculated.';
            }
        }
        finish(t);
    }

    async function compareD2() {
        if (!scene || !sceneGrid) {
            return;
        }
        const s = scene;
        const g = sceneGrid;
        const ts = sceneTs;
        const sec = crossSection(s, point[0], point[1], sectionDir);
        d2Error = '';
        const t = begin('Downloading ICON-D2 data');
        try {
            const every = 4;
            const ids = sec.cells.map((_, i) => i).filter(i => i % every === 0);
            const cols = await fetchIconD2(ids.map(i => fromCell(g, sec.cells[i][0], sec.cells[i][1])), ts);
            if (scene !== s) {
                finish(t);
                return;
            }
            const w = sec.dist.map((_, i) => {
                const c = Math.min(ids.length - 1, Math.floor(i / every));
                const n1 = Math.min(ids.length - 1, c + 1);
                const f = (i % every) / every;
                return sec.z.map(z => d2At(cols[c], z) * (1 - f) + d2At(cols[n1], z) * f);
            });
            // náš výpočet zprůměrujeme přes 4 km, aby šlo o srovnatelně hrubý obraz
            const a: number[] = [];
            const b: number[] = [];
            ids.forEach(i => sec.z.forEach((z, k) => {
                if (z < sec.elev[i] + 500 || z > 9000 || w[i][k] !== w[i][k]) {
                    return;
                }
                let m = 0;
                let c = 0;
                for (let q = Math.max(0, i - 4); q <= Math.min(sec.dist.length - 1, i + 4); q++) {
                    m += sec.w[q][k];
                    c++;
                }
                a.push(m / c);
                b.push(w[i][k]);
            }));
            const top = (v: number[]) => v.slice().sort((p, q) => p - q)[Math.floor(v.length * 0.98)] ?? 0;
            const same = correlation(a, b);
            const [ours, theirs] = [top(a), top(b)];
            const text = theirs < 0.25 && ours < 0.25
                ? 'Neither calculation shows a pronounced wave in this section.'
                : theirs < 0.25
                    ? `ICON-D2 shows no pronounced wave here, this plugin does (up to ${num(ours)} m/s after smoothing). ICON-D2 may miss a short wave, so this alone is not a disagreement.`
                    : `Strong lift: ICON-D2 ${num(theirs)} m/s, this plugin ${num(ours)} m/s (smoothed to a comparable grid). The waves are ${same > 0.5 ? 'mostly in the same places.' : same > 0.2 ? 'only partly in the same places.' : 'in different places, so trust the result less.'}`;
            d2 = { section: { ...sec, w }, text };
        } catch (err) {
            d2Error = err instanceof Error ? err.message : 'The comparison failed.';
        }
        finish(t);
    }

    function clearMap() {
        overlay?.remove();
        line?.remove();
        frame?.remove();
        overlay = null;
        line = null;
        frame = null;
    }

    function redrawSoon() {
        clearTimeout(drawTimer);
        drawTimer = setTimeout(redraw, 60);
    }

    function redraw() {
        if (!scene || !sceneGrid || !diag) {
            return;
        }
        const s = scene;
        const g = sceneGrid;
        const waves = mode === 'waves';
        const shape = waves ? shapeMap(s, alt) : null;
        const [a, b] = inner(s.n);
        crest = 0;
        if (shape) {
            const v: number[] = [];
            for (let j = a; j < b; j += 2) {
                for (let i = a; i < b; i += 2) {
                    const x = shape[j * s.n + i];
                    if (x === x) {
                        v.push(x);
                    }
                }
            }
            v.sort((x, y) => x - y);
            const c = v[Math.floor(v.length * 0.995)] ?? 0;
            crest = c >= 25 ? Math.round(c / 10) * 10 : 0;
        }
        const brk = breakAt(s, alt);
        hasBreak = brk.some(v => v > 0);
        let L_: MapLayer;
        if (layer === 'shape' && shape) {
            L_ = { kind: 'field', data: shape, max: SHAPE_MAX, shape: true, brk };
        } else if (layer === 'rotor') {
            L_ = { kind: 'rotor', data: s.rotor };
        } else if (layer === 'cloud') {
            L_ = { kind: 'cloud', data: cloudMap(s) };
        } else if (layer === 'climb') {
            L_ = { kind: 'climb', data: climbMap(s, alt, sink) };
        } else if (layer === 'ceiling') {
            L_ = { kind: 'climb', data: ceilingMap(s, alt, sink) };
        } else if (layer === 'break') {
            L_ = { kind: 'climb', data: breakMap(s) };
        } else {
            L_ = { kind: 'field', data: wMap(s, alt), max: W_MAX, shape: false, brk };
        }

        const calm = diag.wind.speed < 7 ? ' The wind is weak for a wave, try the highest bar in the development over time.' : '';
        empty = '';
        if (layer === 'break') {
            if (diag.breakAlt !== diag.breakAlt) {
                empty = 'The calculation shows no wave breaking here at this time.';
            }
        } else if (L_.kind === 'climb' && L_.data.top.every(v => v !== v)) {
            empty = `From ${alt} m up, the wave does not exceed the glider sink rate anywhere, so the map is empty.${calm}`;
        } else if (L_.kind === 'field' && diag.maxW < 0.3) {
            empty = `There is almost no wave here at this time.${calm}`;
        } else if (L_.kind === 'rotor' && L_.data.every(v => v <= 0.5)) {
            empty = 'The calculation shows no rotor here at this time.';
        } else if (L_.kind === 'cloud' && !L_.data.some(v => v === 1 || v === 2)) {
            empty = 'No wave clouds are expected here at this time. The air is too dry or the wave too weak.';
        }

        const url = drawMap(L_, s.n).toDataURL();
        const nw = fromCell(g, a, a);
        const se = fromCell(g, b, b);
        const bounds: L.LatLngBoundsExpression = [[se.lat, nw.lon], [nw.lat, se.lon]];
        if (overlay) {
            overlay.setBounds(bounds);
            overlay.setUrl(url);
        } else {
            overlay = new L.ImageOverlay(url, bounds, { opacity: opacity / 100 }).addTo(map);
        }

        frame?.remove();
        frame = new L.Polyline(
            [[nw.lat, nw.lon], [nw.lat, se.lon], [se.lat, se.lon], [se.lat, nw.lon], [nw.lat, nw.lon]],
            { color: FRAME, weight: 2 },
        ).addTo(map);

        const q = Math.round(point[1]) * s.n + Math.round(point[0]);
        const prof = localProfile(s, q);
        sectionDir = windAt(prof, diag.ridge).dir;
        const zMin = Math.max(0, s.ref - 200);
        const half = trueRatio ? ((CEILING - zMin) / 1000) * ((Math.max(200, width) - 44) / 264) * 0.5 : 45;
        section = crossSection(s, point[0], point[1], sectionDir, Math.min(45, half));
        const sec = section;
        const where = (over: (v: number) => boolean) => {
            let onMap = false;
            if (L_.kind === 'field' && !L_.shape) {
                const f = L_.data;
                for (let j = a; j < b && !onMap; j++) {
                    for (let i = a; i < b && !onMap; i++) {
                        onMap = over(f[j * s.n + i]);
                    }
                }
            }
            const inSection = sec.w.some((c, i) => c.some((v, k) => over(v) && sec.z[k] > sec.elev[i] && sec.z[k] <= CEILING));
            return [onMap && 'on the map', inSection && 'in the cross-section'].filter(Boolean).join(' and ');
        };
        extremeLift = where(v => v > W_MAX);
        extremeSink = where(v => v < -W_MAX);
        const cells = section.cells;
        const ends = [cells[0], cells[cells.length - 1]].map(([x, y]) => {
            const p = fromCell(g, x, y);
            return [p.lat, p.lon] as [number, number];
        });
        line?.remove();
        line = new L.Polyline(ends, { color: '#191919', weight: 2, dashArray: '6 5' }).addTo(map);

        clouds = cloudLayers(s, q)
            .filter(c => c[2] !== 3 && c[0] < CEILING)
            .map(c => `${c[2] === 2 ? 'Probable' : 'Possible'} wave cloud at the point, about ${round100(c[0])} to ${round100(c[1])} m.`);
        climbPath = waves ? null : climbFrom(s, point[0], point[1], alt, sink);
        climbText = describeClimb(s);

        table = [];
        for (let z = Math.ceil((s.ref + 1) / 500) * 500; z <= CEILING; z += 500) {
            const k = Math.min(s.nl - 1.001, (z - s.ref) / s.lz);
            const k0 = Math.floor(k);
            const w0 = bilinear(s.w[k0], s.n, point[0], point[1]);
            table.push({
                z,
                ...windAt(prof, z),
                w: w0 + (bilinear(s.w[k0 + 1], s.n, point[0], point[1]) - w0) * (k - k0),
                n: Math.sqrt(sample(prof, prof.n2, z)),
                spread: sample(prof, prof.spread, z),
            });
        }
    }

    function describeClimb(s: Scene): string {
        if (!climbPath) {
            return `The wave gives no climb from ${alt} m here: the air does not rise faster than the glider sinks (${num(sinkAt(sink, alt))} m/s). Try an orange place in the Lift and sink layer.`;
        }
        const { top, end, path } = climbPath;
        const e = path[path.length - 1];
        const dx = (e[0] - path[0][0]) * s.dx;
        const dy = (e[1] - path[0][1]) * s.dx;
        const km = Math.hypot(dx, dy) / 1000;
        const dir = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][
            Math.round(((Math.atan2(dx, -dy) * 180) / Math.PI + 360) / 45) % 8
        ];
        const cl = path.filter(p => p[3]);
        return [
            `The wave carries from ${alt} m to ${round100(top)} m.`,
            km > 1 ? `The path follows the tilt of the wave, its top lies about ${Math.round(km)} km to the ${dir}.` : '',
            end === 'ceiling' ? 'It ends at the 13 km ceiling of the calculation, the wave may reach higher.'
                : `It ends where the rising air only matches the glider sink rate (${num(sinkAt(sink, top))} m/s).`,
            cl.length ? `Cloud is possible on the way, from about ${round100(cl[0][2])} m.` : '',
            top > s.prof.topData ? 'The top lies above the model data and is only an estimate.' : '',
        ].filter(Boolean).join(' ');
    }

    const sectionOpts = () => ({
        width, height: 300, zMin: Math.max(0, (scene as Scene).ref - 200), zMax: CEILING, alt,
        topData: (scene as Scene).prof.topData,
    });

    function paintSection() {
        if (!section || !scene) {
            return;
        }
        const { dir, origin, dx } = section;
        const path = climbPath?.path.map(
            p => [(((p[0] - origin[0]) * dir[0] + (p[1] - origin[1]) * dir[1]) * dx) / 1000, p[2], p[3]] as [number, number, number],
        );
        view = drawSection(canvas, section, { ...sectionOpts(), path });
        stretch = view.stretch;
    }

    function paintD2() {
        if (d2 && scene) {
            drawSection(canvas2, d2.section, { ...sectionOpts(), topData: CEILING, plain: true });
        }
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
        tip = z < s.elev[i]
            ? `Terrain ${Math.round(s.elev[i])} m AMSL`
            : `${Math.round(s.z[k])} m · ${num(s.w[i][k])} m/s · ${num(Math.abs(d))} km ${d >= 0 ? 'downwind' : 'upwind'}` +
              ['', ' · possible wave cloud', ' · probable wave cloud', ' · cloud'][s.cloud[i][k]] + (s.brk[i][k] ? ' · wave breaking' : '');
    }

    function pickTime(i: number) {
        if (soundings.length) {
            const t = soundings[0].data.ts[i];
            setTime(i);
            store.set('timestamp', t);
        }
    }

    function setTime(i: number) {
        if (i === ti) {
            return;
        }
        ti = i;
        const resume = task?.label.startsWith('Calculating development');
        if (resume) {
            seriesJob++;
        }
        compute().then(() => {
            if (resume) {
                computeSeries();
            }
        });
    }

    const onTimestamp = (t: number) => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            if (soundings.length && !task?.label.startsWith('Downloading')) {
                setTime(nearest(soundings[0].data.ts, t));
            }
        }, 300);
    };

    const onClick = ({ lat, lon }: LatLon) => {
        if (sceneGrid && scene) {
            const [x, y] = toCell(sceneGrid, lat, lon);
            const [a, b] = inner(scene.n);
            if (x > a && x < b && y > a && y < b) {
                point = [x, y];
                pointLL = { lat, lon };
                d2 = null;
                d2Error = '';
                redraw();
                return;
            }
        }
        load(lat, lon);
    };

    function recenter() {
        if (pointLL) {
            load(pointLL.lat, pointLL.lon);
        }
    }

    function exportKml() {
        if (!scene || !sceneGrid) {
            return;
        }
        const kml = buildKml(scene, sceneGrid, mode === 'fly' ? sink : 0.5, `Mountain waves ${fmt(sceneTs)}`);
        const href = URL.createObjectURL(new Blob([kml], { type: 'application/vnd.google-earth.kml+xml' }));
        const a = document.createElement('a');
        a.href = href;
        a.download = 'mountain-waves.kml';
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
        if (recall('tab') === 'fly') {
            tab = 'fly';
            mode = 'fly';
            layer = 'w';
        }
        singleclick.on(name, onClick);
        store.on('timestamp', onTimestamp);
    });

    onDestroy(() => {
        job++;
        solveJob++;
        seriesJob++;
        clearInterval(clock);
        clearTimeout(timer);
        clearTimeout(drawTimer);
        singleclick.off(name, onClick);
        store.off('timestamp', onTimestamp);
        clearMap();
    });
</script>

<style lang="less">
    .hv-hint { font-size: 12px; line-height: 1.5; opacity: 0.8; margin: 6px 0 10px; }
    .hv-row { display: flex; gap: 14px; margin-bottom: 10px; }
    .hv-row label { flex: 1; min-width: 0; font-size: 12px; }
    .hv-row select, .hv-row input { display: block; width: 100%; margin-top: 4px; }
    .hv-row select { padding: 5px; color: #191919; background: #fff; border: 0; border-radius: 4px; }
    .hv-buttons { flex-wrap: wrap; margin-top: 14px; }
    .hv-buttons button { cursor: pointer; }
    h3 { font-size: 15px; margin: 18px 0 6px; }
    .hv-note { padding: 8px 10px; border-radius: 4px; background: rgba(255, 255, 255, 0.14); font-size: 13px; }
    .hv-note--bad { background: #9c1f28; color: #fff; }
    .hv-when { margin: 8px 0 4px; font-size: 13px; }
    .hv-legend {
        color: #fff; background: none;
        display: flex; align-items: center; flex-wrap: wrap; gap: 4px 7px; font-size: 12px;
        i { display: block; flex: 1; min-width: 120px; height: 10px; border-radius: 3px; }
        b { display: block; flex: none; width: 14px; height: 14px; border-radius: 3px; box-sizing: border-box; }
    }
    .hv-alt {
        flex: 1;
        i { width: 100%; }
        div { display: flex; justify-content: space-between; margin-top: 3px; font-variant-numeric: tabular-nums; }
    }
    .hv-extreme {
        display: flex; gap: 8px; align-items: flex-start; font-size: 12px; line-height: 1.5; margin: 6px 0;
        b { flex: none; width: 14px; height: 14px; margin-top: 2px; border-radius: 3px; }
    }
    .hv-section { width: 100%; }
    canvas { display: block; border-radius: 4px; cursor: crosshair; }
    .hv-tip { font-size: 12px; min-height: 18px; margin-top: 4px; font-variant-numeric: tabular-nums; }
    .hv-text { font-size: 13px; line-height: 1.55; margin: 4px 0 8px; }
    ul { margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.55; }
    .hv-warn { font-weight: bold; }
    .hv-bars {
        display: flex; align-items: flex-end; gap: 1px; height: 68px;
        button {
            flex: 1; height: 100%; padding: 0; border: 0; background: none; cursor: pointer;
            display: flex; align-items: flex-end;
        }
        span { display: block; width: 100%; background: #6aabf1; border-radius: 4px 4px 0 0; }
        button:hover span { background: #cce3fd; }
        .hv-now span { background: #fbb315; }
    }
    .hv-axis { display: flex; justify-content: space-between; font-size: 11px; opacity: 0.8; margin-top: 4px; }
    summary { cursor: pointer; font-size: 13px; margin-top: 10px; }
    table { width: 100%; font-size: 12px; font-variant-numeric: tabular-nums; border-collapse: collapse; }
    th, td { text-align: right; padding: 3px 4px; }
    .hv-tabs {
        display: flex; gap: 4px; margin: 6px 0 12px;
        button {
            flex: 1; padding: 8px 4px; border: 0; border-radius: 4px; cursor: pointer; font: inherit; font-size: 13px;
            color: #fff; background: rgba(255, 255, 255, 0.12);
        }
        button[aria-selected='true'] { background: #fff; color: #191919; }
    }
    .hv-task {
        font-size: 11px; line-height: 1.6; min-height: 18px; opacity: 0.85; font-variant-numeric: tabular-nums;
        button { margin-left: 8px; padding: 0 6px; font: inherit; border: 1px solid currentColor; border-radius: 3px; background: none; color: inherit; cursor: pointer; }
    }
    .hv-check { display: flex; align-items: center; gap: 6px; font-size: 12px; margin: 6px 0; cursor: pointer; }
    .hv-disclaimer { margin-top: 18px; padding: 8px 10px; border-left: 3px solid #df7359; font-size: 12px; line-height: 1.5; }
</style>
