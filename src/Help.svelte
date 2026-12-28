<h3 class="hh-title">≋ Mountain Gravity Waves</h3>
<p class="hh-warn">
    <b>Warning</b><br />
    This tool must not be used as a basis for assessing the safety of any flight. Both the data and the calculation
    method may contain fundamental errors.
</p>
<p>Tip: For the best readability, use one of the static outdoor maps or the aerial map as the basemap.</p>

<details open>
    <summary>Getting started</summary>
    <ol>
        <li>Click on mountains in the map. The plugin downloads terrain and weather data and draws the waves.</li>
        <li>In <b>Development over time</b>, click a high bar. That is when the wave should be strongest.</li>
        <li>Use the <b>Altitude</b> slider to choose the height shown on the map.</li>
        <li>Click an interesting place inside the pink frame. The cross-section moves there.</li>
        <li>Look at the cross-section: it shows the wave from the side, from the ground up to 16 or 30 km. Point at it or tap it for details.</li>
    </ol>
    <p><b>What a click does</b></p>
    <ul>
        <li>
            <b>Inside the pink frame</b> only the black line and the cross-section move. The waves on the map stay exactly
            the same, nothing is calculated again.
        </li>
        <li>
            <b>Outside the frame</b> everything is calculated again for a new area: new terrain, new weather data from other
            places and a new ridge height. The result can therefore differ even a short distance away, mainly when the wind
            changes across the region or when higher mountains enter the frame.
        </li>
    </ul>
    <p>If the inside of the frame is almost empty, there is no significant wave at the chosen time and altitude.</p>

    <p><b>Short waves or long waves</b></p>
    <p>
        <b>Short waves</b> is the normal setting. It shows an area of about 130 × 130 km in fine detail and suits most
        mountains, such as the Alps, the Giant Mountains or the Scottish Highlands.
    </p>
    <p>
        <b>Long waves</b> shows about 390 × 390 km in less detail. Use it for very large ranges, such as the Andes, where
        one wave can be more than 100 km long and would not fit into the normal area.
    </p>
    <p>
        <b>Why not both at once?</b> A large area needs a coarser grid, otherwise the calculation would take too long and
        could run out of memory. A coarse grid cannot capture waves shorter than about 10 km, and a small area cannot hold
        the long ones. Each setting therefore shows a different part of the same reality.
    </p>
    <p>
        <b>What is different in the calculation?</b> Both settings include gravity, which pulls raised air back down and so
        creates the wave. Long waves also include the rotation of the Earth: air takes hours to pass through them, long
        enough for the rotation to change their shape. They also use weather data from 9 places instead of 5, because the
        wind can vary a lot over such a distance.
    </p>
    <p>
        Switching to Long waves also turns on <b>Extend height to 30 km</b>, because long waves often reach the
        stratosphere. You can turn it off for a faster calculation.
    </p>
</details>

<details>
    <summary>What mountain gravity waves are</summary>
    <svg viewBox="0 0 420 190" role="img" aria-label="Diagram: wind crosses a ridge and forms waves behind it">
        <rect width="420" height="190" rx="4" fill="#f3f3ef" />
        <g fill="none" stroke="#4a4a46" stroke-width="1.3">
            <path d="M8 40 C90 40 110 26 150 32 S200 62 235 44 S285 26 315 40 S370 48 412 40" />
            <path d="M8 70 C90 70 105 48 145 54 S195 100 232 74 S282 50 314 72 S368 84 412 72" />
            <path d="M8 100 C85 100 100 70 140 76 S192 136 230 104 S280 78 312 104 S366 114 412 102" />
        </g>
        <path d="M8 172 C70 172 95 168 118 122 S150 92 162 128 S186 172 230 172 L412 172 L412 190 L8 190Z" fill="#5a4430" />
        <path d="M250 50 C262 34 300 34 314 50 C300 56 264 56 250 50Z" fill="#1459d6" fill-opacity=".45" stroke="#1459d6" />
        <g font-size="11" fill="#191919" font-family="sans-serif">
            <text x="10" y="128">wind →</text>
            <text x="236" y="26">wave cloud</text>
            <text x="122" y="185" fill="#fff">ridge</text>
        </g>
    </svg>

    <p>
        When wind meets mountains, it has to rise. Rising air cools, so in stable conditions it becomes colder and heavier
        than the air around it. Gravity pulls it back down behind the ridge, it overshoots, is pushed up again and starts to
        oscillate. The resulting waves stand still while the air flows through them. They can reach much higher than the
        mountains themselves and may repeat several times behind the ridge.
    </p>
    <p>
        Stronger wind makes the waves longer, more stable air makes them shorter. In unstable air no wave forms, the raised
        air simply keeps rising.
    </p>
    <p>
        They are called gravity waves because gravity pulls the raised air back. They have nothing in common with the
        gravitational waves from space.
    </p>
    <ul>
        <li><b>Lenticular cloud:</b> a lens-shaped cloud on the crest of a wave. Wind blows through it, yet it stays in place.</li>
        <li><b>Cap cloud:</b> a cloud lying on the ridge like a cap. Seen from the valley behind the mountains it looks like a wall, the föhn wall.</li>
        <li><b>Nacreous cloud:</b> a rare, mother-of-pearl coloured ice cloud 15 to 30 km high. It needs about −85 °C, so it occurs mainly in winter at high latitudes.</li>
        <li><b>Wave breaking:</b> a wave that is too steep overturns, much like a wave at sea. Above that it continues weaker.</li>
    </ul>
