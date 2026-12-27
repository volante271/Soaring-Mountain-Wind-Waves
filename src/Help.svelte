<p class="hh-warn">
    <b>Upozornění</b><br />
    Tento nástroj nesmí být použit jako podklad k vyhodnocení bezpečnosti jakéhokoli letu. Data i způsob výpočtu
    mohou obsahovat principiální chyby.
</p>

<details open>
    <summary>Co jsou horské vlny</summary>
    <svg viewBox="0 0 420 190" role="img" aria-label="Schéma: vítr přechází přes hřeben a za ním se vlní">
        <rect width="420" height="190" rx="4" fill="#f3f3ef" />
        <g fill="none" stroke="#4a4a46" stroke-width="1.3">
            <path d="M8 40 C90 40 110 26 150 32 S200 62 235 44 S285 26 315 40 S370 48 412 40" />
            <path d="M8 70 C90 70 105 48 145 54 S195 100 232 74 S282 50 314 72 S368 84 412 72" />
            <path d="M8 100 C85 100 100 70 140 76 S192 136 230 104 S280 78 312 104 S366 114 412 102" />
        </g>
        <path d="M8 172 C70 172 95 168 118 122 S150 92 162 128 S186 172 230 172 L412 172 L412 190 L8 190Z" fill="#6b6b66" />
        <path d="M250 50 C262 34 300 34 314 50 C300 56 264 56 250 50Z" fill="#1459d6" fill-opacity=".45" stroke="#1459d6" />
        <g fill="none" stroke="#f08a00" stroke-width="2.2">
            <path d="M262 142 a14 11 0 1 1 13 12" />
            <path d="M270 158 l5 -4 l-4 -5" />
        </g>
        <g font-size="11" fill="#191919" font-family="sans-serif">
            <text x="10" y="128">vítr →</text>
            <text x="236" y="26">vlnový mrak</text>
            <text x="294" y="146">rotor</text>
            <text x="122" y="185" fill="#fff">hřeben</text>
        </g>
    </svg>
    <p>
        Když vítr narazí na hory, musí vystoupat. Je-li vzduch stabilní, za hřebenem se vrací dolů, setrvačností
        přestřelí a začne kmitat. Vzniknou vlny, které stojí na místě, zatímco vzduch jimi proudí. Mohou sahat
        mnohem výš než samotné hory a za hřebenem se i několikrát opakovat.
    </p>
    <ul>
        <li><b>Lentikularis, vlnový mrak:</b> čočkovitý oblak na hřbetu vlny. Vítr jím profukuje, ale on stojí.</li>
        <li><b>Rotor:</b> převrácené, silně turbulentní proudění u země pod hřbetem vlny.</li>
        <li><b>Lámání vln:</b> příliš strmá vlna se převrátí a rozpadne v turbulenci, podobně jako vlna na moři.</li>
    </ul>
</details>

<details>
    <summary>Začínáme</summary>
    <ol>
        <li>Klikněte do mapy na hory. Plugin stáhne terén a data a během chvíle nakreslí vlny.</li>
        <li>Ve <b>Vývoji v čase</b> klikněte na vysoký sloupec. Tehdy má být vlna nejsilnější.</li>
        <li>Posuvníkem <b>Výška</b> zvolte, v jaké hladině chcete mapu vidět.</li>
        <li>Klikněte na zajímavé místo uvnitř oblasti. Řez po větru se přesune tam.</li>
        <li>Prohlédněte si řez: ukazuje vlnu z boku, od země do 13 km.</li>
    </ol>
    <p>Klik mimo spočtenou oblast spočítá novou. Prázdná nebo jednobarevná mapa obvykle znamená, že vlna není.</p>
</details>

