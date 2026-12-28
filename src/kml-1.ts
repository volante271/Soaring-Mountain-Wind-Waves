import type { Scene } from './analysis';
import { inner, wMap } from './analysis';
import { css, wColor } from './render';
import type { Grid } from './terrain';
import { fromCell } from './terrain';

/** 3D stoupání pro Google Earth: vodorovné pásy po 1 000 m, kde w překračuje práh. */
export function buildKml(s: Scene, g: Grid, threshold: number, title: string): string {
    const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const [a, b] = inner(s.n);
    const bins = [0, 1, 2, 3, 5].map(d => threshold + d);
    const styles = bins
        .map((v, i) => {
            const [r, gg, bl] = (css(wColor(v + 1)).match(/\d+/g) as string[]).map(q =>
                Number(q).toString(16).padStart(2, '0'),
            );
            return `<Style id="s${i}"><LineStyle><width>0</width></LineStyle><PolyStyle><color>99${bl}${gg}${r}</color><outline>0</outline></PolyStyle></Style>`;
        })
        .join('');
    const cls = (w: number) => {
        let c = -1;
        bins.forEach((v, i) => {
            if (w > v) {
                c = i;
            }
        });
        return c;
    };
    const step = s.n > 300 ? 4 : 2;
    const folders: string[] = [];
    for (let alt = Math.ceil((s.ref + 500) / 1000) * 1000; alt <= s.top; alt += s.top > 14000 && alt >= 13000 ? 2000 : 1000) {
        const w = wMap(s, alt);
        const polys: string[] = [];
        for (let j = a; j < b; j += step) {
            let start = a;
            let cur = -1;
            for (let i = a; i <= b; i += step) {
                const c = i < b ? cls(w[j * s.n + i]) : -1;
                if (c === cur) {
                    continue;
                }
                if (cur >= 0) {
                    const P = [[start, j], [i, j], [i, j + step], [start, j + step], [start, j]]
                        .map(([x, y]) => fromCell(g, x - 1, y - 1))
                        .map(p => `${p.lon.toFixed(4)},${p.lat.toFixed(4)},${alt}`)
                        .join(' ');
                    polys.push(
                        `<Placemark><styleUrl>#s${cur}</styleUrl><Polygon><altitudeMode>absolute</altitudeMode><outerBoundaryIs><LinearRing><coordinates>${P}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`,
                    );
                }
                cur = c;
                start = i;
            }
        }
        if (polys.length) {
            folders.push(`<Folder><name>${alt} m</name>${polys.join('')}</Folder>`);
        }
    }
    return `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${esc(title)}</name>${styles}${folders.join('')}</Document></kml>`;
}
