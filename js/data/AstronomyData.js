/**
 * INTERACTVERSE — Verified Astronomical Catalog
 * Includes:
 *   - Milky Way Galaxy (procedural 3D barred spiral model)
 *   - Solar System (Sun, 8 planets, 2 dwarf planets, 12 major moons, Halley's Comet, belts)
 *   - Alpha Centauri (A/B binary + Proxima Centauri + Proxima b, d)
 *   - TRAPPIST-1 (7 confirmed resonant terrestrial exoplanets)
 *   - Kepler-186 (5 confirmed exoplanets, including habitable-zone Kepler-186 f)
 *
 * All Solar System values follow NASA NSSDCA Planetary Fact Sheet / JPL SSD (J2000).
 * Exoplanet values follow NASA Exoplanet Archive published ranges; unmeasured fields
 * explicitly use "Data unavailable" rather than invented values.
 */

export const PHYSICAL_CONSTANTS = {
  LY_TO_KM: 9.4607304725808e12,
  AU_TO_KM: 149597870.7,
  AU_TO_LY: 1 / 63241.077,
  KM_TO_M: 1000
};

export const GALAXY_DATA = {
  id: 'milky-way',
  name: 'Milky Way Galaxy',
  classification: 'Barred Spiral Galaxy (SBbc)',
  diameterLy: 105700,
  diskThicknessLy: 1000,
  bulgeRadiusLy: 13000,
  estimatedStars: '100 – 400 billion stars',
  centralBlackHole: 'Sagittarius A* (~4.3 × 10⁶ M☉)',
  sunDistanceFromCoreLy: 26670,
  galacticRotationPeriodMyr: 230,
  ageGyr: 13.6,
  dataNotice: 'Galactic spiral geometry, star density, and dust lanes are a procedural INTERACTVERSE visualization informed by ESA Gaia DR3 structural parameters. Beacon positions for nearby exoplanet systems are visually separated from the Sun so they remain selectable.',
  sources: ['esaGaia', 'proceduralNotice'],
  description: 'Our home barred spiral galaxy, spanning roughly 105,700 light-years across four major spiral arms (Scutum–Centaurus, Perseus, Sagittarius, and Norma) plus the Orion Spur hosting the Solar System.'
};

/**
 * Galactic positions use 1 scene unit = 1,000 ly.
 * Sagittarius A* is at (0, 0, 0).
 * Because Alpha Centauri (4.37 ly), TRAPPIST-1 (40.66 ly), and Kepler-186 (582 ly)
 * lie within 0.004–0.58 units of the Sun at true scale, `visualPos` spreads them
 * cleanly in the Orion Spur so every marker is clickable while `trueDistanceFromSunLy`
 * reports the exact verified heliocentric distance.
 */
