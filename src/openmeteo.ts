/** Vzduch nad 13 km z modelu GFS (NOAA) přes Open-Meteo (CC BY 4.0). */
import type { SoundingLevel } from './profile';
import { stratoFrost } from './profile';

type Hourly = Record<string, (number | null)[]> & { time: number[] };

const HIGH = [150, 100, 70, 50, 40, 30, 20, 15, 10];

/** Vzduch od 13 do 30 km nad každým bodem. Vlhkost v těchto výškách modely neznají, bere se typická stálá hodnota. */
export async function fetchHigh(points: { lat: number; lon: number }[], ts: number): Promise<SoundingLevel[][]> {
    const hour = new Date(Math.round(ts / 3.6e6) * 3.6e6).toISOString().slice(0, 16);
    const vars = HIGH.flatMap(p => ['temperature', 'wind_speed', 'wind_direction', 'geopotential_height'].map(v => `${v}_${p}hPa`));
    const url =
        'https://api.open-meteo.com/v1/forecast' +
        `?latitude=${points.map(p => p.lat.toFixed(2)).join(',')}&longitude=${points.map(p => p.lon.toFixed(2)).join(',')}` +
        `&hourly=${vars.join(',')}&models=gfs_global&wind_speed_unit=ms&timeformat=unixtime&start_hour=${hour}&end_hour=${hour}`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    try {
        const res = await fetch(url, { signal: ctrl.signal });
        const body = await res.json();
        if (!res.ok) {
            throw new Error(body?.reason ?? 'error');
        }
        const list = (Array.isArray(body) ? body : [body]) as { hourly?: Hourly }[];
        const out = list.map(l => HIGH.flatMap((p): SoundingLevel[] => {
            const v = (name: string) => l.hourly?.[`${name}_${p}hPa`]?.[0];
            const [t, wind, dir, gh] = [v('temperature'), v('wind_speed'), v('wind_direction'), v('geopotential_height')];
            return typeof t === 'number' && typeof wind === 'number' && typeof dir === 'number' && typeof gh === 'number'
                ? [{ p, gh, temp: t + 273.15, wind, dir, dew: stratoFrost(p) }] : [];
        }).sort((a, b) => a.gh - b.gh));
        if (out.length !== points.length || out.some(l => l.length < 5 || l[l.length - 1].gh < 24000)) {
            throw new Error('missing');
        }
        return out;
    } finally {
        clearTimeout(timer);
    }
}
