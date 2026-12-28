<svelte:window on:click={outside} />
<div class="plugin__mobile-header">≋ {title}</div>
<section class="plugin__content">
    <div class="plugin__title plugin__title--chevron-back" on:click={() => bcast.emit('rqstOpen', 'menu')}>≋ {title}</div>

    <div class="hv-tabs" role="tablist">
        {#each TABS as [id, label]}
            <button role="tab" aria-selected={tab === id} on:click={() => setTab(id)}>{label}</button>
        {/each}
    </div>

    {#if tab === 'help'}
        <Help />
    {:else}
    <p class="hv-hint">
        Gravity creates the wave: it pulls air raised by the mountains back down, the air overshoots and rises again. In
        long waves, the rotation of the Earth also changes the wave.
    </p>
    <p class="hv-hint">
        Click on mountains in the map. A click inside the pink frame moves the cross-section, a click outside it
        calculates a new area.
    </p>

    <div class="hv-row">
        <label>
            Model
            <select bind:value={model} on:change={reload}>
                {#each MODELS as [id, label]}<option value={id}>{label}</option>{/each}
            </select>
        </label>
    </div>
    <div class="hv-group">
        Wave size
        <div class="hv-switch">
            <button aria-pressed={!long} on:click={() => setSize(false)}>Short waves · 130 km</button>
            <button aria-pressed={long} on:click={() => setSize(true)}>Long waves · 390 km</button>
        </div>
    </div>
    <label class="hv-check">
        <input type="checkbox" bind:checked={high} on:change={applyHigh} /> Extend height to 30 km
    </label>
    <p class="hv-small">
        Takes about twice as long. Normally the calculation reaches 16 km.
    </p>
    <p class="hv-small">
        Data above 13 km always come from Open-Meteo, so the position of the area is sent there with every calculation.
    </p>
    <div class="hv-row">
        <label>
            Layer
            <select bind:value={layer} on:change={redraw}>
                {#each LAYERS as [id, label]}<option value={id}>{label}</option>{/each}
            </select>
        </label>
    </div>
    <div class="hv-row">
        <label>
            Altitude: <b>{alt} m AMSL</b>
            <input type="range" min={altMin} max={high ? CEILING_HIGH : CEILING} step="100" bind:value={alt} on:input={redrawSoon} />
        </label>
    </div>

    <div class="hv-task" role="status">
        {#if task && !task.fine}{taskText}{#if task.cancel}<button on:click={task.cancel}>Cancel</button>{/if}{:else if notice}{notice}{/if}
    </div>
    {#if error}<p class="hv-note hv-note--bad" role="alert">{error}</p>{/if}

    {#if scene && diag && meta}
        <p class="hv-when"><b>{fmt(sceneTs)}</b></p>
        <p class="hv-shown">
            Shown: <b>{meta.fine ? 'finer' : 'standard'} calculation</b> · {meta.label} · {meta.dx < 1000 ? `${meta.dx} m` : `${meta.dx / 1000} km`} grid ·
            {meta.places === meta.want ? `${meta.places} places` : `${meta.places} of ${meta.want} places`}{meta.long ? ' · long waves' : ''}{meta.high ? ' · up to 30 km' : ''}
        </p>
        {#if task?.fine}
            <div class="hv-row">
                <button class="hv-fine hv-fine--busy" disabled>{taskText}</button>
                <button class="hv-fine" style="width:auto" on:click={task.cancel}>Cancel</button>
            </div>
        {:else if meta.fine}
            <button class="hv-fine hv-fine--done" disabled>✓ Finer calculation shown</button>
        {:else}
            <button class="hv-fine" on:click={runFine} disabled={!!task}>Run finer calculation</button>
        {/if}
        <p class="hv-small">
            {long ? '1 km grid, input data from 9 places' : '350 m grid and input data from 9 places instead of 5'}. May take up to {fineSeconds} s
            on this device{phone ? '. It needs a lot of memory, so on an older phone the page may reload by itself' : ''}.
        </p>

        <div class="hv-view">
            <label class="hv-check">
                <input type="checkbox" bind:checked={showWave} on:change={applyClouds} /> Show wave clouds
            </label>
            <div class="hv-row">
                <label>
                    Plugin opacity: <b>{opacity} %</b>
                    <input type="range" min="10" max="100" step="5" bind:value={opacity} on:input={applyOpacity} />
                </label>
            </div>
        </div>

        <div class="hv-legend">
            {#if layer === 'w'}
                <div class="hv-alt">
                    <i style="background:{wLegend}"></i>
                    <div>{#each W_TICKS as t}<span>{t}</span>{/each}</div>
                </div>
                <span>m/s</span>
            {:else if layer === 'shape'}
                <div class="hv-alt">
                    <i style="background:{shapeLegend}"></i>
                    <div>{#each SHAPE_TICKS as t}<span>{t}</span>{/each}</div>
                </div>
                <span>m</span>
            {:else}
                <div class="hv-alt">
                    <i style="background:{altLegend(scene.top)}"></i>
                    <div>{#each topTicks(scene.top) as t}<span>{t}</span>{/each}</div>
                </div>
                {#if layer === 'top'}<b style="background:{SINKING}"></b> Sinking air{/if}
            {/if}
        </div>
        {#if extremeLift}
            <p class="hv-extreme">
                <b style="background:{EXTREME_LIFT}"></b>
                <span>Yellow: air rising faster than {W_MAX} m/s ({extremeLift}). This may be an extreme wave or a model error.</span>
            </p>
        {/if}
        {#if extremeSink}
            <p class="hv-extreme">
                <b style="background:{EXTREME_SINK};border:1px solid #fff"></b>
                <span>Black: air sinking faster than {W_MAX} m/s ({extremeSink}). This may be an extreme wave or a model error.</span>
            </p>
        {/if}
        <p class="hv-hint">
            {LAYER_HINT[layer]}
            {#if layer === 'top'}Air moving slower than {scene.show} m/s is left uncoloured.{/if}
            {#if layer === 'w' || layer === 'shape'}Uncoloured places inside the frame are close to zero or below the terrain.{/if}
            {#if onMap.wave}Blue outline: possible wave cloud somewhere above the place.{/if}
            {#if onMap.nacre}Pink outline: possible nacreous cloud above 15 km.{/if}
            {#if hasBreak && (layer === 'w' || layer === 'shape')}Violet outline: the wave is probably breaking there.{/if}
        </p>
        {#if empty}<p class="hv-note" role="status">{empty}</p>{/if}

        <h3>Cross-section along the wind</h3>
        <div class="hv-section" bind:clientWidth={width}>
            <canvas bind:this={canvas} on:mousemove={hover} on:click={hover} on:mouseleave={leave}></canvas>
            {#if bubble}
                <div class="hv-bubble" role="status" style="top:{bubble.y}px;{bubble.right ? 'right' : 'left'}:{bubble.x}px">
                    <b>{bubble.title}</b>
                    {#each bubble.lines as l}<span>{l}</span>{/each}
                </div>
            {/if}
            <div class="hv-tip">{#if tip}{tip}{:else}ⓘ {phone ? 'Tap' : 'Point at'} the picture for more info{/if}</div>
        </div>
        {#if beyond}
            <div class="hv-note hv-beyond" role="status">
                The wave reaches 16 km or higher. Its real top is above this picture.
                <button on:click={goHigh}>Show up to 30 km</button>
            </div>
        {/if}
        <label class="hv-check">
            <input type="checkbox" bind:checked={trueRatio} on:change={redraw} /> True aspect ratio
        </label>
        <p class="hv-hint">
            {trueRatio ? 'Vertical and horizontal scales are the same.' : `The vertical scale is stretched about ${Math.round(stretch)}×, real waves are flatter.`}
            Orange rises, grey sinks. The thick coloured line is the wave top in the colours of the map.{showWave ? ' Blue is wave cloud.' : ''} Violet is wave
            breaking. The dotted line is the tropopause. The thin lines are streamlines, the arrows show where the air flows. Nothing is drawn below ridge height.
        </p>

        <h3>What it means</h3>
        <ul>
            <li>{pointText}</li>
            <li>
                Wind around the ridges ({Math.round(diag.ridge)} m): <b>{Math.round(diag.wind.speed * 3.6)} km/h</b>
                from the {side(diag.wind.dir)} ({Math.round(diag.wind.dir)}°){diag.wind.speed < 7 ? '. Rather weak for a pronounced wave.' : '.'}
            </li>
            <li>Strongest rising air in the area: <b>{num(diag.maxW)} m/s</b> at {round100(diag.maxAlt)} m.</li>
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
                <li>
                    From about {round100(diag.breakAlt)} m the wave is probably breaking in places, much like a wave at sea.
                    Above that it continues weaker.
                </li>
            {/if}
            {#if diag.nonlin > 1}
                <li>
                    Some of the air may flow around the mountains instead of over them (NH/U = {num(diag.nonlin)}). The
                    calculation is less reliable here.
                </li>
            {/if}
            {#if scene.prof.topData < scene.top - 100}
                <li>The input data reach {round100(scene.prof.topData)} m, anything higher is only an estimate.</li>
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
                        on:click={() => pickTime(s.ts)}
                    >
                        <span style="height:{Math.max(2, (s.w / seriesMax) * 64)}px"></span>
                    </button>
                {/each}
            </div>
            <div class="hv-axis"><span>{fmt(series[0].ts)}</span><span>{fmt(series[series.length - 1].ts)}</span></div>
            <p class="hv-hint">
                Strong rising air between 2 and 6 km above the surroundings, {hourly ? 'hourly' : 'every 3 hours'}. The highest bar is
                {num(seriesTop)} m/s. Click a bar to switch the time. {seriesNote}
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
            <p class="hv-hint">
                Vertical air motion along the section, calculated by the ICON-D2 weather model itself. When this plugin also uses
                ICON-D2 as its input, the comparison is not independent. The position of the section is sent to Open-Meteo.
            </p>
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

        <div class="hv-row hv-buttons">
            <button class="button" on:click={recenter}>Calculate area around the point</button>
            <button class="button" on:click={exportKml}>Download KML for Google Earth</button>
        </div>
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
        amplitudes, atCeiling, bilinear, breakAt, breakMap, buildScene, CEILING, CEILING_HIGH, CEILING_WINDY, CLOUD_KIND, cloudLayers, cloudMap,
        correlation, crossSection, diagnose, inner, localProfile, outLevels, ridgeHeight, shapeMap, soundingWeights, strength, SWAY, topMap, topReason, wMap,
        type AltitudeMap, type Diagnostics, type Scene, type Section, type TopReason,
    } from './analysis';
    import { buildKml } from './kml';
    import { d2At, fetchHigh, fetchIconD2 } from './openmeteo';
    import {
        blendProfiles, buildProfile, DZ, extendSounding, moisten, NZ, NZ_HIGH, parseSounding, ridgeWind, sample, stagnantDepth, windAt,
        type Profile, type SoundingLevel,
    } from './profile';
    import {
        altLegend, drawMap, drawSection, EXTREME_LIFT, EXTREME_SINK, FRAME, SHAPE_STOPS, shapeLegend, SINKING, W_MAX, W_STOPS, wLegend,
        type MapLayer, type SectionView,
    } from './render';
    import { solveWaves, type SolveOptions, type SolveStats, type WaveField } from './solver';
    import { fromCell, halve, loadTerrain, makeGrid, referenceHeight, roughness, taper, toCell, type Grid } from './terrain';

    import type { LatLon } from '@windy/interfaces';

    const { name, title } = config;
    const N = 256;
    /** krok sítě [m] pro krátké a dlouhé vlny; ostatní vzdálenosti se zvětšují s ním */
    const DX = { short: 700, long: 2100 };
    /** sondáže se berou proti větru, aby popisovaly přitékající vzduch (o kolik buněk) */
    const UPWIND = 36;
    /** vzdálenost krajních sondáží od prostřední a šířka jejich vlivu, v buňkách */
    const SPREAD = 60;
    const REACH = 40;
    const W_TICKS = [...W_STOPS.slice(1).reverse().map(v => `−${v}`), ...W_STOPS.map(String)];
    const SHAPE_TICKS = [...SHAPE_STOPS.slice(2).reverse().map(v => `−${v}`), 0, ...SHAPE_STOPS.slice(2)];
    const CHECK_LEVELS = [10, 15, 20, 25, 30];
    const ROUGH_LEVELS = Array.from({ length: 14 }, (_, i) => i * 5);

    const TABS = [['waves', 'Waves'], ['help', 'Help']] as const;
    const MODELS = [
        ['auto', 'Automatic: ICON-D2, elsewhere ECMWF'],
        ['iconD2', 'ICON-D2 (central Europe)'],
        ['ecmwf', 'ECMWF (world)'],
        ['czeAladin', 'ALADIN (Czechia)'],
        ['iconEu', 'ICON-EU (Europe)'],
        ['arome', 'AROME (France, Alps)'],
        ['icon', 'ICON (world)'],
        ['gfs', 'GFS (world)'],
    ] as const;
    const LAYERS = [
        ['top', 'Wave top'], ['shape', 'Wave shape'], ['w', 'Rising and sinking air'], ['break', 'Wave breaking'],
    ] as const;
    type Tab = (typeof TABS)[number][0];
    type LayerId = (typeof LAYERS)[number][0];
    const LAYER_HINT: Record<LayerId, string> = {
        top: `The colour is the highest altitude where the wave still moves the air up and down by at least ${SWAY} m. The stripes show where the air rises at the chosen altitude, grey where it sinks.`,
        shape: 'How much the air at the chosen altitude is raised or lowered against the area average.',
        w: 'Vertical air speed at the chosen altitude.',
        break: 'The colour is the lowest altitude where the wave is probably breaking.',
    };

    type Model = (typeof MODELS)[number][0];
    type RealModel = Exclude<Model, 'auto'>;
    type Data = Record<string, (number | null)[]> & { ts: number[] };
    class Cancelled extends Error {}

    /** Sondáž z Windy. Po konci předpovědi zvoleného modelu Windy tiše pokračuje jiným modelem. */
    interface Sounding {
        d: Data;
        /** od kdy už jde o jiný model a jak se jmenuje */
        until: number;
        next: string;
    }
    type Offset = [number, number];
    interface Source {
        model: RealModel;
        /** sondáže podle pořadí v OFFSETS, null = tady model data nemá */
        places: (Sounding | null)[];
    }
    /** co je právě zobrazené */
    interface Meta {
        fine: boolean;
        label: string;
        dx: number;
        places: number;
        want: number;
        high: boolean;
        long: boolean;
    }
    /** střed, čtyři strany a čtyři rohy oblasti */
    const OFFSETS: Offset[] = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];

    let tab: Tab = 'waves';
    let model: Model = 'auto';
    let layer: LayerId = 'top';
    let long = false;
    let high = false;
    /** stav zatržítka před přepnutím na dlouhé vlny */
    let highBefore = false;
    let alt = 3000;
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
    /** dno údolí a hřebeny [m n. m.], součinitel tření podle členitosti */
    let valley = 0;
    let ridge = 0;
    let drag = 0.01;
    /** jednotkový směr proti větru v síti, podle něj jsou rozmístěné sondáže */
    let upwind: Offset = [0, 0];
    let sources: Partial<Record<RealModel, Source>> = {};
    let active: RealModel = 'ecmwf';
    /** sondáže kontrolních modelů uprostřed oblasti */
    let checks: Partial<Record<RealModel, Sounding>> = {};
    /** čas, pro který se počítá */
    let when = 0;
    let highCache: Record<string, SoundingLevel[][]> = {};
    /** ukazatel je na čáře stropu */
    let hot = false;
    /** vysvětlivka u čáry stropu */
    let bubble: { x: number; y: number; right: boolean; title: string; lines: string[] } | null = null;
    /** vlna sahá nad obrázek a dá se přepnout do 30 km */
    let beyond = false;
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
    /** které mraky jsou na mapě právě vidět */
    let onMap = { wave: false, nacre: false };
    let pointText = '';
    let meta: Meta | null = null;
    let trust: { combo: boolean; level: string; lines: string[] } | null = null;
    let series: { ts: number; w: number }[] = [];
    let seriesNote = '';
    let table: { z: number; speed: number; dir: number; w: number; n: number; spread: number }[] = [];
    /** kde se vyskytuje rychlost mimo stupnici, prázdné = nikde */
    let extremeLift = '';
    let extremeSink = '';
    let d2: { section: Section; text: string } | null = null;
    let d2Error = '';
    const phone = window.innerWidth < 800 || (window.innerWidth < 1100 && !!window.matchMedia?.('(pointer: coarse)').matches);

    let job = 0;
    let solveJob = 0;
    let seriesJob = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let drawTimer: ReturnType<typeof setTimeout> | undefined;
    let overlay: L.ImageOverlay | null = null;
    let line: L.LayerGroup | null = null;
    let frame: L.Polyline | null = null;

    const num = (x: number) => x.toFixed(1).replace('-', '−');
    const fmt = (ts: number) =>
        new Date(ts).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const side = (d: number) =>
        ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(d / 45) % 8];
    const SIDES = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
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

    let showWave = recall('waveclouds') !== '0';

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
        /** jemnější výpočet má odpočet ve svém tlačítku */
        fine?: boolean;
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
    function begin(label: string, est = 0, cancel?: () => void, fine = false): Task {
        const t = { label, t0: performance.now(), est: est * 1.4, done: 0, shown: Infinity, cancel, fine };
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
    $: seriesTop = Math.max(0, ...series.map(s => s.w));
    $: seriesMax = Math.max(1, seriesTop);
    /** devět sondáží na čtyřnásobné síti, s rezervou */
    $: fineSeconds = Math.ceil((unit * 4.6 * 9.6 * (high ? 2 : 1) * 1.4) / 1000);
    $: if (canvas && section && width) {
        paintSection();
    }
    $: if (canvas2 && d2 && width) {
        paintD2();
    }

    function setTab(t: Tab) {
        tab = t;
        if (t === 'waves') {
            redraw();
        }
    }

    function setSize(l: boolean) {
        if (l === long) {
            return;
        }
        long = l;
        if (l) {
            highBefore = high;
            high = true;
        } else {
            high = highBefore;
        }
        reload();
    }

    /** Stejné místo znovu, po změně modelu nebo velikosti oblasti. */
    function reload() {
        if (loc) {
            load(loc.lat, loc.lon);
        }
    }

    function applyHigh() {
        alt = Math.min(alt, high ? CEILING_HIGH : CEILING);
        if (sources[active] && !task?.label.startsWith('Downloading')) {
            compute();
        }
    }

    function goHigh() {
        high = true;
        applyHigh();
    }

    function applyClouds() {
        remember('waveclouds', showWave ? '1' : '0');
        redraw();
    }

    function applyOpacity() {
        remember('opacity', String(opacity));
        overlay?.setOpacity(opacity / 100);
    }

    const nearest = (ts: number[], t: number) =>
        ts.reduce((best, x, i) => (Math.abs(x - t) < Math.abs(ts[best] - t) ? i : best), 0);

    async function fetchSounding(m: RealModel, p: LatLon): Promise<Sounding> {
        for (const step of [1, 3] as const) {
            try {
                const res = await getPointForecastData(m, { lat: p.lat, lon: p.lon, step }, { header: true, sounding: true });
                const d = res.data?.sounding as unknown as Data | undefined;
                if (d?.ts?.length && parseSounding(d, 0).length >= 4) {
                    const merged = (res.data?.header as unknown as { merged?: { mergedModelName?: string; mergedModelStart?: string } } | undefined)?.merged;
                    const start = merged?.mergedModelStart ? Date.parse(merged.mergedModelStart) : NaN;
                    return { d, until: start === start ? start : Infinity, next: merged?.mergedModelName ?? 'another model' };
                }
            } catch {
                // hodinový krok nemusí být dostupný, zkusíme tříhodinový
            }
        }
        throw new Error('This model provides no altitude data here. Try the automatic choice, ECMWF or another place.');
    }

    /** Hladiny sondáže v daném čase, null = model pro něj data nemá. */
    function levelsAt(s: Sounding, ts: number): SoundingLevel[] | null {
        const i = nearest(s.d.ts, ts);
        return Math.abs(s.d.ts[i] - ts) > 1.6 * 3.6e6 ? null : parseSounding(s.d, i);
    }
    const profile = (l: SoundingLevel[], ref: number, nz = NZ): Profile | null => {
        try {
            return buildProfile(l, ref, nz);
        } catch {
            return null;
        }
    };
    /** Nadmořská výška, od které vzduch přes hory proudí; níž v údolích stojí. */
    const flowBase = (p: Profile) => valley + stagnantDepth(p, ridge);

    /** Má automatická volba v tomto čase počítat z ICON-D2? */
    const covered = (s: Sounding | null | undefined, ts: number) => !!s && ts < s.until && ts >= s.d.ts[0] - 1.6 * 3.6e6;
    const modelName = (m: RealModel) => (MODELS.find(x => x[0] === m)?.[1] ?? m).replace(/ \(.*/, '');

    const step = () => (long ? DX.long : DX.short);
    const place = ([x, y]: Offset): LatLon => {
        const g = baseGrid as Grid;
        return fromCell(g, N / 2 + x * SPREAD + upwind[0] * UPWIND, N / 2 + y * SPREAD + upwind[1] * UPWIND);
    };

    /** Sondáže modelu na prvních `count` místech, chybějící se dostahují. */
    async function ensurePlaces(m: RealModel, count: number): Promise<Source> {
        const have = sources[m]?.places ?? [];
        const more = await Promise.all(OFFSETS.slice(have.length, count).map(o => fetchSounding(m, place(o)).catch(() => null)));
        const s = { model: m, places: [...have, ...more] };
        sources[m] = s;
        return s;
    }

    async function load(lat: number, lon: number) {
        const id = ++job;
        solveJob++;
        seriesJob++;
        error = '';
        notice = '';
        loc = { lat, lon };
        const t = begin('Downloading data');
        try {
            const dx = step();
            const g = makeGrid(lat, lon, N, dx);
            const key = `${lat.toFixed(4)}/${lon.toFixed(4)}/${dx}`;
            const auto = model === 'auto';
            const ts = store.get('timestamp');
            const none = () => null;
            const [e, d2c, center] = await Promise.all([
                key === elevKey && elev ? Promise.resolve(elev) : loadTerrain(g),
                auto ? fetchSounding('iconD2', { lat, lon }).catch(none) : Promise.resolve(null),
                auto ? fetchSounding('ecmwf', { lat, lon }).catch(none) : fetchSounding(model as RealModel, { lat, lon }),
            ]);
            if (id !== job) {
                return;
            }
            const first = auto && covered(d2c, ts) ? d2c : center ?? d2c;
            if (!first) {
                throw new Error('No altitude data are available here. Please try again or choose another place.');
            }
            const moved = key !== elevKey;
            baseGrid = g;
            elev = e;
            elevKey = key;
            valley = referenceHeight(e);
            ridge = ridgeHeight(e, N, valley);
            drag = roughness(e, N, dx);
            when = first.d.ts[nearest(first.d.ts, ts)];
            const wind = ridgeWind(buildProfile(levelsAt(first, when) ?? [], valley), valley, ridge);
            const a = (wind.dir * Math.PI) / 180;
            upwind = [Math.sin(a), -Math.cos(a)];
            sources = {};
            highCache = {};
            active = auto ? (first === d2c ? 'iconD2' : 'ecmwf') : (model as RealModel);
            const mid = place(OFFSETS[0]);
            const [src, ec, al, d2m] = await Promise.all([
                ensurePlaces(active, long ? 9 : 5),
                auto ? fetchSounding('ecmwf', mid).catch(none) : null,
                auto ? fetchSounding('czeAladin', mid).catch(none) : null,
                auto && d2c && active !== 'iconD2' ? fetchSounding('iconD2', mid).catch(none) : null,
            ]);
            if (id !== job) {
                return;
            }
            checks = {};
            if (ec) {
                checks.ecmwf = ec;
            }
            if (al) {
                checks.czeAladin = al;
            }
            // ICON-D2 na kraji svého území: s méně než třemi místy raději celé z ECMWF
            const d2ok = active === 'iconD2' ? src.places.filter(Boolean).length >= 3 : !!d2m;
            if (auto && active === 'iconD2' && !d2ok) {
                active = 'ecmwf';
                await ensurePlaces('ecmwf', long ? 9 : 5);
            } else if (auto && d2ok) {
                checks.iconD2 = active === 'iconD2' ? (src.places.find(Boolean) as Sounding) : (d2m as Sounding);
            }
            if (id !== job) {
                return;
            }
            const s = sources[active] as Source;
            if (!s.places.some(Boolean)) {
                s.places = [first];
            }
            const times = (s.places.find(Boolean) as Sounding).d.ts;
            hourly = times.length > 1 && times[1] - times[0] < 5.4e6;
            altMin = Math.ceil(ridge / 100) * 100;
            alt = Math.max(alt, altMin);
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

    function show(s: Scene, g: Grid, ts: number, m: Meta, first: boolean) {
        scene = s;
        sceneGrid = g;
        sceneTs = ts;
        meta = m;
        diag = diagnose(s);
        point = pointLL ? toCell(g, pointLL.lat, pointLL.lon) : [g.n / 2, g.n / 2];
        if (first) {
            alt = Math.min(s.top, round100(diag.ridge + 1000));
        }
        alt = Math.min(alt, s.top);
        d2 = null;
        d2Error = '';
        redraw();
    }

    /** Připravené sondáže pro jeden čas: s navázanými daty nad 13 km a společnou výškou, od které vzduch proudí. */
    interface Input {
        profs: Profile[];
        offs: Offset[];
        ref: number;
        nz: number;
        top: number;
        label: string;
        want: number;
    }

    async function prepare(count: number, alive: () => boolean): Promise<Input> {
        const src = await ensurePlaces(active, count);
        const got = src.places.slice(0, count)
            .map((s, i) => ({ s, off: OFFSETS[i], l: s && levelsAt(s, when) }))
            .filter((v): v is { s: Sounding; off: Offset; l: SoundingLevel[] } => !!v.l && !!profile(v.l, valley));
        if (!alive()) {
            throw new Cancelled();
        }
        if (!got.length) {
            throw new Error('The model provided no altitude data for this time. Choose another time or model.');
        }
        let levels = got.map(v => v.l);
        // horní vzduch je potřeba i v běžném výpočtu, bez něj končí ve 13 km
        let tall = high;
        let top = high ? CEILING_HIGH : CEILING;
        {
            const key = `${elevKey}/${active}/${when}/${got.length}`;
            if (!highCache[key]) {
                const t = begin('Downloading data above 13 km');
                try {
                    highCache[key] = await fetchHigh(got.map(v => place(v.off)), when);
                } catch {
                    tall = false;
                    top = CEILING_WINDY;
                    notice = 'Data above 13 km are not available for this place or time, so the calculation ends at 13 km.';
                }
                finish(t);
                if (!alive()) {
                    throw new Cancelled();
                }
            }
            const extra = highCache[key];
            if (extra) {
                levels = levels.map((l, i) => extendSounding(l, extra[i]));
            }
        }
        const nz = tall ? NZ_HIGH : NZ;
        const low = got.map((_, i) => profile(levels[i], valley) as Profile);
        // návětrná strana rozhoduje, jaký vzduch na hory přichází
        const w = got.map(({ off }) => Math.exp((0.7 * (off[0] * upwind[0] + off[1] * upwind[1])) / Math.SQRT2));
        const sum = w.reduce((a, b) => a + b, 0);
        const ref = flowBase(blendProfiles(low, w.map(v => v / sum)));
        const { until, next } = got[0].s;
        return {
            profs: got.map((_, i) => buildProfile(levels[i], ref, nz)), offs: got.map(v => v.off), ref, nz,
            top, want: count,
            label: (when >= until ? `${next} (continues ${modelName(active)})` : modelName(active)) + (top > CEILING_WINDY ? ' + GFS' : ''),
        };
    }

    /** Fyzikální volby společné všem výpočtům oblasti. */
    const physics = (): SolveOptions => ({
        cd: drag,
        ...(long && baseGrid ? { slow: 5e-5, coriolis: 1.458e-4 * Math.sin((baseGrid.lat * Math.PI) / 180) } : {}),
    });

    /** Vlny ze všech sondáží; stats říkají, jak se sondáže shodují. */
    async function solveAll(h: Float32Array, n: number, dx: number, profs: Profile[], offs: Offset[], levels: number[],
        t: Task, alive: () => boolean, from: number, to: number) {
        const cell = step();
        const weights = profs.length > 1
            ? soundingWeights(n, dx, offs.map(([x, y]) => [x * SPREAD * cell, y * SPREAD * cell]), REACH * cell, upwind) : [new Float32Array(0)];
        const stats: SolveStats[] = [];
        let field: (WaveField & SolveStats) | undefined;
        const part = ((to - from) * 0.88) / profs.length;
        for (let p = 0; p < profs.length; p++) {
            field = await solveWaves(h, n, dx, profs[p], levels, {
                ...physics(),
                withRotor: false,
                weight: profs.length > 1 ? weights[p] : undefined,
                into: field,
                tick: pacer(t, alive, from + p * part, from + (p + 1) * part),
            });
            stats.push({ rms: field.rms, lambda: field.lambda });
        }
        return { field: field as WaveField, weights, stats, tick: pacer(t, alive, from + (to - from) * 0.88, to) };
    }

    const area = (top: number) => ({ valley, top, show: long ? 0.2 : 0.5 });

    async function compute(first = false) {
        const id = ++solveJob;
        const alive = () => id === solveJob;
        if (!elev || !baseGrid || !sources[active]) {
            return;
        }
        const e = elev;
        const g = baseGrid;
        const ts = when;
        const dx = step();
        notice = '';
        let t: Task | null = null;
        try {
            const count = long ? 9 : 5;
            const inp = await prepare(count, alive);
            const tall = inp.nz > NZ ? 2 : 1;
            const extra = inp.profs.length > 1 ? inp.profs.length + 0.6 : 0;
            const total = 1.7 + extra + 1;
            const run = begin('Calculating waves', unit * tall * total, () => {
                solveJob++;
                task = null;
                notice = scene ? 'Calculation cancelled, the last finished result stays on the map.' : 'Calculation cancelled.';
            });
            t = run;
            const h = taper(e, N, inp.ref);
            const levels = outLevels(inp.ref, DZ, tall, inp.top);
            // rychlé suché řešení na hrubé síti: jak moc vzduch kmitá a kolik z kmitu tedy stráví v mraku
            const rough = await solveWaves(halve(h, N), N / 2, dx * 2, inp.profs[0], ROUGH_LEVELS, {
                ...physics(), withRotor: false, tick: pacer(run, alive, 0, 0.1 / total),
            });
            const kmit = amplitudes(rough, inp.nz);
            const profs = inp.profs.map(p => moisten(p, kmit));
            const about = (places: number, fine = false): Meta =>
                ({ fine, label: inp.label, dx, places, want: count, high: tall > 1, long });
            const t1 = performance.now();
            const a = await solveAll(h, N, dx, [profs[0]], [[0, 0]], levels, run, alive, 0.1 / total, 1.5 / total);
            unit = (performance.now() - t1) / tall;
            remember('unit', String(Math.round(unit)));
            const quick = await buildScene(e, [profs[0]], a.weights, a.field, a.stats[0].lambda, area(inp.top), a.tick);
            if (!alive()) {
                return;
            }
            show(quick, g, ts, about(1), first);
            let stats = a.stats;
            if (profs.length > 1) {
                const b = await solveAll(h, N, dx, profs, inp.offs, levels, run, alive, 1.7 / total, (1.7 + extra) / total);
                stats = b.stats;
                const s = await buildScene(e, profs, b.weights, b.field, b.stats[0].lambda, area(inp.top), b.tick);
                if (!alive()) {
                    return;
                }
                show(s, g, ts, about(profs.length), false);
            }
            await assess(ts, stats, pacer(run, alive, (1.7 + extra) / total, 1));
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
        if (t) {
            finish(t);
        }
    }

    /** Rychlé řešení z jedné sondáže na poloviční síti, pro porovnání modelů a časovou řadu. */
    async function quickSolve(s: Sounding, ts: number, tick: (p: number) => Promise<void>): Promise<Float32Array[] | null> {
        const l = levelsAt(s, ts);
        const low = l && profile(l, valley);
        if (!l || !low || !elev) {
            return null;
        }
        const ref = flowBase(low);
        // stejné nadmořské výšky bez ohledu na to, kolik vzduchu v údolí stojí
        const lift = Math.round((ref - valley) / DZ);
        const f = await solveWaves(halve(taper(elev, N, ref), N), N / 2, step() * 2, buildProfile(l, ref), CHECK_LEVELS.map(k => Math.max(1, k - lift)), {
            ...physics(), withRotor: false, withEta: false, tick,
        });
        return f.w;
    }

    /** Shoda sondáží a modelů. Kontrolní modely se počítají na hrubší síti, porovnává se stejné se stejným. */
    async function assess(ts: number, stats: SolveStats[], tick: (p: number) => Promise<void>) {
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
        const combo = model === 'auto';
        const others = (['ecmwf', 'czeAladin'] as RealModel[]).filter(m => m !== active);
        const base = sources[active]?.places.find(Boolean);
        if (combo && base) {
            const m = N / 2;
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
            const main = await quickSolve(base, ts, tick);
            const s0 = main ? strength(main, m) : 0;
            const v0 = main ? pick(main) : [];
            for (const o of others) {
                const c = checks[o];
                const f = main && c && ts < c.until ? await quickSolve(c, ts, tick) : null;
                if (!f) {
                    lines.push(`${modelName(o)}: no data for this place or time.`);
                    continue;
                }
                count++;
                const s1 = strength(f, m);
                const same = correlation(v0, pick(f));
                const weak = s0 < 0.4 && s1 < 0.4;
                const strong = s1 / Math.max(0.05, s0);
                agree += weak || (strong > 0.5 && strong < 2 && same > 0.3) ? 1 : 0;
                lines.push(weak ? `${modelName(o)}: almost no wave either.`
                    : `${modelName(o)}: ${num(s1)} m/s, ${modelName(active)} ${num(s0)} m/s, waves ${same > 0.6 ? 'in the same places' : same > 0.3 ? 'in roughly the same places' : 'in different places'}.`);
            }
        }
        const even = stats.length > 1 && (calm || spread < 1.8);
        trust = {
            combo,
            level: combo
                ? count === 0 ? 'cannot be assessed, only one model' : agree === count && even ? 'higher' : agree === 0 || spread > 3 ? 'low' : 'medium'
                : stats.length < 2 ? 'cannot be assessed' : even ? 'good' : spread > 3 ? 'poor' : 'medium',
            lines,
        };
    }

    async function runFine() {
        if (!baseGrid || !sources[active] || !scene) {
            return;
        }
        const id = ++solveJob;
        seriesJob++;
        const alive = () => id === solveJob;
        const ts = when;
        const n = N * 2;
        const dx = step() / 2;
        notice = '';
        const t = begin('Calculating finer version', unit * 4.6 * 9.6 * (high ? 2 : 1), () => {
            solveJob++;
            task = null;
            notice = 'Finer calculation cancelled, the standard result stays.';
        }, true);
        try {
            const g = makeGrid(baseGrid.lat, baseGrid.lon, n, dx);
            const [e, inp] = await Promise.all([loadTerrain(g), prepare(9, alive)]);
            if (!alive()) {
                return;
            }
            task = t;
            const tall = inp.nz > NZ ? 2 : 1;
            const h = taper(e, n, inp.ref);
            const rough = await solveWaves(halve(halve(h, n), N), N / 2, dx * 4, inp.profs[0], ROUGH_LEVELS, { ...physics(), withRotor: false });
            const kmit = amplitudes(rough, inp.nz);
            const profs = inp.profs.map(p => moisten(p, kmit));
            // na telefonu ukládáme každou druhou hladinu, paměti stačí polovina
            const levels = outLevels(inp.ref, DZ, tall * (phone ? 2 : 1), inp.top);
            const r = await solveAll(h, n, dx, profs, inp.offs, levels, t, alive, 0, 1);
            const s = await buildScene(e, profs, r.weights, r.field, r.stats[0].lambda, area(inp.top), r.tick);
            if (alive()) {
                show(s, g, ts, { fine: true, label: inp.label, dx, places: profs.length, want: 9, high: tall > 1, long }, false);
            }
        } catch (err) {
            if (!(err instanceof Cancelled) && alive()) {
                notice = err instanceof RangeError ? 'Not enough memory for the finer calculation, the standard result stays.' : 'The finer calculation failed, the standard result stays.';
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
        seriesNote = '';
        const base = sources[active]?.places.find(Boolean);
        if (!elev || !base) {
            return;
        }
        const alive = () => id === seriesJob;
        // automatická volba: dokud sahá ICON-D2, z něj, potom z ECMWF
        const auto = model === 'auto';
        const d2s = auto ? checks.iconD2 : undefined;
        const main = auto ? checks.ecmwf ?? base : base;
        const now0 = Date.now();
        const list: { s: Sounding; ts: number }[] = [];
        const add = (s: Sounding, from: number, to: number) =>
            s.d.ts.forEach(ts => ts >= from && ts < to && ts <= now0 + 72 * 3.6e6 && list.push({ s, ts }));
        if (d2s) {
            add(d2s, now0 - 1.6 * 3.6e6, d2s.until);
        }
        add(main, d2s ? Math.max(d2s.until, now0 - 1.6 * 3.6e6) : now0 - 1.6 * 3.6e6, Infinity);
        const change = d2s && list.some(v => v.s === main) ? d2s.until : 0;
        while (task) {
            await new Promise(r => setTimeout(r, 200));
            if (!alive()) {
                return;
            }
        }
        const t = begin('Calculating development over time', unit * 0.2 * list.length, () => {
            seriesJob++;
            task = null;
            notice = 'Calculation of the development over time cancelled.';
        });
        const out: typeof series = [];
        try {
            for (let c = 0; c < list.length; c++) {
                const w = await quickSolve(list[c].s, list[c].ts, pacer(t, alive, c / list.length, (c + 1) / list.length));
                if (!alive()) {
                    return;
                }
                if (w) {
                    out.push({ ts: list[c].ts, w: strength(w, N / 2) });
                }
                if (c % 6 === 5) {
                    series = out.slice();
                }
            }
            series = out;
            seriesNote = change ? `ICON-D2 until ${fmt(change)}, then ECMWF.` : '';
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
                    : `Strong rising air: ICON-D2 ${num(theirs)} m/s, this plugin ${num(ours)} m/s (smoothed to a comparable grid). The waves are ${same > 0.5 ? 'mostly in the same places.' : same > 0.2 ? 'only partly in the same places.' : 'in different places, so trust the result less.'}`;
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
        const shape = shapeMap(s, alt);
        const [a, b] = inner(s.n);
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
        const c995 = v[Math.floor(v.length * 0.995)] ?? 0;
        crest = c995 >= 25 ? Math.round(c995 / 10) * 10 : 0;
        const tops: AltitudeMap = topMap(s, alt);
        const brk = breakAt(s, alt);
        hasBreak = brk.some(v => v > 0);
        let L_: MapLayer;
        if (layer === 'top') {
            L_ = { kind: 'top', data: tops, w: wMap(s, alt), show: s.show, crown: s.crown };
        } else if (layer === 'shape') {
            L_ = { kind: 'field', data: shape, shape: true, brk };
        } else if (layer === 'break') {
            L_ = { kind: 'height', data: breakMap(s) };
        } else {
            L_ = { kind: 'field', data: wMap(s, alt), shape: false, brk };
        }

        const calm = diag.wind.speed < 7 ? ' The wind is weak for a wave, try the highest bar in the development over time.' : '';
        empty = '';
        if (layer === 'break') {
            if (diag.breakAlt !== diag.breakAlt) {
                empty = 'The calculation shows no wave breaking here at this time.';
            }
        } else if (L_.kind === 'top' && tops.every(v => v !== v)) {
            empty = `At ${alt} m the wave is too weak to be shown.${calm}`;
        } else if (L_.kind === 'field' && diag.maxW < 0.3) {
            empty = `There is almost no wave here at this time.${calm}`;
        }

        const cl = showWave ? cloudMap(s) : null;
        onMap = {
            wave: !!cl?.some(k => k > 0 && k !== CLOUD_KIND.nacreous),
            nacre: !!cl?.some(k => k === CLOUD_KIND.nacreous),
        };
        const url = drawMap(L_, s.n, cl).toDataURL();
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
        sectionDir = ridgeWind(prof, s.valley, s.ridge).dir;
        const full = 45 * (s.dx * s.n > 300000 ? 3 : 1);
        const half = trueRatio ? ((s.top - sectionBottom(s)) / 1000) * ((Math.max(200, width) - 44) / (sectionHeight(s) - 36)) * 0.5 : full;
        section = crossSection(s, point[0], point[1], sectionDir, Math.min(full, half));
        bubble = null;
        hot = false;
        tip = '';
        const reach = section.top.filter(v => v >= s.top - 1.5 * s.lz).length;
        beyond = s.top === CEILING && (atCeiling(s) > 0.1 || reach > 0.1 * section.top.length);
        const sec = section;
        const where = (over: (v: number) => boolean) => {
            let seen = false;
            if (L_.kind === 'field' && !L_.shape) {
                const f = L_.data;
                for (let j = a; j < b && !seen; j++) {
                    for (let i = a; i < b && !seen; i++) {
                        seen = over(f[j * s.n + i]);
                    }
                }
            }
            const inSection = sec.w.some((c, i) => c.some((v, k) => over(v) && sec.z[k] > sec.elev[i] && sec.z[k] <= s.top));
            return [seen && 'on the map', inSection && 'in the cross-section'].filter(Boolean).join(' and ');
        };
        extremeLift = where(v => v > W_MAX);
        extremeSink = where(v => v < -W_MAX);
        const cells = section.cells;
        const ends = [cells[0], cells[cells.length - 1]].map(([x, y]) => {
            const p = fromCell(g, x, y);
            return [p.lat, p.lon] as [number, number];
        });
        line?.remove();
        // čára s šipkami po směru větru
        const [ex, ey] = [-Math.sin((sectionDir * Math.PI) / 180), Math.cos((sectionDir * Math.PI) / 180)];
        const size = (3000 * (full > 45 ? 2 : 1)) / s.dx;
        const heads = [0.12, 0.37, 0.63, 0.9].map(f => {
            const [x, y] = cells[Math.round(f * (cells.length - 1))];
            return [[-0.8, 0.55], [0, 0], [-0.8, -0.55]].map(([u, w]) => {
                const p = fromCell(g, x + (ex * u - ey * w) * size, y + (ey * u + ex * w) * size);
                return [p.lat, p.lon] as [number, number];
            });
        });
        line = new L.LayerGroup([
            new L.Polyline(ends, { color: '#191919', weight: 2, dashArray: '6 5', interactive: false }),
            ...heads.map(h => new L.Polyline(h, { color: '#191919', weight: 2.5, interactive: false })),
        ]).addTo(map);

        clouds = !showWave ? [] : cloudLayers(s, q)
            .filter(c => c[0] < s.top)
            .map(c => `${CLOUD_NAME[c[2]]} at the point, about ${round100(c[0])} to ${round100(c[1])} m.`);
        pointText = describePoint(s);

        table = [];
        const gap = s.top > CEILING ? 1000 : 500;
        for (let z = Math.ceil(s.ridge / gap) * gap; z <= s.top; z += gap) {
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

    const CLOUD_NAME = ['', 'Possible lenticular cloud', 'Probable lenticular cloud', 'Cap cloud', 'Possible nacreous cloud'];

    /** Strop a síla vlny ve zvoleném bodě. */
    function describePoint(s: Scene): string {
        const [x, y] = [Math.round(point[0]), Math.round(point[1])];
        const q = Math.min(s.n - 1, Math.max(0, y)) * s.n + Math.min(s.n - 1, Math.max(0, x));
        let up = 0;
        let at = 0;
        s.w.forEach((w, k) => {
            const z = s.ref + k * s.lz;
            if (z > s.elev[q] && z <= s.top && w[q] > up) {
                up = w[q];
                at = z;
            }
        });
        const best = up >= 0.1 ? `strongest rising air above it ${num(up)} m/s at ${round100(at)} m` : 'almost no rising air above it';
        const c = s.crown[q];
        if (c !== c) {
            return `At the point: the wave is too weak for a wave top, ${best}.`;
        }
        const why = topReason(s, q % s.n, Math.floor(q / s.n));
        return why === 'edge' ? `At the point: wave top ${s.top / 1000} km or higher, the calculation ends there; ${best}.`
            : `At the point: wave top ${num(c / 1000)} km, ${REASON[why]}; ${best}.`;
    }
    const REASON: Record<Exclude<TopReason, 'edge'>, string> = {
        cloud: 'raised to the top of the wave cloud', layer: 'the wave ends in a breaking layer', breaks: 'the wave breaks here',
        wind: 'the wind drops or turns here', fades: 'the wave weakens gradually',
    };

    /** Vysvětlivka stropu: podle čeho je tu určený. */
    function explainTop(s: Scene, c: number, why: TopReason): { title: string; lines: string[] } {
        const rule = `The highest altitude where the wave still moves the air up and down by at least ${SWAY} m.`;
        if (why === 'edge') {
            return {
                title: `Wave top ${s.top / 1000} km or higher`,
                lines: [`At ${s.top / 1000} km the wave still moves the air up and down by at least ${SWAY} m.`, 'The calculation ends there, so the real top is not known.'],
            };
        }
        const title = `Wave top ${num(c / 1000)} km`;
        if (why === 'cloud') {
            return { title, lines: [`Raised to the top of the ${c > 15000 ? 'nacreous' : 'lenticular'} cloud. The wave top never lies below a cloud the wave has made.`] };
        }
        if (why === 'layer') {
            return { title, lines: ['The wave overturns here in a wide layer and loses at least a third of its strength.', 'The air above may still sway, but only as a weak rest of the wave.'] };
        }
        return { title, lines: [rule, `Why it ends here: ${REASON[why].replace(/ here$/, '')}.`] };
    }

    const topTicks = (top: number) => {
        const step = top > 20000 ? 5 : top > 14000 ? 4 : 3.25;
        return Array.from({ length: Math.round(top / 1000 / step) + 1 }, (_, i) => `${i * step}${(i + 1) * step * 1000 > top ? ' km' : ''}`);
    };

    const sectionBottom = (s: Scene) => Math.max(0, s.valley - 200);
    const sectionHeight = (s: Scene) => (s.top > CEILING ? 400 : 330);
    const sectionOpts = (s: Scene) => ({
        width, hot, height: sectionHeight(s), zMin: sectionBottom(s), zMax: s.top, alt, clouds: showWave,
        topData: s.prof.topData, ridge: s.ridge,
        wind: diag ? `Wind from ${SIDES[Math.round(diag.wind.dir / 45) % 8]} (${Math.round(diag.wind.dir)}°), ${Math.round(diag.wind.speed * 3.6)} km/h at ridge height` : '',
    });

    function paintSection() {
        if (!section || !scene) {
            return;
        }
        view = drawSection(canvas, section, sectionOpts(scene));
        stretch = view.stretch;
    }

    function paintD2() {
        if (d2 && scene) {
            drawSection(canvas2, d2.section, { ...sectionOpts(scene), topData: scene.top, plain: true });
        }
    }

    /** Rozsvítí nebo zhasne čáru stropu. */
    function light(on: boolean) {
        if (hot !== on) {
            hot = on;
            paintSection();
        }
    }

    function leave() {
        tip = '';
        bubble = null;
        light(false);
    }

    /** Na telefonu se vysvětlivka zavře klepnutím kamkoli mimo řez. */
    function outside(e: MouseEvent) {
        if (bubble && e.target !== canvas) {
            leave();
        }
    }

    /** Je ukazatel u čáry stropu? Zásah je širší než čára, na telefonu víc. */
    function onTop(e: MouseEvent): boolean {
        if (!section || !view || !scene) {
            return false;
        }
        const s = section;
        const at = ((view.dAt(e.offsetX) - s.dist[0]) / (s.dist[s.dist.length - 1] - s.dist[0])) * (s.dist.length - 1);
        const i = Math.round(at);
        const c = s.top[i];
        if (!(c > 0) || Math.abs(view.topAt(c) - e.offsetY) > (phone ? 16 : 9)) {
            return false;
        }
        const [x, y] = s.cells[i];
        const right = e.offsetX > width / 2;
        const py = view.topAt(c);
        bubble = {
            ...explainTop(scene, c, topReason(scene, Math.round(x), Math.round(y))),
            x: right ? Math.max(0, width - e.offsetX - 20) : Math.max(0, e.offsetX - 20), right, y: py + 16,
        };
        return true;
    }

    function hover(e: MouseEvent) {
        if (!section || !view) {
            return;
        }
        const found = onTop(e);
        if (!found) {
            bubble = null;
        }
        light(found);
        const d = view.dAt(e.offsetX);
        const z = view.zAt(e.offsetY);
        const s = section;
        const i = Math.round(((d - s.dist[0]) / (s.dist[s.dist.length - 1] - s.dist[0])) * (s.dist.length - 1));
        const k = Math.round((z - s.z[0]) / (s.z[1] - s.z[0]));
        // pod úrovní hřebenů se hodnoty neukazují
        if (scene && z < scene.ridge && !(i >= 0 && z < s.elev[i])) {
            tip = '';
            return;
        }
        if (i < 0 || i >= s.dist.length || k < 0 || k >= s.z.length) {
            tip = '';
            return;
        }
        tip = z < s.elev[i]
            ? `Terrain ${Math.round(s.elev[i])} m AMSL`
            : `${Math.round(s.z[k])} m · ${num(s.w[i][k])} m/s · ${num(Math.abs(d))} km ${d >= 0 ? 'downwind' : 'upwind'}` +
              (showWave && s.cloud[i][k] ? ` · ${CLOUD_NAME[s.cloud[i][k]].toLowerCase()}` : '') + (s.brk[i][k] ? ' · wave breaking' : '');
    }

    function pickTime(ts: number) {
        setTime(ts);
        store.set('timestamp', ts);
    }

    /** Přepne čas. Automatická volba podle něj vybere model a jeho sondáže v případě potřeby stáhne. */
    async function setTime(ts: number) {
        if (!sources[active] || !baseGrid) {
            return;
        }
        const id = job;
        const want: RealModel = model !== 'auto' ? active : covered(checks.iconD2, ts) ? 'iconD2' : 'ecmwf';
        const times = (want === active ? sources[active]?.places.find(Boolean) : checks[want] ?? null)?.d.ts;
        const next = times ? times[nearest(times, ts)] : ts;
        if (next === when && want === active) {
            return;
        }
        const resume = task?.label.startsWith('Calculating development');
        if (resume) {
            seriesJob++;
        }
        if (want !== active && !sources[want]) {
            solveJob++;
            const t = begin(`Downloading data of ${modelName(want)}`);
            const s = await ensurePlaces(want, long ? 9 : 5);
            finish(t);
            if (id !== job) {
                return;
            }
            if (!s.places.some(Boolean)) {
                delete sources[want];
                notice = `${modelName(want)} has no data for this place or time.`;
                return;
            }
        }
        active = want;
        when = next;
        await compute();
        if (resume && id === job) {
            computeSeries();
        }
    }

    const onTimestamp = (t: number) => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            if (sources[active] && !task?.label.startsWith('Downloading')) {
                setTime(t);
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
        const kml = buildKml(scene, sceneGrid, scene.show, `Mountain gravity waves ${fmt(sceneTs)}`);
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
    .hv-section { width: 100%; position: relative; }
    .hv-bubble {
        position: absolute; z-index: 2; max-width: 250px; padding: 8px 10px; border-radius: 4px; pointer-events: none;
        background: #191919; color: #fff; font-size: 12px; line-height: 1.45; box-shadow: 0 1px 6px rgba(0, 0, 0, 0.45);
        b, span { display: block; }
        span { margin-top: 4px; }
    }
    .hv-beyond button {
        display: block; margin-top: 8px; padding: 6px 10px; border: 1px solid #fff; border-radius: 4px;
        background: #fff; color: #191919; font: inherit; cursor: pointer;
    }
    canvas { display: block; border-radius: 4px; cursor: crosshair; }
    .hv-tip { font-size: 12px; min-height: 18px; margin-top: 4px; font-variant-numeric: tabular-nums; }
    .hv-text { font-size: 13px; line-height: 1.55; margin: 4px 0 8px; }
    ul { margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.55; }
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
    .hv-switch {
        display: flex; gap: 0; margin-top: 4px;
        button { flex: 1; padding: 7px 4px; border: 1px solid rgba(255, 255, 255, 0.5); font: inherit; font-size: 12px; cursor: pointer; color: #fff; background: none; }
        button:first-child { border-radius: 4px 0 0 4px; }
        button:last-child { border-radius: 0 4px 4px 0; border-left: 0; }
        button[aria-pressed='true'] { background: #fff; color: #191919; }
    }
    .hv-group { font-size: 12px; margin-bottom: 4px; }
    .hv-shown { font-size: 12px; line-height: 1.5; margin: 4px 0 8px; }
    .hv-fine {
        display: block; width: 100%; box-sizing: border-box; padding: 9px; border: 0; border-radius: 4px; font: inherit; font-size: 13px;
        font-variant-numeric: tabular-nums; cursor: pointer; color: #191919; background: #fbb315;
        &:disabled { cursor: default; }
    }
    .hv-fine--busy { background: #d9d9d4; }
    .hv-fine--done { background: #1f7a45; color: #fff; }
    .hv-view { border-top: 1px solid rgba(255, 255, 255, 0.25); margin-top: 10px; padding-top: 6px; }
    .hv-small { font-size: 11px; line-height: 1.45; opacity: 0.8; margin: 4px 0 8px; }
    .hv-disclaimer { margin-top: 18px; padding: 8px 10px; border-left: 3px solid #df7359; font-size: 12px; line-height: 1.5; }
</style>