</details>

<details>
    <summary>What I want to know and where to find it</summary>
    <table>
        <tbody>
            <tr><td>How high the wave reaches</td><td>Wave top, thick line in the cross-section</td></tr>
            <tr><td>What shape the wave has above the mountains</td><td>Wave shape, cross-section</td></tr>
            <tr><td>How fast the air rises and sinks</td><td>Rising and sinking air, cross-section</td></tr>
            <tr><td>Where wave clouds may form</td><td>Show wave clouds</td></tr>
            <tr><td>How the wave changes during the day</td><td>Development over time</td></tr>
            <tr><td>Where the wave overturns</td><td>Wave breaking</td></tr>
            <tr><td>What another model says</td><td>Confidence, Compare with ICON-D2</td></tr>
            <tr><td>Exact values at one place</td><td>Table of values at the point</td></tr>
            <tr><td>Which calculation is on the map</td><td>The line starting with Shown</td></tr>
        </tbody>
    </table>
</details>

<details>
    <summary>Layers and colours</summary>
    <ul>
        <li>
            <b>Wave top:</b> the colour is the highest altitude where the wave still moves the air up and down by at least
            150 m. The coloured stripes show where the air rises at the chosen altitude, grey where it sinks. The colour says
            nothing about how strong the wave is. Colours can change within a few kilometres. Read them as an approximate
            height, not an exact one. More in the chapter How the wave top is determined.
        </li>
        <li>
            <b>Colours of altitude:</b> up to 15.5 km they follow the ADS-B Exchange aircraft map, from orange near the ground
            through green, blue and violet to red. Above that, the darker the red, the higher the wave. One colour always
            means the same altitude.
        </li>
        <li>
            <b>Wave shape:</b> how many metres the air at the chosen altitude is raised (orange) or lowered (purple)
            against the area average. Orange bands are crests, purple ones troughs. The scale is finer for weak waves. Less than 25 m is left uncoloured.
        </li>
        <li>
            <b>Rising and sinking air:</b> vertical air speed. Orange rises, grey sinks. The scale is always the same and finer for
            weak waves, so different days and places can be compared. Less than 0.3 m/s is left uncoloured.
        </li>
        <li>
            <b>Yellow and black:</b> yellow is air rising faster than 8 m/s, black is air sinking faster than 8 m/s. Such values are rare even in high mountains. It may be
            an extreme wave, but also a model error, because the simplified calculation can exaggerate above steep terrain.
        </li>
        <li>
            <b>Wave breaking:</b> the colour is the lowest altitude where the wave is probably breaking. In other layers and
            in the cross-section such places have a violet outline.
        </li>
        <li>
            <b>Clouds:</b> blue is a cap cloud or a lenticular cloud, pink a nacreous cloud. A stronger blue means a more
            probable cloud. On the map the outlines show cloud at any altitude above the place, the cross-section shows how
            high it is and names it. Only wave clouds are shown. The sky may still be overcast with other clouds.
        </li>
    </ul>
</details>