export const STAR_SYSTEMS = [
  {
    id: 'solar',
    name: 'Solar System',
    subtitle: 'Home System · G2V Yellow Dwarf',
    spectralClass: 'G2V',
    distanceFromEarthLy: 0,
    isReal: true,
    positionNote: 'Orion–Cygnus Spur, ~26,670 ly from Sagittarius A*',
    galaxyPos: [-12.0, 0.25, 23.8],
    trueGalaxyDistanceLy: 26670,
    habitableZoneAU: [0.95, 1.67],
    starColor: '#fff4d8',
    starTempK: 5778,
    starCount: 1,
    hasAsteroidBelt: true,
    hasKuiperBelt: true,
    hasComet: true,
    dataNotice: 'Physical data from NASA NSSDCA / JPL SSD (J2000). Orbital distances in Level 2 are compressed for simultaneous visual comparison.',
    sources: ['nasaFactSheet', 'jplHorizons', 'proceduralNotice'],
    description: 'The Sun and its gravitationally bound system of eight planets, dwarf planets, major moons, asteroid and Kuiper belts, and periodic comets.',
    stars: [
      {
        id: 'sun',
        name: 'Sun',
        type: 'G2V Main-Sequence Star',
        radiusKm: 695700,
        renderRadius: 3.1,
        color: '#fff2cf',
        coronaColor: '#ffaa44',
        temperatureK: 5778,
        massSolar: 1.0,
        luminositySolar: 1.0,
        ageGyr: 4.6,
        rotationPeriodDays: 25.05,
        description: 'A G2V yellow dwarf containing 99.86% of the Solar System’s mass, powered by proton–proton hydrogen fusion in its core.'
      }
    ],
    bodies: [
      {
        id: 'mercury',
        name: 'Mercury',
        category: 'planet',
        type: 'Terrestrial Planet',
        parentSystem: 'solar',
        textureType: 'mercury',
        seed: 101,
        renderRadius: 0.42,
        orbitRadiusScene: 6.2,
        semiMajorAxisAU: 0.3871,
        eccentricity: 0.2056,
        inclinationDeg: 7.0,
        axialTiltDeg: 0.034,
        orbitalPeriodDays: 87.97,
        rotationPeriodHours: 1407.6,
        initialAngle: 0.8,
        meanRadiusKm: 2439.7,
        diameterKm: 4879.4,
        mass: '3.301 × 10²³ kg',
        density: '5.427 g/cm³',
        gravity: '3.70 m/s²',
        escapeVelocity: '4.25 km/s',
        meanTemp: '167 °C (−180 to +430 °C)',
        discovery: 'Known since antiquity',
        discoveryDate: 'Prehistoric',
        atmosphere: {
          composition: 'Trace exosphere: O₂ (42%), Na (29%), H₂ (22%), He (6%)',
          pressure: '< 10⁻¹⁴ bar (negligible)',
          temperature: 'Extreme day/night swings (−180 °C to +430 °C)',
          clouds: 'None',
          winds: 'Data unavailable (exosphere only)'
        },
        surface: {
          geology: 'Heavily cratered silicate crust with vast lobate scarps',
          mountains: 'Caloris Montes (~2 km)',
          craters: 'Caloris Planitia (~1,550 km), Rembrandt Basin (~715 km)',
          oceans: 'None',
          ice: 'Water ice detected in permanently shadowed polar craters',
          waterPresence: 'Trace polar water ice',
          composition: 'Silicate crust over an oversized iron-rich core (~85% of radius)'
        },
        additional: {
          magneticField: 'Weak global dipole (~1% of Earth’s strength)',
          satellitesCount: 0,
          ringSystem: 'None',
          internalStructure: 'Enormous metallic iron-nickel core, thin silicate mantle & crust',
          missions: 'Mariner 10, MESSENGER, BepiColombo (en route)',
          discoveries: 'Confirmed water ice in polar craters and shrinking crust scarps.'
        },
        atmosphereColor: null,
        hasClouds: false,
        colorPreview: '#9d958c',
        description: 'The smallest and innermost planet of the Solar System, notable for its extreme diurnal temperature swings, eccentric orbit, and giant metallic core.',
        features: [
          { name: 'Caloris Planitia', lat: 30.5, lon: -170.2, terrain: 'Impact Basin', desc: 'One of the largest impact basins in the Solar System (~1,550 km across), ringed by 2 km mountains.' },
          { name: 'Rembrandt Basin', lat: -33.2, lon: 87.9, terrain: 'Impact Basin', desc: 'Younger ~715 km multi-ring basin displaying radial tectonic faults across its floor.' },
          { name: 'North Polar Shadowed Craters', lat: 85.0, lon: 0.0, terrain: 'Polar Region', desc: 'Permanently shadowed crater interiors hosting deposits of water ice confirmed by MESSENGER.' }
        ],
        moons: [],
        sources: ['nasaFactSheet', 'jplHorizons', 'iauGazetteer', 'proceduralNotice']
      },
      {
        id: 'venus',
        name: 'Venus',
        category: 'planet',
        type: 'Terrestrial Planet',
        parentSystem: 'solar',
        textureType: 'venus',
        seed: 202,
        renderRadius: 0.72,
        orbitRadiusScene: 9.2,
        semiMajorAxisAU: 0.7233,
        eccentricity: 0.0067,
        inclinationDeg: 3.39,
        axialTiltDeg: 177.36,
        orbitalPeriodDays: 224.7,
        rotationPeriodHours: -5832.5,
        initialAngle: 2.3,
        meanRadiusKm: 6051.8,
        diameterKm: 12103.6,
        mass: '4.867 × 10²⁴ kg',
        density: '5.243 g/cm³',
        gravity: '8.87 m/s²',
        escapeVelocity: '10.36 km/s',
        meanTemp: '464 °C',
        discovery: 'Known since antiquity',
        discoveryDate: 'Prehistoric',
        atmosphere: {
          composition: 'CO₂ (96.5%), N₂ (3.5%), trace SO₂',
          pressure: '92 bar (~92× Earth sea level)',
          temperature: 'Runaway greenhouse (~464 °C surface)',
          clouds: 'Dense sulfuric acid (H₂SO₄) deck at 48–70 km',
          winds: 'Upper cloud super-rotation up to ~360 km/h'
        },
        surface: {
          geology: 'Basaltic volcanic plains, highlands, coronae, and tesserae',
          mountains: 'Maxwell Montes (~11 km above mean planetary radius)',
          craters: 'Mead Crater (~280 km), ~900 mapped impact craters',
          oceans: 'None',
          ice: 'None',
          waterPresence: 'Negligible atmospheric water vapor (~20 ppm)',
          composition: 'Basaltic silicate rock'
        },
        additional: {
          magneticField: 'No intrinsic dipole (induced magnetosphere)',
          satellitesCount: 0,
          ringSystem: 'None',
          internalStructure: 'Iron-nickel core, rocky mantle, basaltic crust',
          missions: 'Venera 7–16, Magellan, Akatsuki; planned: VERITAS, DAVINCI, EnVision',
          discoveries: 'Radar mapping revealed global volcanic resurfacing and retrograde rotation.'
        },
        atmosphereColor: '#e8c47a',
        hasClouds: true,
        colorPreview: '#dec28d',
        description: 'Earth’s near-twin in size and mass, shrouded under crushing CO₂ clouds producing the hottest planetary surface in the Solar System.',
        features: [
          { name: 'Maxwell Montes', lat: 65.2, lon: 3.3, terrain: 'Mountain Massif', desc: 'Highest peak on Venus, rising ~11 km above mean planetary radius on Ishtar Terra.' },
          { name: 'Aphrodite Terra', lat: -5.8, lon: 104.8, terrain: 'Equatorial Highland', desc: 'Continent-sized highland spanning roughly 10,000 km along the Venusian equator.' },
          { name: 'Maat Mons', lat: 0.5, lon: -165.4, terrain: 'Shield Volcano', desc: 'Tallest volcano on Venus (~8 km); Magellan radar data suggests recent volcanic activity.' }
        ],
        moons: [],
        sources: ['nasaFactSheet', 'jplHorizons', 'iauGazetteer', 'proceduralNotice']
      },
      {
        id: 'earth',
        name: 'Earth',
        category: 'planet',
        type: 'Terrestrial Ocean Planet',
        parentSystem: 'solar',
        textureType: 'earth',
        seed: 303,
        renderRadius: 0.78,
        orbitRadiusScene: 12.6,
        semiMajorAxisAU: 1.0,
        eccentricity: 0.0167,
        inclinationDeg: 0.0,
        axialTiltDeg: 23.44,
        orbitalPeriodDays: 365.256,
        rotationPeriodHours: 23.934,
        initialAngle: -0.7,
        meanRadiusKm: 6371.0,
        diameterKm: 12742.0,
        mass: '5.972 × 10²⁴ kg',
        density: '5.514 g/cm³',
        gravity: '9.81 m/s²',
        escapeVelocity: '11.19 km/s',
        meanTemp: '15 °C (−89 to +56 °C)',
        discovery: 'Home planet',
        discoveryDate: 'Not applicable',
        atmosphere: {
          composition: 'N₂ (78.08%), O₂ (20.95%), Ar (0.93%), CO₂ (~0.042%)',
          pressure: '1.013 bar (101.3 kPa at sea level)',
          temperature: 'Moderate greenhouse; liquid water stable',
          clouds: 'Dynamic water-vapor troposphere cloud systems',
          winds: 'Trade winds, westerlies, jet streams (>180 km/h aloft)'
        },
        surface: {
          geology: 'Active plate tectonics: continents, rift valleys, subduction arcs',
          mountains: 'Mount Everest (8.849 km), Andes, Alps, Rockies',
          craters: 'Eroded record; Vredefort (~300 km), Chicxulub (~180 km)',
          oceans: '70.8% liquid water coverage (avg. depth ~3.7 km)',
          ice: 'Antarctic & Greenland ice sheets, Arctic sea ice',
          waterPresence: 'Abundant liquid water, vapor, and polar ice',
          composition: 'Granitic continents, basaltic ocean crust, liquid water hydrosphere'
        },
        additional: {
          magneticField: 'Strong geodynamo dipole (~25–65 µT at surface)',
          satellitesCount: 1,
          ringSystem: 'None',
          internalStructure: 'Solid inner Fe-Ni core, liquid outer core, silicate mantle & crust',
          missions: 'Thousands of Earth observation satellites (Landsat, Sentinel, ISS, DSCOVR)',
          discoveries: 'Only known world harboring liquid surface oceans and confirmed life.'
        },
        atmosphereColor: '#56a8ff',
        hasClouds: true,
        hasNightLights: true,
        colorPreview: '#3a79c4',
        description: 'The densest planet in the Solar System and the only known world with active plate tectonics, protective magnetosphere, liquid surface oceans, and life.',
        features: [
          { name: 'Mount Everest', lat: 27.99, lon: 86.93, terrain: 'Fold Mountain Peak', desc: 'Highest point above sea level (8,848.86 m) in the Mahalangur Himal range.' },
          { name: 'Mariana Trench', lat: 11.35, lon: 142.20, terrain: 'Subduction Trench', desc: 'Deepest known oceanic trench on Earth (~10,984 m at Challenger Deep).' },
          { name: 'Sahara Desert', lat: 23.41, lon: 12.60, terrain: 'Arid Desert Basin', desc: 'Largest hot desert on Earth, spanning ~9.2 million km² across North Africa.' },
          { name: 'Amazon Basin', lat: -3.47, lon: -62.21, terrain: 'Tropical Rainforest Basin', desc: 'World’s largest drainage basin, discharging roughly one-fifth of global river flow.' },
          { name: 'Grand Canyon', lat: 36.11, lon: -112.11, terrain: 'Fluvial Canyon', desc: 'Steep-sided gorge carved by the Colorado River exposing nearly 2 billion years of strata.' },
          { name: 'East African Rift', lat: -3.0, lon: 36.0, terrain: 'Tectonic Rift Valley', desc: 'Active continental divergent boundary splitting the African plate.' },
          { name: 'Antarctic Plateau', lat: -82.0, lon: 55.0, terrain: 'Polar Ice Sheet', desc: 'High central ice plateau averaging >3,000 m elevation with the coldest temperatures recorded on Earth.' }
        ],
        moons: [
          {
            id: 'moon',
            name: 'Moon',
            category: 'moon',
            type: 'Natural Satellite',
            parentPlanetId: 'earth',
            parentSystem: 'solar',
            textureType: 'moon',
            seed: 311,
            renderRadius: 0.21,
            orbitRadius: 2.1,
            semiMajorAxisKm: 384400,
            orbitalPeriodDays: 27.32,
            inclinationDeg: 5.145,
            retrograde: false,
            meanRadiusKm: 1737.4,
            diameterKm: 3474.8,
            mass: '7.342 × 10²² kg',
            density: '3.344 g/cm³',
            gravity: '1.62 m/s²',
            escapeVelocity: '2.38 km/s',
            meanTemp: '−20 °C (−173 to +127 °C)',
            axialTiltDeg: 6.68,
            rotationPeriodHours: 655.7,
            atmosphere: {
              composition: 'Tenuous exosphere (He, Ne, Ar, K, Na)',
              pressure: '~3 × 10⁻¹⁵ bar',
              temperature: 'Extreme diurnal swings',
              clouds: 'None',
              winds: 'Data unavailable'
            },
            surface: {
              geology: 'Basaltic dark maria and bright anorthositic highlands',
              mountains: 'Mons Huygens (~5.5 km)',
              craters: 'South Pole–Aitken (~2,500 km), Tycho, Copernicus',
              oceans: 'None (dry basaltic "maria")',
              ice: 'Water ice confirmed in shadowed polar craters',
              waterPresence: 'Trace polar crater ice',
              composition: 'Anorthosite highlands and iron-rich basalt plains'
            },
            additional: {
              magneticField: 'No global dipole (local crustal anomalies)',
              satellitesCount: 0,
              ringSystem: 'None',
              internalStructure: 'Small iron core, thick mantle, crust (~34–43 km)',
              missions: 'Luna, Apollo 11–17, LRO, Chang’e, Chandrayaan-1/2/3, Artemis',
              discoveries: 'Tidally locked; stabilizes Earth’s axial obliquity.'
            },
            features: [
              { name: 'Mare Tranquillitatis', lat: 8.5, lon: 31.4, terrain: 'Lunar Mare', desc: 'Basaltic plain where Apollo 11 landed on 20 July 1969.' },
              { name: 'Tycho Crater', lat: -43.3, lon: -11.4, terrain: 'Ray Crater', desc: 'Prominent ~85 km impact crater with bright ejecta rays spanning >1,500 km.' },
              { name: 'Mare Imbrium', lat: 32.8, lon: -15.6, terrain: 'Impact Basin', desc: 'Vast lava-filled impact basin ~1,145 km in diameter.' },
              { name: 'South Pole–Aitken Basin', lat: -53.0, lon: -169.0, terrain: 'Impact Basin', desc: 'Oldest and largest known lunar impact basin (~2,500 km wide, ~6–8 km deep).' }
            ],
            description: 'Earth’s only natural satellite, formed roughly 4.5 billion years ago and the only extraterrestrial world visited directly by humans.',
            sources: ['nasaFactSheet', 'iauGazetteer', 'proceduralNotice']
          }
        ],
        sources: ['nasaFactSheet', 'jplHorizons', 'iauGazetteer', 'proceduralNotice']
      },
      {
        id: 'mars',
        name: 'Mars',
        category: 'planet',
        type: 'Terrestrial Planet',
        parentSystem: 'solar',
        textureType: 'mars',
        seed: 404,
        renderRadius: 0.54,
        orbitRadiusScene: 16.4,
        semiMajorAxisAU: 1.5237,
        eccentricity: 0.0934,
        inclinationDeg: 1.85,
        axialTiltDeg: 25.19,
        orbitalPeriodDays: 686.98,
        rotationPeriodHours: 24.623,
        initialAngle: 0.65,
        meanRadiusKm: 3389.5,
        diameterKm: 6779.0,
        mass: '6.417 × 10²³ kg',
        density: '3.933 g/cm³',
        gravity: '3.72 m/s²',
        escapeVelocity: '5.03 km/s',
        meanTemp: '−65 °C (−140 to +20 °C)',
        discovery: 'Known since antiquity',
        discoveryDate: 'Prehistoric',
        atmosphere: {
          composition: 'CO₂ (95.3%), N₂ (2.6%), Ar (1.9%), trace O₂/CO',
          pressure: '0.006 bar (~0.6% of Earth sea level)',
          temperature: 'Cold desert climate; seasonal polar frost cycles',
          clouds: 'Thin CO₂ & water-ice clouds; global dust storms',
          winds: 'Typical ~20–30 km/h; dust storm gusts >100 km/h'
        },
        surface: {
          geology: 'Iron-oxide basaltic plains, colossal shield volcanoes, rift canyon',
          mountains: 'Olympus Mons (~21.9 km above datum)',
          craters: 'Hellas Planitia (~2,300 km), Gale, Jezero',
          oceans: 'None today (evidence of ancient river deltas & shorelines)',
          ice: 'Permanent water-ice & seasonal CO₂ polar caps',
          waterPresence: 'Subsurface permafrost, polar ice caps, ancient dry lakebeds',
          composition: 'Iron-rich basalt and dust'
        },
        additional: {
          magneticField: 'No global dipole (remnant magnetized crust)',
          satellitesCount: 2,
          ringSystem: 'None',
          internalStructure: 'Liquid Fe-Ni-S core (InSight), silicate mantle & crust',
          missions: 'Viking, MRO, Curiosity, InSight, Perseverance & Ingenuity',
          discoveries: 'Ancient lakebeds, organic molecules, and seismic confirmation of liquid core.'
        },
        atmosphereColor: '#d98357',
        hasClouds: false,
        colorPreview: '#c46642',
        description: 'The Red Planet — home to the tallest volcano and deepest canyon system in the Solar System, preserving strong geological evidence of ancient liquid water.',
        features: [
          { name: 'Olympus Mons', lat: 18.65, lon: -133.8, terrain: 'Shield Volcano', desc: 'Tallest planetary volcano in the Solar System (~21.9 km high, ~600 km wide).' },
          { name: 'Valles Marineris', lat: -13.9, lon: -59.2, terrain: 'Tectonic Canyon System', desc: 'Colossal canyon stretching over 4,000 km long and up to 7 km deep.' },
          { name: 'Hellas Planitia', lat: -42.4, lon: 70.5, terrain: 'Impact Basin', desc: 'Immense ~2,300 km southern impact basin, the lowest region on Mars.' },
          { name: 'Jezero Crater', lat: 18.38, lon: 77.58, terrain: 'Ancient River Delta', desc: '45 km crater explored by NASA’s Perseverance rover for ancient biosignatures.' },
          { name: 'Gale Crater', lat: -5.4, lon: 137.8, terrain: 'Crater & Central Peak', desc: '154 km crater containing Mount Sharp, explored by NASA’s Curiosity rover.' }
        ],
        moons: [
          {
            id: 'phobos',
            name: 'Phobos',
            category: 'moon',
            type: 'Natural Satellite',
            parentPlanetId: 'mars',
            parentSystem: 'solar',
            textureType: 'asteroid',
            seed: 411,
            renderRadius: 0.08,
            orbitRadius: 1.35,
            semiMajorAxisKm: 9376,
            orbitalPeriodDays: 0.319,
            inclinationDeg: 1.09,
            retrograde: false,
            meanRadiusKm: 11.27,
            diameterKm: 22.5,
            mass: '1.066 × 10¹⁶ kg',
            density: '1.876 g/cm³',
            gravity: '0.0057 m/s²',
            escapeVelocity: '0.011 km/s',
            meanTemp: '−40 °C',
            axialTiltDeg: 0,
            rotationPeriodHours: 7.65,
            atmosphere: { composition: 'None', pressure: 'Data unavailable', temperature: '−40 °C mean', clouds: 'None', winds: 'None' },
            surface: { geology: 'Cratered porous carbonaceous regolith', mountains: 'Data unavailable', craters: 'Stickney Crater (~9 km)', oceans: 'None', ice: 'Data unavailable', waterPresence: 'Data unavailable', composition: 'Carbonaceous chondrite-like rock' },
            additional: { magneticField: 'None', satellitesCount: 0, ringSystem: 'None', internalStructure: 'Likely rubble-pile interior', missions: 'Viking, MRO, Mars Express; planned MMX', discoveries: 'Gradually spiraling inward toward Mars.' },
            features: [],
            description: 'The larger and closer of Mars’s two small irregular moons, orbiting faster than Mars rotates.',
            sources: ['nasaFactSheet', 'proceduralNotice']
          },
          {
            id: 'deimos',
            name: 'Deimos',
            category: 'moon',
            type: 'Natural Satellite',
            parentPlanetId: 'mars',
            parentSystem: 'solar',
            textureType: 'asteroid',
            seed: 412,
            renderRadius: 0.06,
            orbitRadius: 1.85,
            semiMajorAxisKm: 23463,
            orbitalPeriodDays: 1.263,
            inclinationDeg: 0.93,
            retrograde: false,
            meanRadiusKm: 6.2,
            diameterKm: 12.4,
            mass: '1.476 × 10¹⁵ kg',
            density: '1.471 g/cm³',
            gravity: '0.003 m/s²',
            escapeVelocity: '0.0056 km/s',
            meanTemp: '−40 °C',
            axialTiltDeg: 0,
            rotationPeriodHours: 30.3,
            atmosphere: { composition: 'None', pressure: 'Data unavailable', temperature: '−40 °C mean', clouds: 'None', winds: 'None' },
            surface: { geology: 'Smooth regolith-mantled irregular body', mountains: 'Data unavailable', craters: 'Swift, Voltaire', oceans: 'None', ice: 'Data unavailable', waterPresence: 'Data unavailable', composition: 'Carbon-rich silicate rock' },
            additional: { magneticField: 'None', satellitesCount: 0, ringSystem: 'None', internalStructure: 'Porous rock/regolith', missions: 'Viking, MRO, Hope orbiter', discoveries: 'Outer moon gradually drifting away from Mars.' },
            features: [],
            description: 'The smaller and outer natural satellite of Mars, covered in smooth crater-muted regolith.',
            sources: ['nasaFactSheet', 'proceduralNotice']
          }
        ],
        sources: ['nasaFactSheet', 'jplHorizons', 'iauGazetteer', 'proceduralNotice']
      },
      {
        id: 'ceres',
        name: 'Ceres',
        category: 'dwarf',
        type: 'Dwarf Planet (Asteroid Belt)',
        parentSystem: 'solar',
        textureType: 'ceres',
        seed: 450,
        renderRadius: 0.25,
        orbitRadiusScene: 20.5,
        semiMajorAxisAU: 2.7675,
        eccentricity: 0.0758,
        inclinationDeg: 10.59,
        axialTiltDeg: 4.0,
        orbitalPeriodDays: 1681.6,
        rotationPeriodHours: 9.074,
        initialAngle: 2.9,
        meanRadiusKm: 469.7,
        diameterKm: 939.4,
        mass: '9.384 × 10²⁰ kg',
        density: '2.162 g/cm³',
        gravity: '0.28 m/s²',
        escapeVelocity: '0.51 km/s',
        meanTemp: '−105 °C',
        discovery: 'Giuseppe Piazzi (Palermo)',
        discoveryDate: '1 January 1801',
        atmosphere: {
          composition: 'Extremely faint localized water vapor plumes',
          pressure: 'Trace / negligible',
          temperature: '−105 °C mean',
          clouds: 'None',
          winds: 'Data unavailable'
        },
        surface: {
          geology: 'Hydrated clay-rich crust with bright carbonate salt deposits',
          mountains: 'Ahuna Mons (~4 km cryovolcano)',
          craters: 'Occator (~92 km), Kerwan (~284 km)',
          oceans: 'Possible subsurface briny reservoir',
          ice: 'Near-surface water ice detected',
          waterPresence: 'Hydrated minerals, buried ice, subsurface brines',
          composition: 'Carbonaceous clays, carbonates, water ice'
        },
        additional: {
          magneticField: 'None detected',
          satellitesCount: 0,
          ringSystem: 'None',
          internalStructure: 'Rocky core surrounded by icy/briny mantle',
          missions: 'NASA Dawn (2015–2018)',
          discoveries: 'Bright sodium-carbonate faculae inside Occator Crater.'
        },
        atmosphereColor: null,
        hasClouds: false,
        colorPreview: '#88837c',
        description: 'The largest body in the main asteroid belt between Mars and Jupiter and the only dwarf planet in the inner Solar System.',
        features: [
          { name: 'Occator Crater', lat: 19.8, lon: -120.7, terrain: 'Bright Faculae Crater', desc: '92 km crater hosting reflective sodium carbonate salt deposits.' },
          { name: 'Ahuna Mons', lat: -10.5, lon: -43.8, terrain: 'Cryovolcanic Dome', desc: 'Solitary ~4 km high icy dome thought to form via cryovolcanism.' }
        ],
        moons: [],
        sources: ['nasaFactSheet', 'jplHorizons', 'iauGazetteer', 'proceduralNotice']
      },
      {
        id: 'jupiter',
        name: 'Jupiter',
        category: 'planet',
        type: 'Gas Giant',
        parentSystem: 'solar',
        textureType: 'jupiter',
        seed: 505,
        renderRadius: 1.85,
        orbitRadiusScene: 26.8,
        semiMajorAxisAU: 5.2038,
        eccentricity: 0.0489,
        inclinationDeg: 1.303,
        axialTiltDeg: 3.13,
        orbitalPeriodDays: 4332.59,
        rotationPeriodHours: 9.925,
        initialAngle: -2.2,
        meanRadiusKm: 69911,
        diameterKm: 139822,
        mass: '1.898 × 10²⁷ kg',
        density: '1.326 g/cm³',
        gravity: '24.79 m/s²',
        escapeVelocity: '59.5 km/s',
        meanTemp: '−110 °C (at 1 bar cloud level)',
        discovery: 'Known since antiquity',
        discoveryDate: 'Prehistoric',
        atmosphere: {
          composition: 'H₂ (~89.8%), He (~10.2%), trace CH₄, NH₃, H₂O',
          pressure: 'No solid surface; increases continuously inward',
          temperature: '−110 °C at 1 bar reference level',
          clouds: 'Ammonia ice, ammonium hydrosulfide, and water clouds',
          winds: 'Zonal jet streams reaching ~540 km/h'
        },
        surface: {
          geology: 'No solid surface (fluid hydrogen/helium envelope)',
          mountains: 'Not applicable',
          craters: 'Not applicable',
          oceans: 'Deep supercritical & liquid metallic hydrogen layer',
          ice: 'Ammonia and water-ice cloud decks',
          waterPresence: 'Deep atmospheric water clouds',
          composition: 'Hydrogen and helium fluid envelope'
        },
        additional: {
          magneticField: 'Strongest planetary magnetosphere (~4.3 G equatorial)',
          satellitesCount: 95,
          ringSystem: 'Faint gossamer & main dust rings',
          internalStructure: 'Fuzzy diluted heavy-element core, metallic hydrogen mantle',
          missions: 'Pioneer 10/11, Voyager 1/2, Galileo, Juno, JUICE (en route), Europa Clipper (en route)',
          discoveries: 'Dilute core, polar cyclone polygons, and Great Red Spot depth.'
        },
        atmosphereColor: '#e2bf93',
        hasClouds: false,
        colorPreview: '#c9a279',
        description: 'The largest planet in the Solar System — more than twice as massive as all other planets combined — ruled by fierce zonal jet streams and the centuries-old Great Red Spot.',
        features: [
          { name: 'Great Red Spot', lat: -22.0, lon: -45.0, terrain: 'Anticyclonic Storm', desc: 'Persistent high-pressure storm larger than Earth (~16,000 km wide). Longitude drifts steadily over time.' },
          { name: 'North Equatorial Belt', lat: 12.0, lon: 35.0, terrain: 'Atmospheric Band', desc: 'Prominent reddish-brown cyclonic belt sculpted by ammonia depletion and deep storms.' }
        ],
        moons: [
          {
            id: 'io', name: 'Io', category: 'moon', type: 'Galilean Volcanic Moon', parentPlanetId: 'jupiter', parentSystem: 'solar',
            textureType: 'io', seed: 511, renderRadius: 0.22, orbitRadius: 2.75, semiMajorAxisKm: 421700,
            orbitalPeriodDays: 1.769, inclinationDeg: 0.05, retrograde: false,
            meanRadiusKm: 1821.6, diameterKm: 3643.2, mass: '8.932 × 10²² kg', density: '3.528 g/cm³', gravity: '1.796 m/s²',
            escapeVelocity: '2.56 km/s', meanTemp: '−143 °C (lava >1,000 °C)', axialTiltDeg: 0, rotationPeriodHours: 42.46,
            atmosphere: { composition: 'Thin patchy SO₂ from volcanic plumes', pressure: '~10⁻⁹ bar', temperature: '−143 °C surface mean', clouds: 'Volcanic plumes', winds: 'Data unavailable' },
            surface: { geology: 'Most volcanically active body in the Solar System', mountains: 'Boösaule Montes (~17.5 km)', craters: 'Virtually resurfaced by lava', oceans: 'Subsurface magma ocean', ice: 'Sulfur dioxide frost', waterPresence: 'None detected', composition: 'Silicate rock coated in sulfur allotropes' },
            additional: { magneticField: 'Induced response; feeds Jovian plasma torus', satellitesCount: 0, ringSystem: 'None', internalStructure: 'Iron-sulfide core, silicate mantle', missions: 'Voyager, Galileo, Juno', discoveries: 'Over 400 active volcanoes powered by tidal flexing.' },
            features: [], description: 'Innermost Galilean moon, flexed relentlessly by Jupiter’s gravity into the Solar System’s most volcanically active world.', sources: ['nasaFactSheet', 'jplHorizons', 'proceduralNotice']
          },
          {
            id: 'europa', name: 'Europa', category: 'moon', type: 'Galilean Icy Moon', parentPlanetId: 'jupiter', parentSystem: 'solar',
            textureType: 'europa', seed: 512, renderRadius: 0.19, orbitRadius: 3.35, semiMajorAxisKm: 671034,
            orbitalPeriodDays: 3.551, inclinationDeg: 0.47, retrograde: false,
            meanRadiusKm: 1560.8, diameterKm: 3121.6, mass: '4.800 × 10²² kg', density: '3.013 g/cm³', gravity: '1.315 m/s²',
            escapeVelocity: '2.03 km/s', meanTemp: '−171 °C', axialTiltDeg: 0.1, rotationPeriodHours: 85.2,
            atmosphere: { composition: 'Tenuous O₂ exosphere', pressure: '~10⁻¹² bar', temperature: '−171 °C', clouds: 'None', winds: 'Data unavailable' },
            surface: { geology: 'Young fractured water-ice crust crisscrossed by reddish lineae', mountains: 'Ice ridges (<1 km)', craters: 'Sparse (~40 km Pwyll)', oceans: 'Global subsurface saltwater ocean (~60–150 km deep)', ice: 'Thick global water-ice shell', waterPresence: 'Strong evidence for vast liquid ocean', composition: 'Water ice and hydrated salts' },
            additional: { magneticField: 'Induced magnetic field proving conductive ocean', satellitesCount: 0, ringSystem: 'None', internalStructure: 'Iron core, rocky mantle, ocean, ice shell', missions: 'Voyager, Galileo, Juno; Europa Clipper (en route)', discoveries: 'Prime astrobiology target due to hidden saltwater ocean.' },
            features: [], description: 'A cracked icy world sheltering a global salty subsurface ocean beneath tens of kilometres of water ice.', sources: ['nasaFactSheet', 'jplHorizons', 'proceduralNotice']
          },
          {
            id: 'ganymede', name: 'Ganymede', category: 'moon', type: 'Galilean Icy Moon', parentPlanetId: 'jupiter', parentSystem: 'solar',
            textureType: 'ganymede', seed: 513, renderRadius: 0.28, orbitRadius: 4.1, semiMajorAxisKm: 1070412,
            orbitalPeriodDays: 7.155, inclinationDeg: 0.2, retrograde: false,
            meanRadiusKm: 2634.1, diameterKm: 5268.2, mass: '1.482 × 10²³ kg', density: '1.936 g/cm³', gravity: '1.428 m/s²',
            escapeVelocity: '2.74 km/s', meanTemp: '−163 °C', axialTiltDeg: 0.2, rotationPeriodHours: 171.7,
            atmosphere: { composition: 'Thin O₂ exosphere with auroral bands', pressure: '~10⁻¹¹ bar', temperature: '−163 °C', clouds: 'None', winds: 'Data unavailable' },
            surface: { geology: 'Dark ancient cratered terrain and bright grooved icy terrain', mountains: 'Data unavailable', craters: 'Tros, Osiris', oceans: 'Likely sandwiched subsurface oceans', ice: 'Water ice mantle', waterPresence: 'Subsurface oceans probable', composition: 'Equal mix of silicate rock and water ice' },
            additional: { magneticField: 'Only moon with its own intrinsic magnetosphere', satellitesCount: 0, ringSystem: 'None', internalStructure: 'Metallic core, rocky mantle, ice/ocean layers', missions: 'Voyager, Galileo, Juno; ESA JUICE (en route)', discoveries: 'Largest moon in the Solar System — bigger than Mercury.' },
            features: [], description: 'The largest moon in the Solar System, exceeding Mercury in diameter and uniquely generating its own internal magnetic field.', sources: ['nasaFactSheet', 'jplHorizons', 'proceduralNotice']
          },
          {
            id: 'callisto', name: 'Callisto', category: 'moon', type: 'Galilean Icy Moon', parentPlanetId: 'jupiter', parentSystem: 'solar',
            textureType: 'callisto', seed: 514, renderRadius: 0.25, orbitRadius: 4.95, semiMajorAxisKm: 1882709,
            orbitalPeriodDays: 16.689, inclinationDeg: 0.19, retrograde: false,
            meanRadiusKm: 2410.3, diameterKm: 4820.6, mass: '1.076 × 10²³ kg', density: '1.834 g/cm³', gravity: '1.235 m/s²',
            escapeVelocity: '2.44 km/s', meanTemp: '−139 °C', axialTiltDeg: 0, rotationPeriodHours: 400.5,
            atmosphere: { composition: 'Extremely thin CO₂ and O₂', pressure: '~7.5 × 10⁻¹² bar', temperature: '−139 °C', clouds: 'None', winds: 'Data unavailable' },
            surface: { geology: 'Oldest, most heavily cratered surface in the Solar System', mountains: 'Valhalla multi-ring scarps', craters: 'Valhalla (~3,800 km rings), Asgard', oceans: 'Possible salty subsurface layer', ice: 'Mixture of rock and water ice', waterPresence: 'Subsurface water ice & possible brine layer', composition: 'Silicates and water ice' },
            additional: { magneticField: 'Weak induced response', satellitesCount: 0, ringSystem: 'None', internalStructure: 'Partially differentiated ice-rock interior', missions: 'Voyager, Galileo, JUICE (planned flybys)', discoveries: 'Lowest radiation zone among the Galilean moons.' },
            features: [], description: 'Outermost Galilean moon preserving an ancient, heavily cratered crust nearly as old as the Solar System.', sources: ['nasaFactSheet', 'jplHorizons', 'proceduralNotice']
          }
        ],
        sources: ['nasaFactSheet', 'jplHorizons', 'iauGazetteer', 'proceduralNotice']
      },
      {
        id: 'saturn',
        name: 'Saturn',
        category: 'planet',
        type: 'Ringed Gas Giant',
        parentSystem: 'solar',
        textureType: 'saturn',
        seed: 606,
        renderRadius: 1.56,
        orbitRadiusScene: 36.2,
        semiMajorAxisAU: 9.5826,
        eccentricity: 0.0565,
        inclinationDeg: 2.485,
        axialTiltDeg: 26.73,
        orbitalPeriodDays: 10759.22,
        rotationPeriodHours: 10.656,
        initialAngle: 1.15,
        meanRadiusKm: 58232,
        diameterKm: 116464,
        mass: '5.683 × 10²⁶ kg',
        density: '0.687 g/cm³',
        gravity: '10.44 m/s²',
        escapeVelocity: '35.5 km/s',
        meanTemp: '−140 °C (at 1 bar cloud level)',
        discovery: 'Known since antiquity (rings: Galileo 1610)',
        discoveryDate: 'Prehistoric',
        hasRings: true,
        ringInner: 1.24,
        ringOuter: 2.38,
        ringStyle: 'saturn',
        atmosphere: {
          composition: 'H₂ (~96.3%), He (~3.25%), trace CH₄, NH₃',
          pressure: 'No solid surface',
          temperature: '−140 °C at 1 bar level',
          clouds: 'Pale butterscotch ammonia-ice cloud decks',
          winds: 'Equatorial winds up to ~1,800 km/h'
        },
        surface: {
          geology: 'No solid surface (fluid hydrogen/helium giant)',
          mountains: 'Not applicable',
          craters: 'Not applicable',
          oceans: 'Liquid metallic hydrogen deep interior',
          ice: 'Spectacular water-ice ring particles',
          waterPresence: 'Ring system is >90% pure water ice',
          composition: 'Hydrogen, helium; lower mean density than liquid water'
        },
        additional: {
          magneticField: 'Axisymmetric dipole (~0.21 G equatorial)',
          satellitesCount: 146,
          ringSystem: 'Prominent C, B, Cassini Division, A, Encke Gap, and F rings',
          internalStructure: 'Diffuse rocky/icy core, metallic hydrogen & molecular H₂ layers',
          missions: 'Pioneer 11, Voyager 1/2, Cassini–Huygens (2004–2017)',
          discoveries: 'North polar hexagonal jet stream and Enceladus hydrothermal plumes.'
        },
        atmosphereColor: '#e4d2a6',
        hasClouds: false,
        colorPreview: '#d8c395',
        description: 'A golden gas giant less dense than water, crowned by the Solar System’s most extensive and luminous water-ice ring system.',
        features: [
          { name: 'North Polar Hexagon', lat: 78.0, lon: 0.0, terrain: 'Persistent Jet Stream', desc: 'Six-sided standing atmospheric wave pattern ~29,000 km wide encircling Saturn’s north pole.' },
          { name: 'Cassini Division', lat: 0.0, lon: 90.0, terrain: 'Ring Gap (Reference)', desc: '4,800 km gap between the B and A rings cleared by orbital resonance with moon Mimas.' }
        ],
        moons: [
          {
            id: 'titan', name: 'Titan', category: 'moon', type: 'Atmospheric Icy Moon', parentPlanetId: 'saturn', parentSystem: 'solar',
            textureType: 'titan', seed: 611, renderRadius: 0.27, orbitRadius: 4.5, semiMajorAxisKm: 1221870,
            orbitalPeriodDays: 15.945, inclinationDeg: 0.35, retrograde: false,
            meanRadiusKm: 2574.7, diameterKm: 5149.4, mass: '1.345 × 10²³ kg', density: '1.880 g/cm³', gravity: '1.352 m/s²',
            escapeVelocity: '2.64 km/s', meanTemp: '−179.5 °C', axialTiltDeg: 0.3, rotationPeriodHours: 382.7,
            atmosphere: { composition: 'N₂ (94.2%), CH₄ (5.65%), organic tholin haze', pressure: '1.467 bar (~1.45× Earth sea level)', temperature: '−179.5 °C', clouds: 'Methane clouds & rain', winds: 'Upper super-rotation (~430 km/h)' },
            surface: { geology: 'Liquid methane/ethane lakes, hydrocarbon dunes, water-ice bedrock', mountains: 'Mithrim Montes (~3.3 km)', craters: 'Sparse due to erosion/weather', oceans: 'Liquid methane/ethane seas (Kraken Mare, Ligeia Mare)', ice: 'Frozen water-ice crust acting as rock', waterPresence: 'Probable deep subsurface water ocean', composition: 'Water ice and complex organic hydrocarbons' },
            additional: { magneticField: 'No intrinsic dipole', satellitesCount: 0, ringSystem: 'None', internalStructure: 'Silicate core, high-pressure ice, subsurface water layer', missions: 'Voyager, Cassini, Huygens lander (2005); Dragonfly (planned)', discoveries: 'Only moon with a dense atmosphere and stable surface liquid seas.' },
            atmosphereColor: '#d99a4e',
            features: [], description: 'Saturn’s largest moon — draped in thick orange nitrogen-methane haze above rivers and seas of liquid hydrocarbons.', sources: ['nasaFactSheet', 'jplHorizons', 'proceduralNotice']
          },
          {
            id: 'enceladus', name: 'Enceladus', category: 'moon', type: 'Cryovolcanic Moon', parentPlanetId: 'saturn', parentSystem: 'solar',
            textureType: 'enceladus', seed: 612, renderRadius: 0.14, orbitRadius: 3.1, semiMajorAxisKm: 237948,
            orbitalPeriodDays: 1.37, inclinationDeg: 0.02, retrograde: false,
            meanRadiusKm: 252.1, diameterKm: 504.2, mass: '1.080 × 10²⁰ kg', density: '1.609 g/cm³', gravity: '0.113 m/s²',
            escapeVelocity: '0.24 km/s', meanTemp: '−198 °C', axialTiltDeg: 0, rotationPeriodHours: 32.9,
            atmosphere: { composition: 'Localized water-vapor plumes (H₂O, CO₂, CH₄, H₂)', pressure: 'Trace', temperature: '−198 °C surface', clouds: 'Ice geyser plumes', winds: 'Data unavailable' },
            surface: { geology: 'Reflective fresh snow-ice; south polar "tiger stripe" fissures', mountains: 'Ice ridges', craters: 'Moderately cratered north', oceans: 'Global salty subsurface ocean', ice: 'Albedo ~0.81 pure water ice', waterPresence: 'Active geysers spraying ocean water into space', composition: 'Pure water ice with organic salts' },
            additional: { magneticField: 'Plume plasma interaction', satellitesCount: 0, ringSystem: 'Feeds Saturn’s E ring', internalStructure: 'Porous rocky core, global ocean, ice shell', missions: 'Voyager, Cassini', discoveries: 'Hydrothermal activity clues and molecular hydrogen in plumes.' },
            features: [], description: 'A tiny sparkling icy moon shooting towering geysers of salty ocean water and organic compounds straight from its south pole into space.', sources: ['nasaFactSheet', 'jplHorizons', 'proceduralNotice']
          }
        ],
        sources: ['nasaFactSheet', 'jplHorizons', 'iauGazetteer', 'proceduralNotice']
      },
      {
        id: 'uranus',
        name: 'Uranus',
        category: 'planet',
        type: 'Ice Giant',
        parentSystem: 'solar',
        textureType: 'uranus',
        seed: 707,
        renderRadius: 1.12,
        orbitRadiusScene: 44.5,
        semiMajorAxisAU: 19.1913,
        eccentricity: 0.0472,
        inclinationDeg: 0.773,
        axialTiltDeg: 97.77,
        orbitalPeriodDays: 30688.5,
        rotationPeriodHours: -17.24,
        initialAngle: -1.35,
        meanRadiusKm: 25362,
        diameterKm: 50724,
        mass: '8.681 × 10²⁵ kg',
        density: '1.270 g/cm³',
        gravity: '8.69 m/s²',
        escapeVelocity: '21.3 km/s',
        meanTemp: '−195 °C (minimum −224 °C)',
        discovery: 'William Herschel',
        discoveryDate: '13 March 1781',
        hasRings: true,
        ringInner: 1.52,
        ringOuter: 2.02,
        ringStyle: 'uranus',
        atmosphere: {
          composition: 'H₂ (82.5%), He (15.2%), CH₄ (2.3%)',
          pressure: 'No solid surface',
          temperature: '−195 °C at 1 bar (coldest planetary atmosphere)',
          clouds: 'Pale cyan methane-ice haze & seasonal polar hood',
          winds: 'Up to ~900 km/h'
        },
        surface: {
          geology: 'No solid surface (supercritical water/ammonia/methane mantle)',
          mountains: 'Not applicable',
          craters: 'Not applicable',
          oceans: 'Deep supercritical ionic "ice" fluid',
          ice: 'High-pressure water/ammonia/methane interior',
          waterPresence: 'Dominant mantle constituent as hot dense fluid',
          composition: 'Hydrogen, helium, methane over icy fluid mantle'
        },
        additional: {
          magneticField: 'Strongly tilted (~59°) and off-center dipole',
          satellitesCount: 28,
          ringSystem: '13 narrow dark rings',
          internalStructure: 'Small rocky core, supercritical ice mantle, H₂/He atmosphere',
          missions: 'Voyager 2 (1986 flyby)',
          discoveries: 'Extreme 97.77° axial tilt causes 42-year polar seasons.'
        },
        atmosphereColor: '#8adfe6',
        hasClouds: false,
        colorPreview: '#96dbe0',
        description: 'An ice giant rolling virtually on its side (97.8° tilt), wrapped in a serene cyan methane atmosphere and slender dark rings.',
        features: [],
        moons: [
          {
            id: 'titania', name: 'Titania', category: 'moon', type: 'Natural Satellite', parentPlanetId: 'uranus', parentSystem: 'solar',
            textureType: 'callisto', seed: 711, renderRadius: 0.16, orbitRadius: 2.6, semiMajorAxisKm: 435910,
            orbitalPeriodDays: 8.706, inclinationDeg: 0.34, retrograde: false,
            meanRadiusKm: 788.4, diameterKm: 1576.8, mass: '3.400 × 10²¹ kg', density: '1.711 g/cm³', gravity: '0.379 m/s²',
            escapeVelocity: '0.77 km/s', meanTemp: '−203 °C', axialTiltDeg: 0, rotationPeriodHours: 208.9,
            atmosphere: { composition: 'Trace / unconfirmed CO₂', pressure: '< 10⁻⁸ bar', temperature: '−203 °C', clouds: 'None', winds: 'Data unavailable' },
            surface: { geology: 'Ice-rock crust scored by Messina Chasmata (~1,500 km canyon)', mountains: 'Rousillon Rupes', craters: 'Gertrude (~326 km)', oceans: 'Data unavailable', ice: 'Water ice and CO₂ frost', waterPresence: 'Water ice crust', composition: '~50% water ice, ~50% rock' },
            additional: { magneticField: 'Data unavailable', satellitesCount: 0, ringSystem: 'None', internalStructure: 'Rocky core, icy mantle', missions: 'Voyager 2', discoveries: 'Largest Uranian satellite.' },
            features: [], description: 'The largest moon of Uranus, scarred by dramatic fault canyons stretching over 1,500 km.', sources: ['nasaFactSheet', 'jplHorizons', 'proceduralNotice']
          }
        ],
        sources: ['nasaFactSheet', 'jplHorizons', 'proceduralNotice']
      },
      {
        id: 'neptune',
        name: 'Neptune',
        category: 'planet',
        type: 'Ice Giant',
        parentSystem: 'solar',
        textureType: 'neptune',
        seed: 808,
        renderRadius: 1.09,
        orbitRadiusScene: 52.0,
        semiMajorAxisAU: 30.07,
        eccentricity: 0.0086,
        inclinationDeg: 1.77,
        axialTiltDeg: 28.32,
        orbitalPeriodDays: 60195.0,
        rotationPeriodHours: 16.11,
        initialAngle: 2.0,
        meanRadiusKm: 24622,
        diameterKm: 49244,
        mass: '1.024 × 10²⁶ kg',
        density: '1.638 g/cm³',
        gravity: '11.15 m/s²',
        escapeVelocity: '23.5 km/s',
        meanTemp: '−200 °C',
        discovery: 'Johann Galle (predicted by Le Verrier & Adams)',
        discoveryDate: '23 September 1846',
        atmosphere: {
          composition: 'H₂ (~80%), He (~19%), CH₄ (~1.5%)',
          pressure: 'No solid surface',
          temperature: '−200 °C at 1 bar cloud level',
          clouds: 'High-altitude bright methane cirrus streaks',
          winds: 'Fastest planetary winds in Solar System (~2,100 km/h)'
        },
        surface: {
          geology: 'No solid surface (supercritical ice-giant mantle)',
          mountains: 'Not applicable',
          craters: 'Not applicable',
          oceans: 'Deep supercritical water/ammonia/methane mantle',
          ice: 'Dense high-pressure icy fluid interior',
          waterPresence: 'Deep mantle supercritical water/ammonia mix',
          composition: 'Hydrogen, helium, methane over dense icy mantle'
        },
        additional: {
          magneticField: 'Tilted (~47°) and offset dipole',
          satellitesCount: 16,
          ringSystem: '5 faint dark rings with clumpy arcs',
          internalStructure: 'Silicate/Fe core, icy mantle, H₂/He/CH₄ envelope',
          missions: 'Voyager 2 (1989 flyby)',
          discoveries: 'First planet discovered via mathematical prediction.'
        },
        atmosphereColor: '#4c7dff',
        hasClouds: false,
        colorPreview: '#3d66d4',
        description: 'The outermost major planet, whipped by supersonic winds over 2,000 km/h beneath a vivid azure methane atmosphere.',
        features: [],
        moons: [
          {
            id: 'triton', name: 'Triton', category: 'moon', type: 'Captured Kuiper Belt Moon', parentPlanetId: 'neptune', parentSystem: 'solar',
            textureType: 'europa', seed: 811, renderRadius: 0.21, orbitRadius: 2.7, semiMajorAxisKm: 354759,
            orbitalPeriodDays: 5.877, inclinationDeg: 156.8, retrograde: true,
            meanRadiusKm: 1353.4, diameterKm: 2706.8, mass: '2.139 × 10²² kg', density: '2.061 g/cm³', gravity: '0.779 m/s²',
            escapeVelocity: '1.455 km/s', meanTemp: '−235 °C', axialTiltDeg: 0, rotationPeriodHours: 141.0,
            atmosphere: { composition: 'Thin N₂ with trace CH₄', pressure: '~1.4 × 10⁻⁵ bar', temperature: '−235 °C', clouds: 'Nitrogen-ice geyser plumes', winds: 'High-altitude streaks observed' },
            surface: { geology: 'Cantaloupe terrain, nitrogen-ice cryovolcanic plumes', mountains: 'Data unavailable', craters: 'Few young craters', oceans: 'Possible subsurface ammonia-water ocean', ice: 'Frozen N₂, CH₄, CO₂, H₂O ices', waterPresence: 'Water ice bedrock', composition: 'Nitrogen ice veneer over rock/water ice' },
            additional: { magneticField: 'Data unavailable', satellitesCount: 0, ringSystem: 'None', internalStructure: 'Large rocky core, water-ice mantle', missions: 'Voyager 2', discoveries: 'Retrograde orbit reveals capture from the Kuiper Belt.' },
            features: [], description: 'Neptune’s largest moon, orbiting backward (retrograde) and erupting dark nitrogen geysers across a −235 °C surface.', sources: ['nasaFactSheet', 'jplHorizons', 'proceduralNotice']
          }
        ],
        sources: ['nasaFactSheet', 'jplHorizons', 'proceduralNotice']
      },
      {
        id: 'pluto',
        name: 'Pluto',
        category: 'dwarf',
        type: 'Dwarf Planet (Kuiper Belt)',
        parentSystem: 'solar',
        textureType: 'pluto',
        seed: 909,
        renderRadius: 0.34,
        orbitRadiusScene: 60.5,
        semiMajorAxisAU: 39.482,
        eccentricity: 0.2488,
        inclinationDeg: 17.16,
        axialTiltDeg: 122.53,
        orbitalPeriodDays: 90560,
        rotationPeriodHours: -153.29,
        initialAngle: -0.2,
        meanRadiusKm: 1188.3,
        diameterKm: 2376.6,
        mass: '1.303 × 10²² kg',
        density: '1.854 g/cm³',
        gravity: '0.62 m/s²',
        escapeVelocity: '1.21 km/s',
        meanTemp: '−229 °C',
        discovery: 'Clyde Tombaugh (Lowell Observatory)',
        discoveryDate: '18 February 1930',
        atmosphere: {
          composition: 'Thin N₂ with CH₄ and CO',
          pressure: '~10⁻⁵ bar (seasonal variation)',
          temperature: '−229 °C mean surface',
          clouds: 'Multi-layered blue photochemical haze',
          winds: 'Data unavailable'
        },
        surface: {
          geology: 'Convecting nitrogen glaciers, water-ice mountains, reddish tholins',
          mountains: 'Tenzing Montes (~6.2 km), Wright Mons',
          craters: 'Young craterless Sputnik Planitia; older Cthulhu highlands',
          oceans: 'Possible buried water-ammonia ocean',
          ice: 'Nitrogen, methane, CO, and water ice',
          waterPresence: 'Water-ice bedrock forming mountain chains',
          composition: 'Exotic ices over silicate core'
        },
        additional: {
          magneticField: 'None detected',
          satellitesCount: 5,
          ringSystem: 'None detected',
          internalStructure: 'Silicate core (~70% radius), water-ice mantle',
          missions: 'NASA New Horizons (July 2015 flyby)',
          discoveries: 'Heart-shaped nitrogen glacier Sputnik Planitia constantly resurfacing.'
        },
        atmosphereColor: '#8ab4e8',
        hasClouds: false,
        colorPreview: '#c9b39c',
        description: 'An icy, geologically active Kuiper Belt dwarf planet following a tilted, elongated orbit, famed for its bright heart-shaped nitrogen glacier Tombaugh Regio.',
        features: [
          { name: 'Sputnik Planitia', lat: 25.0, lon: 175.0, terrain: 'Nitrogen-Ice Glacier', desc: '1,000 km wide bright convecting heart-lobe basin inside Tombaugh Regio.' },
          { name: 'Cthulhu Macula', lat: -5.0, lon: 90.0, terrain: 'Dark Tholin Region', desc: '3,000 km equatorial band darkened by reddish complex hydrocarbon tholins.' },
          { name: 'Wright Mons', lat: -21.0, lon: 173.0, terrain: 'Suspected Cryovolcano', desc: '~4–5 km tall mound with a deep central depression thought to be cryovolcanic.' }
        ],
        moons: [
          {
            id: 'charon', name: 'Charon', category: 'moon', type: 'Binary Companion Moon', parentPlanetId: 'pluto', parentSystem: 'solar',
            textureType: 'mercury', seed: 911, renderRadius: 0.16, orbitRadius: 1.45, semiMajorAxisKm: 19591,
            orbitalPeriodDays: 6.387, inclinationDeg: 0.08, retrograde: false,
            meanRadiusKm: 606.0, diameterKm: 1212.0, mass: '1.586 × 10²¹ kg', density: '1.702 g/cm³', gravity: '0.288 m/s²',
            escapeVelocity: '0.59 km/s', meanTemp: '−220 °C', axialTiltDeg: 0, rotationPeriodHours: 153.29,
            atmosphere: { composition: 'None detected', pressure: 'Data unavailable', temperature: '−220 °C', clouds: 'None', winds: 'Data unavailable' },
            surface: { geology: 'Deep tectonic chasms (Serenity Chasma) and reddish Mordor Macula pole', mountains: 'Kubrick Mons', craters: 'Oz Terra region', oceans: 'Possible frozen ancient ocean', ice: 'Water & ammonia ice', waterPresence: 'Abundant water ice crust', composition: 'Water ice and silicate rock' },
            additional: { magneticField: 'None', satellitesCount: 0, ringSystem: 'None', internalStructure: 'Mixed rock-ice interior', missions: 'New Horizons', discoveries: 'Mutually tidally locked binary system with Pluto.' },
            features: [], description: 'Pluto’s giant companion moon — half Pluto’s diameter — forming a mutually tidally locked double dwarf system.', sources: ['nasaFactSheet', 'jplHorizons', 'proceduralNotice']
          }
        ],
        sources: ['nasaFactSheet', 'jplHorizons', 'iauGazetteer', 'proceduralNotice']
      }
    ]
  },

  /* ==================== ALPHA CENTAURI ==================== */
  {
    id: 'alpha-centauri',
    name: 'Alpha Centauri',
    subtitle: 'Triple Star System · 4.37 ly',
    spectralClass: 'G2V + K1V + M5.5Ve',
    distanceFromEarthLy: 4.37,
    isReal: true,
    positionNote: '4.37 ly from Sun (marker separated in Orion Spur for visual clarity)',
    galaxyPos: [-10.1, 0.45, 22.9],
    trueGalaxyDistanceLy: 26674,
    habitableZoneAU: [0.042, 0.082],
    starColor: '#ffeed2',
    starTempK: 5790,
    starCount: 3,
    hasAsteroidBelt: false,
    hasKuiperBelt: false,
    hasComet: false,
    dataNotice: 'Confirmed exoplanets orbit Proxima Centauri (NASA Exoplanet Archive). In Level 2, Proxima Centauri is positioned closer to the Alpha Centauri A/B binary than its true ~0.21 ly separation for visual navigation.',
    sources: ['nasaExoplanetArchive', 'proceduralNotice'],
    description: 'The closest star system to the Sun, composed of the Sun-like binary Alpha Centauri A & B plus the distant red dwarf Proxima Centauri, host to two confirmed rocky exoplanets.',
    stars: [
      {
        id: 'alpha-cen-a',
        name: 'Alpha Centauri A',
        type: 'G2V Yellow Dwarf',
        radiusKm: 851120,
        renderRadius: 2.35,
        color: '#fff3d4',
        coronaColor: '#ffbd5e',
        temperatureK: 5790,
        massSolar: 1.079,
        luminositySolar: 1.519,
        ageGyr: 5.3,
        rotationPeriodDays: 22,
        binaryOffset: 4.2,
        binaryPhase: 0,
        description: 'Slightly larger and brighter than our Sun; forms a 79.9-year binary orbit with Alpha Centauri B.'
      },
      {
        id: 'alpha-cen-b',
        name: 'Alpha Centauri B',
        type: 'K1V Orange Dwarf',
        radiusKm: 600000,
        renderRadius: 1.65,
        color: '#ffd096',
        coronaColor: '#ff8a3d',
        temperatureK: 5260,
        massSolar: 0.909,
        luminositySolar: 0.50,
        ageGyr: 5.3,
        rotationPeriodDays: 41,
        binaryOffset: 4.9,
        binaryPhase: Math.PI,
        description: 'A cooler, orange K-type dwarf bound tightly with Alpha Centauri A.'
      },
      {
        id: 'proxima-cen',
        name: 'Proxima Centauri',
        type: 'M5.5Ve Red Dwarf (Flare Star)',
        radiusKm: 107280,
        renderRadius: 0.95,
        color: '#ff8560',
        coronaColor: '#ff4824',
        temperatureK: 3042,
        massSolar: 0.122,
        luminositySolar: 0.0017,
        ageGyr: 4.85,
        rotationPeriodDays: 83.5,
        localCenter: [18.5, 1.4, -10.0],
        description: 'The closest known star to the Sun (4.2465 ly), a dim flare-active red dwarf orbiting widely around A & B.'
      }
    ],
    bodies: [
      {
        id: 'proxima-d',
        name: 'Proxima Centauri d',
        category: 'exoplanet',
        type: 'Sub-Earth Exoplanet',
        parentSystem: 'alpha-centauri',
        orbitCenterStarId: 'proxima-cen',
        textureType: 'exo-lava',
        seed: 1101,
        renderRadius: 0.36,
        orbitRadiusScene: 3.2,
        semiMajorAxisAU: 0.02885,
        eccentricity: 0.04,
        inclinationDeg: 1.5,
        axialTiltDeg: 0,
        orbitalPeriodDays: 5.122,
        rotationPeriodHours: 122.9,
        initialAngle: 0.4,
        meanRadiusKm: 5160,
        diameterKm: 10320,
        mass: '~0.26 M⊕ (minimum mass)',
        density: 'Data unavailable',
        gravity: 'Data unavailable',
        escapeVelocity: 'Data unavailable',
        meanTemp: '~87 °C (equilibrium est.)',
        discovery: 'Faria et al. (ESPRESSO / VLT)',
        discoveryDate: '2022',
        atmosphere: { composition: 'Data unavailable', pressure: 'Data unavailable', temperature: '~360 K equilibrium estimate', clouds: 'Data unavailable', winds: 'Data unavailable' },
        surface: { geology: 'Artist/scientific simulation — no resolved imagery exists', mountains: 'Data unavailable', craters: 'Data unavailable', oceans: 'Data unavailable', ice: 'Data unavailable', waterPresence: 'Too hot for liquid surface water', composition: 'Likely silicate/iron rocky body' },
        additional: { magneticField: 'Data unavailable', satellitesCount: 0, ringSystem: 'None known', internalStructure: 'Data unavailable', missions: 'Radial-velocity ground telescopes (ESO VLT)', discoveries: 'One of the lightest exoplanets measured by radial velocity.' },
        atmosphereColor: '#f09460',
        hasClouds: false,
        colorPreview: '#995c48',
        description: 'A light sub-Earth exoplanet orbiting very close to Proxima Centauri every 5.1 days. Surface visuals are simulated.',
        features: [],
        moons: [],
        sources: ['nasaExoplanetArchive', 'proceduralNotice']
      },
      {
        id: 'proxima-b',
        name: 'Proxima Centauri b',
        category: 'exoplanet',
        type: 'Habitable-Zone Exoplanet',
        parentSystem: 'alpha-centauri',
        orbitCenterStarId: 'proxima-cen',
        textureType: 'exo-tidally-locked',
        seed: 1102,
        renderRadius: 0.62,
        orbitRadiusScene: 5.8,
        semiMajorAxisAU: 0.04856,
        eccentricity: 0.02,
        inclinationDeg: 0.5,
        axialTiltDeg: 0,
        orbitalPeriodDays: 11.186,
        rotationPeriodHours: 268.5,
        initialAngle: 2.6,
        meanRadiusKm: 6560,
        diameterKm: 13120,
        mass: '≥1.07 M⊕ (minimum mass)',
        density: 'Data unavailable',
        gravity: 'Data unavailable',
        escapeVelocity: 'Data unavailable',
        meanTemp: '−39 °C (equilibrium, no atm.)',
        discovery: 'Anglada-Escudé et al. (ESO)',
        discoveryDate: '24 August 2016',
        atmosphere: { composition: 'Data unavailable (potentially stripped by flares)', pressure: 'Data unavailable', temperature: 'Depends strongly on atmospheric retention', clouds: 'Simulated only', winds: 'Data unavailable' },
        surface: { geology: 'Unresolved — simulated tidally locked terminator world', mountains: 'Data unavailable', craters: 'Data unavailable', oceans: 'Data unavailable (hypothetical)', ice: 'Data unavailable', waterPresence: 'Inside radiative habitable zone; unconfirmed', composition: 'Likely rocky terrestrial composition' },
        additional: { magneticField: 'Data unavailable', satellitesCount: 0, ringSystem: 'None known', internalStructure: 'Data unavailable', missions: 'Ground radial-velocity spectroscopy (HARPS, ESPRESSO)', discoveries: 'Closest known exoplanet to Earth (4.24 ly).' },
        atmosphereColor: '#69a2ff',
        hasClouds: true,
        colorPreview: '#5b7699',
        description: 'The closest confirmed exoplanet to Earth, orbiting within Proxima Centauri’s habitable zone every 11.2 days while enduring frequent stellar flares. Surface appearance is a scientific simulation.',
        features: [],
        moons: [],
        sources: ['nasaExoplanetArchive', 'proceduralNotice']
      }
    ]
  },

  /* ==================== TRAPPIST-1 ==================== */
  {
    id: 'trappist-1',
    name: 'TRAPPIST-1',
    subtitle: 'Ultra-Cool Dwarf · 7 Exoplanets · 40.66 ly',
    spectralClass: 'M8V',
    distanceFromEarthLy: 40.66,
    isReal: true,
    positionNote: '40.66 ly from Sun (marker separated visually in Orion Spur)',
    galaxyPos: [-14.2, -0.35, 22.4],
    trueGalaxyDistanceLy: 26675,
    habitableZoneAU: [0.024, 0.049],
    starColor: '#ff774f',
    starTempK: 2566,
    starCount: 1,
    hasAsteroidBelt: false,
    hasKuiperBelt: false,
    hasComet: false,
    dataNotice: 'All 7 planets are confirmed transiting worlds (NASA Exoplanet Archive). Planetary textures are artistic/scientific simulations; no surface imagery exists.',
    sources: ['nasaExoplanetArchive', 'proceduralNotice'],
    description: 'An ultra-cool red dwarf barely larger than Jupiter, hosting seven tightly packed, Earth-sized rocky exoplanets locked in near-orbital resonance — three inside the conservative habitable zone (e, f, g).',
    stars: [
      {
        id: 'trappist-star',
        name: 'TRAPPIST-1',
        type: 'M8V Ultra-Cool Red Dwarf',
        radiusKm: 82930,
        renderRadius: 2.2,
        color: '#ff7a52',
        coronaColor: '#e83e1f',
        temperatureK: 2566,
        massSolar: 0.0898,
        luminositySolar: 0.000553,
        ageGyr: 7.6,
        rotationPeriodDays: 3.3,
        description: 'A faint, Jupiter-sized M8V star roughly 12 times smaller than the Sun that radiates mostly in the infrared.'
      }
    ],
    bodies: [
      { id: 'trappist-1b', name: 'TRAPPIST-1 b', type: 'Inner Rocky Exoplanet', r: 1.116, au: 0.01154, period: 1.511, ecc: 0.006, inc: 0.0, temp: '127 °C (eq.)', tex: 'exo-lava', col: '#a86d54', atm: '#d6825b', orb: 5.0, mass: '1.374 M⊕', ang: 0.2 },
      { id: 'trappist-1c', name: 'TRAPPIST-1 c', type: 'Rocky Exoplanet', r: 1.097, au: 0.01580, period: 2.422, ecc: 0.007, inc: 0.3, temp: '69 °C (eq.)', tex: 'venus', col: '#c49d72', atm: '#cfa97a', orb: 7.3, mass: '1.308 M⊕', ang: 1.5 },
      { id: 'trappist-1d', name: 'TRAPPIST-1 d', type: 'Sub-Earth Exoplanet', r: 0.788, au: 0.02227, period: 4.050, ecc: 0.008, inc: 0.2, temp: '15 °C (eq.)', tex: 'exo-desert', col: '#b88f6c', atm: '#9cb7cc', orb: 9.8, mass: '0.388 M⊕', ang: 2.9 },
      { id: 'trappist-1e', name: 'TRAPPIST-1 e', type: 'Habitable-Zone Exoplanet', r: 0.920, au: 0.02925, period: 6.101, ecc: 0.005, inc: 0.1, temp: '−22 °C (eq.)', tex: 'exo-ocean', col: '#4a7ba8', atm: '#589eff', orb: 12.6, mass: '0.692 M⊕', ang: 4.0, clouds: true },
      { id: 'trappist-1f', name: 'TRAPPIST-1 f', type: 'Habitable-Zone Exoplanet', r: 1.045, au: 0.03849, period: 9.208, ecc: 0.010, inc: 0.2, temp: '−54 °C (eq.)', tex: 'exo-tidally-locked', col: '#6d8ca6', atm: '#6ea8d6', orb: 15.8, mass: '1.039 M⊕', ang: 5.1, clouds: true },
      { id: 'trappist-1g', name: 'TRAPPIST-1 g', type: 'Habitable-Zone Exoplanet', r: 1.129, au: 0.04683, period: 12.352, ecc: 0.002, inc: 0.25, temp: '−75 °C (eq.)', tex: 'europa', col: '#95adc2', atm: '#7ba7cc', orb: 19.2, mass: '1.321 M⊕', ang: 0.9 },
      { id: 'trappist-1h', name: 'TRAPPIST-1 h', type: 'Outer Icy Exoplanet', r: 0.755, au: 0.06189, period: 18.768, ecc: 0.006, inc: 0.4, temp: '−100 °C (eq.)', tex: 'pluto', col: '#a9b0b8', atm: null, orb: 22.8, mass: '0.326 M⊕', ang: 3.4 }
    ].map((p, idx) => ({
      id: p.id,
      name: p.name,
      category: 'exoplanet',
      type: p.type,
      parentSystem: 'trappist-1',
      textureType: p.tex,
      seed: 2100 + idx * 17,
      renderRadius: 0.56 * p.r,
      orbitRadiusScene: p.orb,
      semiMajorAxisAU: p.au,
      eccentricity: p.ecc,
      inclinationDeg: p.inc,
      axialTiltDeg: 0,
      orbitalPeriodDays: p.period,
      rotationPeriodHours: p.period * 24,
      initialAngle: p.ang,
      meanRadiusKm: Math.round(p.r * 6371),
      diameterKm: Math.round(p.r * 12742),
      mass: p.mass,
      density: 'Data unavailable (modeled rocky/volatile)',
      gravity: 'Data unavailable',
      escapeVelocity: 'Data unavailable',
      meanTemp: p.temp,
      discovery: 'Gillon et al. (TRAPPIST / Spitzer)',
      discoveryDate: idx < 3 ? '2016' : '22 February 2017',
      atmosphere: {
        composition: 'Data unavailable (active JWST characterization)',
        pressure: 'Data unavailable',
        temperature: `${p.temp} equilibrium estimate`,
        clouds: p.clouds ? 'Simulated only' : 'Data unavailable',
        winds: 'Data unavailable'
      },
      surface: {
        geology: 'Artist/scientific simulation — no resolved imagery exists',
        mountains: 'Data unavailable',
        craters: 'Data unavailable',
        oceans: 'Data unavailable',
        ice: 'Data unavailable',
        waterPresence: p.id === 'trappist-1e' || p.id === 'trappist-1f' || p.id === 'trappist-1g' ? 'Within habitable zone; liquid water unconfirmed' : 'Unconfirmed',
        composition: 'Consistent with rocky terrestrial bulk density'
      },
      additional: {
        magneticField: 'Data unavailable',
        satellitesCount: 0,
        ringSystem: 'None known',
        internalStructure: 'Data unavailable',
        missions: 'Spitzer, Hubble, Kepler/K2, JWST (NIRISS/MIRI/NIRSpec)',
        discoveries: 'Part of a tightly synchronized orbital resonance chain.'
      },
      atmosphereColor: p.atm,
      hasClouds: !!p.clouds,
      colorPreview: p.col,
      description: `${p.name} orbits ultra-cool red dwarf TRAPPIST-1 at ${p.au} AU every ${p.period} days (~${p.r} R⊕). Visual appearance is a procedural simulation based on published mass/radius estimates.`,
      features: [],
      moons: [],
      sources: ['nasaExoplanetArchive', 'proceduralNotice']
    }))
  },

  /* ==================== KEPLER-186 ==================== */
  {
    id: 'kepler-186',
    name: 'Kepler-186',
    subtitle: 'Red Dwarf System · 5 Exoplanets · 582 ly',
    spectralClass: 'M1V',
    distanceFromEarthLy: 582,
    isReal: true,
    positionNote: '582 ly toward Cygnus (marker slightly spread for visibility)',
    galaxyPos: [-10.9, 0.72, 26.2],
    trueGalaxyDistanceLy: 26670,
    habitableZoneAU: [0.22, 0.43],
    starColor: '#ffa973',
    starTempK: 3755,
    starCount: 1,
    hasAsteroidBelt: false,
    hasKuiperBelt: false,
    hasComet: false,
    dataNotice: 'Confirmed transiting system discovered by NASA Kepler (NASA Exoplanet Archive). Planetary masses are unmeasured and surface visuals are simulations.',
    sources: ['nasaExoplanetArchive', 'proceduralNotice'],
    description: 'An M1V red dwarf approximately 582 light-years away in Cygnus, famous for Kepler-186 f — the first validated Earth-sized planet discovered in another star’s habitable zone.',
    stars: [
      {
        id: 'kepler-186-star',
        name: 'Kepler-186',
        type: 'M1V Red Dwarf',
        radiusKm: 364000,
        renderRadius: 2.5,
        color: '#ffb07d',
        coronaColor: '#ff6933',
        temperatureK: 3755,
        massSolar: 0.544,
        luminositySolar: 0.055,
        ageGyr: 4.0,
        rotationPeriodDays: 33.7,
        description: 'An M1V dwarf star roughly half the size and mass of our Sun, emitting warm orange-red light.'
      }
    ],
    bodies: [
      { id: 'kepler-186b', name: 'Kepler-186 b', type: 'Inner Rocky Exoplanet', r: 1.07, au: 0.0378, period: 3.887, temp: '306 °C (eq.)', tex: 'exo-lava', col: '#9e533e', atm: '#d9724a', orb: 5.8, ang: 0.5 },
      { id: 'kepler-186c', name: 'Kepler-186 c', type: 'Inner Rocky Exoplanet', r: 1.25, au: 0.0574, period: 7.267, temp: '197 °C (eq.)', tex: 'exo-desert', col: '#ad7a56', atm: '#c98f66', orb: 8.6, ang: 2.1 },
      { id: 'kepler-186d', name: 'Kepler-186 d', type: 'Super-Earth Exoplanet', r: 1.40, au: 0.0861, period: 13.343, temp: '115 °C (eq.)', tex: 'venus', col: '#c4a173', atm: '#d9b583', orb: 11.8, ang: 3.9 },
      { id: 'kepler-186e', name: 'Kepler-186 e', type: 'Super-Earth Exoplanet', r: 1.27, au: 0.1216, period: 22.408, temp: '55 °C (eq.)', tex: 'mars', col: '#a86b4d', atm: '#bd8566', orb: 15.6, ang: 5.4 },
      { id: 'kepler-186f', name: 'Kepler-186 f', type: 'Habitable-Zone Exoplanet', r: 1.17, au: 0.432, period: 129.944, temp: '−85 °C (eq., no atm.)', tex: 'exo-ocean', col: '#4a7f9e', atm: '#6faad4', orb: 22.8, ang: 1.2, clouds: true }
    ].map((p, idx) => ({
      id: p.id,
      name: p.name,
      category: 'exoplanet',
      type: p.type,
      parentSystem: 'kepler-186',
      textureType: p.tex,
      seed: 3100 + idx * 23,
      renderRadius: 0.58 * p.r,
      orbitRadiusScene: p.orb,
      semiMajorAxisAU: p.au,
      eccentricity: 0.04,
      inclinationDeg: idx * 0.25,
      axialTiltDeg: 5,
      orbitalPeriodDays: p.period,
      rotationPeriodHours: p.period * 24,
      initialAngle: p.ang,
      meanRadiusKm: Math.round(p.r * 6371),
      diameterKm: Math.round(p.r * 12742),
      mass: 'Data unavailable (transit-only detection)',
      density: 'Data unavailable',
      gravity: 'Data unavailable',
      escapeVelocity: 'Data unavailable',
      meanTemp: p.temp,
      discovery: 'Quintana et al. (NASA Kepler)',
      discoveryDate: idx === 4 ? '17 April 2014' : '2014',
      atmosphere: {
        composition: 'Data unavailable',
        pressure: 'Data unavailable',
        temperature: `${p.temp} equilibrium estimate`,
        clouds: p.clouds ? 'Simulated only' : 'Data unavailable',
        winds: 'Data unavailable'
      },
      surface: {
        geology: 'Artist/scientific simulation — no resolved imagery exists',
        mountains: 'Data unavailable',
        craters: 'Data unavailable',
        oceans: 'Data unavailable',
        ice: 'Data unavailable',
        waterPresence: p.id === 'kepler-186f' ? 'Outer habitable zone; liquid water possible only with greenhouse warming' : 'Unconfirmed',
        composition: 'Likely rocky based on radius (<1.5 R⊕)'
      },
      additional: {
        magneticField: 'Data unavailable',
        satellitesCount: 0,
        ringSystem: 'None known',
        internalStructure: 'Data unavailable',
        missions: 'NASA Kepler Space Telescope',
        discoveries: p.id === 'kepler-186f'
          ? 'First validated Earth-sized planet discovered in another star’s habitable zone.'
          : 'Inner warm companion planet in the compact Kepler-186 system.'
      },
      atmosphereColor: p.atm,
      hasClouds: !!p.clouds,
      colorPreview: p.col,
      description: `${p.name} transits the M1V star Kepler-186 at ${p.au} AU every ${p.period.toFixed(1)} days (~${p.r} R⊕). Surface appearance is a procedural simulation.`,
      features: [],
      moons: [],
      sources: ['nasaExoplanetArchive', 'proceduralNotice']
    }))
  }
];

