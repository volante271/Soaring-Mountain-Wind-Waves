/** Svislá rychlost z modelu ICON-D2 (DWD) přes Open-Meteo, data CC BY 4.0. */
const LEVELS = [925, 850, 700, 600, 500, 400, 300, 250, 200];

export interface D2Column {
    /** [výška m n. m., w m/s] od nejnižší */
    levels: [number, number][];
}

type Hourly = Record<string, (number | null)[]> & { time: number[] };

export async function fetchIconD2(points: { lat: number; lon: number }[], ts: number): Promise<D2Column[]> {
    const hour = new Date(Math.round(ts / 3.6e6) * 3.6e6).toISOString().slice(0, 16);
    const vars = LEVELS.flatMap(p => [`vertical_velocity_${p}hPa`, `geopotential_height_${p}hPa`]);
    const url =
        'https://api.open-meteo.com/v1/forecast' +
        `?latitude=${points.map(p => p.lat.toFixed(3)).join(',')}&longitude=${points.map(p => p.lon.toFixed(3)).join(',')}` +
        `&hourly=${vars.join(',')}&models=icon_d2&wind_speed_unit=ms&timeformat=unixtime&start_hour=${hour}&end_hour=${hour}`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    let body: unknown;
    try {
        const res = await fetch(url, { signal: ctrl.signal });
        body = await res.json().catch(() => null);
        if (!res.ok) {
            const reason = (body as { reason?: string } | null)?.reason ?? '';
            throw new Error(res.status === 429
                ? 'Open-Meteo reports that the request limit has been reached. Please try later.'
                : `ICON-D2 has no data for this place or time.${reason ? ` (${reason})` : ''}`);
        }
    } catch (e) {
        if (e instanceof Error && !/abort|fetch|network|load failed/i.test(`${e.name} ${e.message}`)) {
            throw e;
        }
        throw new Error('ICON-D2 data could not be downloaded. The rest of the plugin still works.');
    } finally {
        clearTimeout(timer);
    }
    const list = (Array.isArray(body) ? body : [body]) as { hourly?: Hourly }[];
    const cols = list.map(l => ({
        levels: LEVELS.map(p => [l.hourly?.[`geopotential_height_${p}hPa`]?.[0], l.hourly?.[`vertical_velocity_${p}hPa`]?.[0]])
            .filter((v): v is [number, number] => typeof v[0] === 'number' && typeof v[1] === 'number')
            .sort((a, b) => a[0] - b[0]),
    }));
    if (cols.length !== points.length || cols.filter(c => c.levels.length > 3).length < points.length * 0.6) {
        throw new Error('ICON-D2 has no data for this place or time. It covers central Europe and the next 48 hours.');
    }
    return cols;
}

/** w ve výšce z, mimo rozsah hladin NaN. */
export function d2At(c: D2Column, z: number): number {
    const L = c.levels;
    for (let i = 1; i < L.length; i++) {
        if (z >= L[i - 1][0] && z <= L[i][0]) {
            const t = (z - L[i - 1][0]) / (L[i][0] - L[i - 1][0]);
            return L[i - 1][1] * (1 - t) + L[i][1] * t;
        }
    }
    return NaN;
}
