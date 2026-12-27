# Horské vlny pro Windy.com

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

- Terén: Terrain Tiles (Mapzen, AWS Open Data), síť 256 × 256 po 700 m, jemný výpočet 512 × 512 po 350 m. Zobrazuje se vnitřních asi 130 km.
- Atmosféra: pět sondáží (střed a čtyři strany oblasti, posunuté 25 km proti větru), výsledky se plynule propojují.
- Vlny: 3D lineární nehydrostatický model se stáčením větru a proměnnou stabilitou, řešený Fourierovou metodou.
  Výsledek se převádí podél proudnic na skutečné výšky, strop zobrazení je 13 km.
- Přízemní tření: vrstva 1 km, linearizovaný kvadratický odpor 2·Cd·U/H, Cd = 0,01.
- Vlhkost: v nasyceném vzduchu nižší (vlhká) stabilita.
- Lámání: strmost vlny se omezí na 0,85 (kritická hodnota NH/U pro zvonový hřeben), výš jde jen zeslabená vlna.
- Mrak: vzduch vystoupal víc, než kolik chybělo do nasycení (asi 8 K/km). Možný = těsně u nasycení, pravděpodobný = s rezervou.
- Stoupání: opadání roste s výškou podle hustoty MSA, dráha sleduje náklon vlny.
- Kombinace modelů: mapu kreslí ECMWF, ALADIN a ICON-D2 jsou kontrola na hrubší síti.
- Porovnání: svislá rychlost ICON-D2 přes Open-Meteo.com (CC BY 4.0, zdarma jen pro nekomerční použití).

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
