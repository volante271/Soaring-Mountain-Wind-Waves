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

- Terén: Terrain Tiles (Mapzen, AWS Open Data), síť 256 × 256 po 700 m, zobrazuje se vnitřních asi 130 km.
- Atmosféra: jedna sondáž 50 km proti větru od středu oblasti.
- Vlny: 3D lineární nehydrostatický model se stáčením větru a proměnnou stabilitou, řešený Fourierovou metodou.
  Výsledek se převádí podél proudnic na skutečné výšky.
- Mrak: vzduch vystoupal víc, než kolik chybělo do nasycení (asi 8 K/km).
- Rotor: zpomalení větru u země za vyšším terénem, nad 100 % obrácené proudění.

## Omezení

- Lineární model nezná lámání vln a blokování. Při NH/U > 1 rychlosti spíš přehání.
- Jedna sondáž platí pro celou oblast. Fronty ani změny počasí uvnitř oblasti nevidí.
- Nezahrnuje termiku, srážky, vlhkou stabilitu, tření u země ani brízy.
- Není to letecká předpověď.

## Kde co je

| Soubor | Obsah |
|---|---|
| `src/solver.ts` | vlnový model |
| `src/profile.ts` | sondáž → svislý profil |
| `src/terrain.ts` | terén a souřadnice |
| `src/analysis.ts` | dostup, strop, řez, rotor, mraky |
| `src/render.ts`, `src/kml.ts` | mapa, řez, export |
| `src/plugin.svelte` | rozhraní |