<details>
    <summary>How the wave top is determined</summary>
    <p>
        There is no single agreed definition of the top of a mountain wave. Researchers who follow waves into the stratosphere
        often measure the flow of energy upwards, but short waves carry almost none. Weather services mostly give
        vertical speed at chosen altitudes. This plugin uses the <b>displacement of the air</b>, which works for short and long
        waves alike and is directly related to clouds.
    </p>
    <p>
        <b>The rule:</b> the wave top is the highest altitude where the wave still raises and lowers the air by at least 150 m
        from its resting height. It is half of the height difference between a trough and a crest. The wave has
        to be continuous: if the air is almost still in a layer more than 2 km thick, the wave ends there, even if another
        wave appears higher up.
    </p>
    <p>
        <b>Breaking layer:</b> when the wave overturns in a wide layer well above the ridges and loses at least a third of its strength
        there, the wave top is in that layer. The air above may still sway, but only as a weak rest of the wave. Small
        patches of breaking and breaking just above the ridges do not lower the top. Such layers often lie just above the
        <b>tropopause</b>, the boundary between the weather layer and the stratosphere, where the wind weakens and the air is more stable.
    </p>
    <p>
        <b>One smooth line:</b> the top belongs to the whole wave, not to each rising stripe, so it is smoothed over several
        kilometres and drawn through rising and sinking air alike. Point at the line in the cross-section, or tap it, to
        see its height and why it is there.
    </p>
    <p>
        <b>Why 150 m?</b> Air has to rise by about 125 m for every degree it is short of saturation. A lift of 150 m is
        therefore enough for a lenticular cloud where about 1.2 °C is missing. It is a chosen limit with a clear meaning,
        not a law of nature. The wave top never lies below a lenticular or nacreous cloud calculated by the plugin.
    </p>
    <p><b>Why the wave ends there</b> is written in What it means:</p>
    <ul>
        <li><b>The wave weakens gradually:</b> typical of waves trapped under stronger wind. They fade with height and have no sharp end.</li>
        <li><b>The wave ends in a breaking layer:</b> it overturns in a wide layer and only a weak rest continues above.</li>
        <li><b>The wave breaks here:</b> it became too steep and overturned in places near its top.</li>
        <li><b>Raised to the top of the wave cloud:</b> the air moves less than 150 m, but it is enough for a cloud.</li>
        <li><b>The wind drops or turns here:</b> a wave needs wind across the mountains. Where it stops, the wave cannot continue.</li>
        <li><b>16 km or higher:</b> the calculation ends there and the real top is not known. Try Extend height to 30 km.</li>
    </ul>
    <p>Where the wave does not move the air by 150 m at any altitude, no wave top is shown.</p>
</details>

<details>
    <summary>The black line, the arrows and the pink frame</summary>
    <ul>
        <li>
            <b>The black dashed line</b> shows where the cross-section is cut. It runs through the chosen point along the wind
            that meets the ridges. That is the mean wind from about two thirds of the mountain height to 500 m above the
            ridges. The arrows show where the air flows.
        </li>
        <li>
            <b>Below ridge height nothing is drawn.</b> Flow near the ground depends on details this calculation cannot
            capture, and it says little about the wave itself. The altitude slider starts at ridge height too.
        </li>
        <li>
            <b>The pink frame</b> shows about 130 × 130 km. The calculation itself covers about 180 × 180 km, but its outer 25 km
            are distorted by the edge, so they are not shown. For long waves everything is three times larger.
        </li>
        <li>
            <b>Waves from outside are missing.</b> Mountains beyond the calculated area do not exist for the plugin. If a large
            range lies just outside, its waves would reach the frame in reality, but not here. Click closer to it.
        </li>
    </ul>
</details>

