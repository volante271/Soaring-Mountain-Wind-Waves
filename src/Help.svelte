<p class="hh-warn">
    <b>Warning</b><br />
    This tool must not be used as a basis for assessing the safety of any flight. Both the data and the calculation
    method may contain fundamental errors.
</p>
<p>Tip: For the best readability, use one of the static outdoor maps or the aerial map as the basemap.</p>

<details open>
    <summary>What mountain waves are</summary>
    <svg viewBox="0 0 420 190" role="img" aria-label="Diagram: wind crosses a ridge and forms waves behind it">
        <rect width="420" height="190" rx="4" fill="#f3f3ef" />
        <g fill="none" stroke="#4a4a46" stroke-width="1.3">
            <path d="M8 40 C90 40 110 26 150 32 S200 62 235 44 S285 26 315 40 S370 48 412 40" />
            <path d="M8 70 C90 70 105 48 145 54 S195 100 232 74 S282 50 314 72 S368 84 412 72" />
            <path d="M8 100 C85 100 100 70 140 76 S192 136 230 104 S280 78 312 104 S366 114 412 102" />
        </g>
        <path d="M8 172 C70 172 95 168 118 122 S150 92 162 128 S186 172 230 172 L412 172 L412 190 L8 190Z" fill="#5a4430" />
        <path d="M250 50 C262 34 300 34 314 50 C300 56 264 56 250 50Z" fill="#1459d6" fill-opacity=".45" stroke="#1459d6" />
        <g fill="none" stroke="#000000" stroke-width="2.2">
            <path d="M262 142 a14 11 0 1 1 13 12" />
            <path d="M270 158 l5 -4 l-4 -5" />
        </g>
        <g font-size="11" fill="#191919" font-family="sans-serif">
            <text x="10" y="128">wind →</text>
            <text x="236" y="26">wave cloud</text>
            <text x="294" y="146">rotor</text>
            <text x="122" y="185" fill="#fff">ridge</text>
        </g>
    </svg>

    <p>
        When wind meets mountains, it has to rise. If the air is stable, it sinks back behind the ridge, overshoots and
        starts to oscillate. The resulting waves stand still while the air flows through them. They can reach much
        higher than the mountains themselves and may repeat several times behind the ridge.
    </p>
    <ul>
        <li><b>Lenticularis, wave cloud:</b> a lens-shaped cloud on the crest of a wave. Wind blows through it, yet it stays in place.</li>
        <li><b>Rotor:</b> overturned, severely turbulent flow near the ground below a wave crest.</li>
        <li><b>Wave breaking:</b> a wave that is too steep overturns and collapses into turbulence, much like a wave at sea.</li>
    </ul>
</details>

<details>
    <summary>Getting started</summary>
    <ol>
        <li>Click on mountains in the map. The plugin downloads terrain and weather data and draws the waves.</li>
        <li>In <b>Development over time</b>, click a high bar. That is when the wave should be strongest.</li>
        <li>Use the <b>Altitude</b> slider to choose the height shown on the map.</li>
        <li>Click an interesting place inside the pink frame. The cross-section moves there.</li>
        <li>Look at the cross-section: it shows the wave from the side, from the ground up to 13 km.</li>
    </ol>
    <p>
        A click outside the pink frame calculates a new area. If the inside of the frame is almost empty, there is no
        significant wave. In <b>Plugin opacity</b> you can set how much of the basemap shows through.
    </p>
</details>

<details>
    <summary>What I want to know and where to find it</summary>
    <table>
        <tbody>
            <tr><td>What shape the wave has above the mountains</td><td>Waves: Wave shape, cross-section</td></tr>
            <tr><td>Where the air rises and sinks</td><td>Lift and sink</td></tr>
            <tr><td>Where wave clouds may form</td><td>Waves: Wave clouds, cross-section</td></tr>
            <tr><td>How the wave changes during the day</td><td>Development over time</td></tr>
            <tr><td>Where severe turbulence is possible</td><td>Wave breaking, Rotor</td></tr>
            <tr><td>How high the lift goes from a given altitude</td><td>Flying: How high the lift takes you from here</td></tr>
            <tr><td>How high usable lift reaches</td><td>Flying: Wave ceiling</td></tr>
            <tr><td>What another model says</td><td>Confidence, Compare with ICON-D2</td></tr>
            <tr><td>Exact values at one place</td><td>Table of values at the point</td></tr>
        </tbody>
    </table>
</details>