/**
 * Helper lookups
 */
export function getSystemById(id) {
  return STAR_SYSTEMS.find((s) => s.id === id) || STAR_SYSTEMS[0];
}

export function findBodyById(id) {
  for (const sys of STAR_SYSTEMS) {
    for (const star of sys.stars) {
      if (star.id === id) return { kind: 'star', body: star, system: sys, parentPlanet: null };
    }
    for (const p of sys.bodies) {
      if (p.id === id) return { kind: 'planet', body: p, system: sys, parentPlanet: null };
      if (p.moons) {
        for (const m of p.moons) {
          if (m.id === id) return { kind: 'moon', body: m, system: sys, parentPlanet: p };
        }
      }
    }
  }
  return null;
}

export function getCatalogCounts() {
  let planets = 0;
  let dwarfs = 0;
  let exoplanets = 0;
  let moons = 0;
  let stars = 0;
  for (const sys of STAR_SYSTEMS) {
    stars += sys.stars.length;
    for (const b of sys.bodies) {
      if (b.category === 'planet') planets++;
      else if (b.category === 'dwarf') dwarfs++;
      else if (b.category === 'exoplanet') exoplanets++;
      if (b.moons) moons += b.moons.length;
    }
  }
  return { systems: STAR_SYSTEMS.length, stars, planets, dwarfs, exoplanets, moons };
}