<details>
    <summary>How it is calculated</summary>
    <ol>
        <li><b>Terrain</b> is loaded on a 700 m grid, or 350 m for the finer calculation. Long waves use 2.1 km, or 1 km.</li>
        <li>
            <b>The state of the air</b> (wind, temperature and humidity by altitude) is taken at five places shifted upwind,
            so that it describes the air that is about to reach the mountains. The results are blended smoothly, places on the
            upwind side count more.
        </li>
        <li>
            <b>Stagnant valley air:</b> weak wind in a stable valley does not have enough energy to climb over the ridges. The
            plugin estimates how deep this air is and lets the wind flow only over the upper part of the mountains.
        </li>
        <li>
            <b>Waves</b> are calculated by a linear model: it finds how the displacement of air above the terrain spreads
            upwards and downwind. It includes wind turning with height, friction near the ground, stronger in rugged
            mountains and weaker over plains, and the lower stability of air in cloud, but only for the part of each
            oscillation during which the air really is saturated.
        </li>
        <li><b>Where the wave would break,</b> its strength is limited and only a weakened wave continues above.</li>
        <li>
            <b>Above about 13 km</b> the data continue with the American GFS model from Open-Meteo. The normal calculation
            reaches 16 km, the extended one 30 km. If these data are not available, it ends at 13 km. Models do not know the
            humidity there, so a typical value is used to find nacreous clouds. Waves grow in the thin air, and the simplified
            calculation is less reliable there.
        </li>
    </ol>
    <p>
        <b>The automatic model</b> uses ICON-D2, which has the finest terrain. It covers central Europe and about two days
        ahead. Elsewhere and for later times the plugin switches to ECMWF by itself. The line starting with Shown always says which one
        was used. ECMWF and ALADIN then serve as a check. The results are not averaged, because shifted waves would cancel out.
    </p>
    <p>
        <b>The finer calculation</b> uses a grid twice as fine and input data from 9 places. The finer terrain helps mainly in
        rugged mountains. The additional places help when wind or temperature change across the area, for example near a
        front. In a uniform flow the result hardly changes. It stays on the map until you change the place, time, model or
        size. The picture is more detailed, but the forecast is not necessarily more certain.
    </p>
</details>

<details>
    <summary>What to trust and what not</summary>
    <ul>
        <li><b>Rather yes:</b> whether there will be a wave, its direction, approximate wavelength and development over time.</li>
        <li><b>With caution:</b> exact strength in m/s, wave top, cloud limits and the position of waves far behind the ridge.</li>
        <li>
            <b>Hardly:</b> anything where waves break, at fronts and in thunderstorms.
        </li>
        <li><b>Confidence</b> only says how well the input data agree. They can all be wrong in the same way.</li>
        <li><b>The whitish top of the cross-section</b> lies above the input data and is only an estimate.</li>
        <li><b>The cross-section is stretched vertically.</b> The True aspect ratio switch shows the real slope.</li>
        <li>Thermals, precipitation and local breezes are not included, and the results have not been verified against measurements.</li>
    </ul>
    <p>
        The Windy satellite layer is a good check: with enough humidity, waves are often visible there as parallel bands of
        cloud.
    </p>
</details>

<details>
    <summary>Comparison with ICON-D2</summary>
    <p>
        ICON-D2 is a full model of the German weather service with a grid of about 2 km. It calculates vertical air motion and
        the air in valleys itself. It captures waves shorter than about 10 km poorly or not at all. It covers
        central Europe and the next two days. When you press the button, the position of the cross-section is sent to
        Open-Meteo, which provides the data.
    </p>
    <p>
        If the line starting with Shown says ICON-D2, both pictures come from the same input data. The comparison then checks only
        the way the wave is calculated, not the weather itself. The independent check is in Confidence.
    </p>
    <p>
        If the two pictures differ while the wind in the valleys is weak, the cause may be the still air in the valleys, whose
        depth this plugin only estimates.
    </p>
    <p>In convective weather, ICON-D2 also shows updraughts in showers and thunderstorms, which are not waves.</p>
</details>

<details>
    <summary>Glossary and sources</summary>
    <ul>
        <li><b>w:</b> vertical air speed, positive upwards.</li>
        <li><b>N:</b> a measure of stability. The higher it is, the faster air returns to its original height.</li>
        <li><b>T−Td:</b> how many degrees the air is from saturation.</li>
        <li><b>NH/U:</b> mountain height and stability relative to wind. Above 1, waves break and air flows around the mountains.</li>
        <li><b>Sounding:</b> a vertical profile of wind, temperature and humidity at one place.</li>
        <li><b>AMSL:</b> above mean sea level.</li>
    </ul>
    <p>
        Weather: Windy.com (ICON-D2, ECMWF, ALADIN and others). Above 13 km: NOAA GFS via Open-Meteo.com. Comparison:
        DWD ICON-D2 via Open-Meteo.com, CC BY 4.0. Terrain: Terrain Tiles, Mapzen, AWS Open Data. Altitude colours: tar1090 /
        ADS-B Exchange, extended.
    </p>
</details>

<style lang="less">
    .hh-title { font-size: 17px; margin: 4px 0 10px; }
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