<details>
    <summary>Co chci zjistit a kde to najdu</summary>
    <table>
        <tbody>
            <tr><td>Jaký tvar má vlna nad horami</td><td>Vlny: Tvar vlny, řez</td></tr>
            <tr><td>Kde vzduch stoupá a klesá</td><td>Stoupání a klesání</td></tr>
            <tr><td>Kde se mohou tvořit vlnové mraky</td><td>Vlny: Vlnové mraky, řez</td></tr>
            <tr><td>Jak se vlna mění během dne</td><td>Vývoj v čase</td></tr>
            <tr><td>Kde může být silná turbulence</td><td>Lámání vln, Rotor</td></tr>
            <tr><td>Kam až vynese stoupání z určité výšky</td><td>Létání: Kam vynese stoupání odsud</td></tr>
            <tr><td>Jak vysoko sahá použitelné stoupání</td><td>Létání: Strop vlny</td></tr>
            <tr><td>Co si o tom myslí jiný model</td><td>Jistota, Porovnat s ICON-D2</td></tr>
            <tr><td>Přesné hodnoty v jednom místě</td><td>Tabulka hodnot v bodě</td></tr>
        </tbody>
    </table>
</details>

<details>
    <summary>Vrstvy a barvy</summary>
    <ul>
        <li>
            <b>Tvar vlny:</b> o kolik metrů je vzduch ve zvolené výšce zvednutý (oranžová) nebo stlačený (fialová)
            proti průměru oblasti. Oranžové pruhy jsou hřbety, fialové údolí. Stupnice je pevná, takže se dají
            porovnávat různé dny.
        </li>
        <li>
            <b>Stoupání a klesání:</b> svislá rychlost vzduchu. Zelená stoupá, červená klesá. V režimu Vlny je stupnice
            pevná, v režimu Létání se přizpůsobuje síle vlny.
        </li>
        <li>
            <b>Vlnové mraky:</b> světle modrá znamená <i>možný</i> mrak, vzduch je těsně u nasycení. Sytě modrá
            znamená <i>pravděpodobný</i>, vlna ho zvedá s rezervou. Šedá je oblačnost nebo mlha i bez vlny.
        </li>
        <li>
            <b>Lámání vln:</b> barva udává nejnižší výšku, kde se vlna pravděpodobně láme. V ostatních vrstvách a v řezu
            je takové místo ohraničené purpurově.
        </li>
        <li><b>Rotor:</b> oranžová je silné zpomalení větru u země, tmavá možné obrácené proudění.</li>
        <li>
            <b>Kam vynese stoupání odsud:</b> barva je nadmořská výška, kam byste se ze zvolené výšky dostali. Dráha
            sleduje náklon vlny, takže vrchol může ležet i několik kilometrů vedle. Bílá linka ohraničuje místa,
            kde je cestou možný mrak.
        </li>
        <li><b>Strop vlny:</b> nejvyšší místo s dostatečným stoupáním, ať se k němu odsud dá dostat, nebo ne.</li>
    </ul>
    <p>Výšky mají stejné barvy jako mapa letadel ADS-B Exchange, takže stejná barva vždy znamená stejnou výšku.</p>
</details>

<details>
    <summary>Opadání kluzáku</summary>
    <p>
        Opadání (klesavost) je rychlost, jakou kluzák v klidném vzduchu ztrácí výšku. Udává se v m/s pro 0 m
        mezinárodní standardní atmosféry (MSA) a závisí na rychlosti letu podle rychlostní poláry.
    </p>
    <p>
        Zadané opadání platí pro 0 m MSA a je vstupní hodnotou výpočtu. S výškou a klesající hustotou vzduchu se
        opadání zvětšuje a plugin to při výpočtu zohledňuje. Z 0,8 m/s je v 6 km asi 1,1 m/s a ve 13 km asi 1,7 m/s.
    </p>
    <p>
        Zadejte opadání při rychlosti, kterou se skutečně letí. Ve vlně často fouká silněji, než je rychlost
        minimálního opadání, a skutečná hodnota je pak vyšší.
    </p>
</details>

