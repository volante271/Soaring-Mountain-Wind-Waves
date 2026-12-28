# Mountain Waves (Horské vlny) pro Windy.com

Rozhraní pluginu je od verze 0.3.0 v angličtině.

Plugin počítá závětrné vlny nad horami přímo v prohlížeči: z terénu a modelové sondáže Windy.

## Spuštění (Node.js 20 nebo novější)

1. V této složce spusťte `npm install` a potom `npm start`.
2. Otevřete <https://localhost:9999/plugin.js> a povolte výjimku pro místní certifikát.
3. Otevřete <https://www.windy.com/developer-mode> a načtěte plugin z adresy `https://localhost:9999/plugin.js`.
4. Klikněte do mapy v horách.

`npm test` ověří fyziku proti analytickým řešením, `npm run build` (na Windows `npm run build:win`) vytvoří `dist/`.

## Zveřejnění

1. Nahrajte složku do repozitáře na GitHubu. Doplňte `repository` do `src/pluginConfig.ts`.
2. Na <https://api.windy.com/keys> vytvořte klíč typu Windy Plugins a uložte ho v repozitáři jako secret `WINDY_API_KEY`.
3. Spusťte Actions → `publish-plugin`. Instalační adresa je na konci logu.

Plugin je nastavený jako soukromý (`private: true`). Každé další vydání potřebuje vyšší `version`.

## Jak počítá

- Terén: Terrain Tiles (Mapzen, AWS Open Data), síť 256 × 256 po 700 m, jemnější výpočet 512 × 512 po 350 m. Zobrazuje se vnitřních asi 130 km. Dlouhé vlny: síť 2,1 km, asi 390 km.
- Atmosféra: ICON-D2, kde a kdy má data, jinak ECMWF. Pět míst (jemnější výpočet a dlouhé vlny devět) posunutých proti větru, výsledky se plynule propojují. Nad 13 km GFS přes Open-Meteo.com.
- Vlny: 3D lineární nehydrostatický model se stáčením větru a proměnnou stabilitou, řešený Fourierovou metodou. U dlouhých vln i otáčení Země.
- Stojící vzduch v údolích: odhad podle Shepparda, vítr přetéká jen horní část hor.
- Přízemní tření podle členitosti terénu.
- Vlhkost: v nasyceném vzduchu nižší stabilita.
- Lámání: strmost vlny se omezí na 0,85, výš jde jen zeslabená vlna.
- Strop vlny: výška, kde vlna po opravě na hustotu vzduchu zeslábne na polovinu své největší síly.
- Mraky: jen vlnové (cap cloud, lenticularis, perleťové).
- Kontrola: ECMWF a ALADIN, svislá rychlost ICON-D2 přes Open-Meteo.com (CC BY 4.0, zdarma jen pro nekomerční použití).

## Omezení

- Výpočet nebyl ověřen měřením, jen proti analytickým řešením.
- Lámání, blokování a rotory jsou jen přibližné. Při NH/U > 1 je výsledek méně spolehlivý.
- Nezahrnuje termiku, srážky ani brízy a nevidí fronty uvnitř oblasti.
- Tento nástroj nesmí být použit jako podklad k vyhodnocení bezpečnosti jakéhokoli letu.

## Kde co je

| Soubor | Obsah |
|---|---|
| `src/solver.ts`, `src/fft.ts` | vlnový model |
| `src/profile.ts` | sondáž → svislý profil, vlhkost, opadání |
| `src/terrain.ts` | terén a souřadnice |
| `src/analysis.ts` | skutečné výšky, lámání, mraky, dostup, řez |
| `src/render.ts`, `src/kml.ts` | mapa, řez, export |
| `src/openmeteo.ts` | data ICON-D2 |
| `src/plugin.svelte`, `src/Help.svelte` | rozhraní a nápověda |

Zvýraznění skvrn na barevném podkladu: `HIGHLIGHT` v `src/render.ts`.