<details>
    <summary>Layers and colours</summary>
    <ul>
        <li>
            <b>Wave shape:</b> how many metres the air at the chosen altitude is raised (orange) or lowered (purple)
            against the area average. Orange bands are crests, purple ones troughs. Less than 25 m is left uncoloured.
        </li>
        <li>
            <b>Lift and sink:</b> vertical air speed. Orange rises, grey sinks. The scale is always the same and finer for
            weak waves, so different days and places can be compared. Less than 0.3 m/s is left uncoloured.
        </li>
        <li>
            <b>Yellow and black:</b> yellow is lift above 8 m/s, black is sink above 8 m/s. Such values are rare even in high mountains. It may be
            an extreme wave, but also a model error, because the simplified calculation can exaggerate above steep terrain.
        </li>
        <li>
            <b>Wave clouds:</b> light blue is a <i>possible</i> cloud, the air is close to saturation. Strong blue is
            <i>probable</i>, the wave lifts the air well past saturation. Turquoise is cloud or fog present even without a wave.
        </li>
        <li>
            <b>Wave breaking:</b> the colour is the lowest altitude where the wave is probably breaking. In other layers and
            in the cross-section such places have a violet outline.
        </li>
        <li><b>Rotor:</b> black is a possible rotor (in the cross-section a strip along the ground), meaning reversed flow near the ground. Dark grey is a strong slowdown of the wind.</li>
        <li>
            <b>How high the lift takes you from here:</b> the colour is the altitude reached from the chosen altitude. The
            path follows the tilt of the wave, so its top may lie several kilometres away. A white outline marks places
            where cloud is possible on the way.
        </li>
        <li><b>Wave ceiling:</b> the highest place with sufficient lift, whether or not it can be reached from here.</li>
    </ul>
    <p>Altitudes use the colours of the ADS-B Exchange aircraft map, so the same colour always means the same altitude.</p>
</details>

<details>
    <summary>Glider sink rate</summary>
    <p>
        The sink rate is how fast a glider loses height in still air. It is given in m/s for 0 m of the International
        Standard Atmosphere (ISA) and depends on airspeed, as described by the speed polar.
    </p>
    <p>
        The value you set applies to 0 m ISA and is the input of the calculation. As altitude increases and air density
        falls, the sink rate grows, and the plugin accounts for that. A sink rate of 0.8 m/s becomes about 1.1 m/s at 6 km
        and about 1.7 m/s at 13 km.
    </p>
    <p>
        Set the sink rate for the airspeed actually flown. In waves the wind is often stronger than the airspeed of
        minimum sink, and the real value is then higher.
    </p>
</details>

<details>
    <summary>How it is calculated</summary>
    <ol>
        <li><b>Terrain</b> is loaded on a 700 m grid, or 350 m for the fine calculation. The pink frame is about 130 km wide.</li>
        <li>
            <b>The state of the air</b> (wind, temperature and humidity by altitude) is taken at five places shifted upwind,
            so that it describes the air that is about to reach the mountains. The results are blended smoothly.
        </li>
        <li>
            <b>Waves</b> are calculated by a linear model: it finds how the displacement of air above the terrain spreads
            upwards and downwind. It includes wind turning with height, friction near the ground and the lower stability of
            saturated air.
        </li>
        <li><b>Where the wave would break,</b> its strength is limited and only a weakened wave continues above.</li>
        <li>
            <b>The model combination</b> draws the map from ECMWF. ALADIN and ICON-D2 serve as a check of whether they give a
            similarly strong wave in a similar place. The results are not averaged, because shifted waves would cancel out.
        </li>
    </ol>
    <p>
        <b>Fine calculation</b> refines the terrain, not the weather input. It helps mainly in rugged mountains. The picture
        is more detailed, but the forecast is not more certain.
    </p>
</details>

<details>
    <summary>What to trust and what not</summary>
    <ul>
        <li><b>Rather yes:</b> whether there will be a wave, its direction, approximate wavelength and development over time.</li>
        <li><b>With caution:</b> exact strength in m/s, climb altitude, cloud limits and the position of waves far behind the ridge.</li>
        <li><b>Hardly:</b> anything where waves break, near the ground in narrow valleys, at fronts and in thunderstorms.</li>
        <li><b>Confidence</b> only says how well the input data agree. They can all be wrong in the same way.</li>
        <li><b>The whitish part of the cross-section</b> lies above the model data and is only an estimate.</li>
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
        ICON-D2 is a full model of the German weather service with a grid of about 2 km. It calculates vertical air motion
        itself, so it is an independent check. It captures waves shorter than about 10 km poorly or not at all. It covers
        central Europe and the next two days. When you press the button, the position of the cross-section is sent to
        Open-Meteo, which provides the data.
    </p>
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
        Weather: Windy.com (ECMWF, ALADIN, ICON and others). Terrain: Terrain Tiles, Mapzen, AWS Open Data. Comparison:
        Open-Meteo.com, DWD data, CC BY 4.0. Altitude colours: tar1090 / ADS-B Exchange.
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