<details>
    <summary>Jak to počítá</summary>
    <ol>
        <li><b>Terén</b> se načte v síti po 700 m, u jemného výpočtu po 350 m. Oblast má asi 130 km.</li>
        <li>
            <b>Stav vzduchu</b> (vítr, teplota, vlhkost po výškách) se vezme z pěti míst posunutých proti větru, aby
            popisoval vzduch, který na hory teprve přitéká. Výsledky se plynule propojí.
        </li>
        <li>
            <b>Vlny</b> spočítá lineární model: zjistí, jak se vychýlení vzduchu nad terénem šíří vzhůru a po větru.
            Započítá stáčení větru, tření u země i to, že v nasyceném vzduchu je stabilita nižší.
        </li>
        <li><b>Kde by se vlna lámala,</b> tam se její síla omezí a výš pokračuje jen zeslabená.</li>
        <li>
            <b>Kombinace modelů</b> kreslí mapu z ECMWF. ALADIN a ICON-D2 slouží jako kontrola, zda dávají podobně
            silnou vlnu na podobném místě. Výsledky se neprůměrují, posunuté vlny by se navzájem vyrušily.
        </li>
    </ol>
    <p>
        <b>Spočítat jemně</b> zpřesní terén, ne vstupní data o počasí. Pomůže hlavně v členitých horách. Obrázek je
        podrobnější, předpověď tím jistější není.
    </p>
</details>

<details>
    <summary>Čemu věřit a čemu ne</summary>
    <ul>
        <li><b>Spíš ano:</b> zda vlna bude, kterým směrem se táhne, přibližná délka a vývoj v čase.</li>
        <li><b>S rezervou:</b> přesná síla v m/s, výška dostupu, hranice mraků a poloha vln daleko za hřebenem.</li>
        <li><b>Málo:</b> cokoli v místech lámání, u země v úzkých údolích, na frontách a při bouřkách.</li>
        <li><b>Jistota</b> říká jen to, jak se shodují vstupní data. Všechna se mohou mýlit stejně.</li>
        <li><b>Bělavá část řezu</b> leží nad daty modelu a je jen odhad.</li>
        <li><b>Řez je svisle natažený.</b> Skutečný sklon ukáže přepínač „Skutečný poměr stran“.</li>
        <li>Výpočet nezahrnuje termiku, srážky ani brízy a nebyl ověřen měřením.</li>
    </ul>
    <p>
        Dobrou kontrolou je satelitní vrstva Windy: při dostatku vlhkosti na ní vlny bývají vidět jako rovnoběžné
        pruhy mraků.
    </p>
</details>

<details>
    <summary>Porovnání s ICON-D2</summary>
    <p>
        ICON-D2 je plný model německé meteorologické služby se sítí asi 2 km. Svislý pohyb vzduchu počítá sám, proto
        je nezávislou kontrolou. Vlny kratší než zhruba 10 km ale zachytí špatně nebo vůbec. Pokrývá střední Evropu a
        nejbližší dva dny. Po stisknutí tlačítka se poloha řezu odešle službě Open-Meteo, která data poskytuje.
    </p>
</details>

<details>
    <summary>Slovníček a zdroje</summary>
    <ul>
        <li><b>w:</b> svislá rychlost vzduchu, kladná nahoru.</li>
        <li><b>N:</b> míra stability. Čím vyšší, tím rychleji se vzduch vrací do původní výšky.</li>
        <li><b>T−Td:</b> kolik stupňů chybí vzduchu do nasycení.</li>
        <li><b>NH/U:</b> poměr výšky hor a stability k větru. Nad 1 se vlny lámou a vzduch hory obtéká.</li>
        <li><b>Sondáž:</b> svislý profil větru, teploty a vlhkosti v jednom místě.</li>
    </ul>
    <p>
        Počasí: Windy.com (ECMWF, ALADIN, ICON a další). Terén: Terrain Tiles, Mapzen, AWS Open Data. Porovnání:
        Open-Meteo.com, data DWD, licence CC BY 4.0. Barvy výšek: tar1090 / ADS-B Exchange.
    </p>
</details>

<style lang="less">
    .hh-warn { background: #9c1f28; color: #fff; padding: 10px 12px; border-radius: 4px; font-size: 13px; line-height: 1.5; margin: 0 0 12px; }
    details { border-top: 1px solid rgba(255, 255, 255, 0.18); padding: 9px 0; }
    summary { cursor: pointer; font-size: 15px; }
    p, li, td { font-size: 13px; line-height: 1.55; }
    p { margin: 8px 0; }
    ul, ol { margin: 8px 0; padding-left: 20px; }
    li { margin-bottom: 5px; }
    svg { display: block; width: 100%; max-width: 460px; margin: 10px 0; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 4px 6px 4px 0; vertical-align: top; border-bottom: 1px solid rgba(255, 255, 255, 0.1); }
</style>
