/**
 * INTERACTVERSE — Verified Data Sources & Rendering Quality Presets
 * Last catalog review: 2026-12-19 (Reference epoch: J2000.0 for Solar System elements).
 */

export const DATA_LAST_UPDATED = '2026-12-19';
export const SOLAR_EPOCH = 'J2000.0 (simplified mean Keplerian elements; not live ephemeris)';

export const DATA_SOURCES = {
  nasaFactSheet: {
    id: 'nasaFactSheet',
    name: 'NASA NSSDCA Planetary Fact Sheet (Metric)',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/',
    note: 'Mean planetary radii, masses, densities, surface gravity, escape velocity, orbital periods, inclinations, eccentricities, and atmospheric pressures.'
  },
  jplHorizons: {
    id: 'jplHorizons',
    name: 'NASA/JPL Solar System Dynamics (SSD)',
    url: 'https://ssd.jpl.nasa.gov/planets/approx_pos.html',
    note: 'Mean J2000 Keplerian orbital elements and major satellite characteristics.'
  },
  nasaExoplanetArchive: {
    id: 'nasaExoplanetArchive',
    name: 'NASA Exoplanet Archive (Caltech/IPAC)',
    url: 'https://exoplanetarchive.ipac.caltech.edu/',
    note: 'Confirmed orbital periods, semi-major axes, equilibrium estimates, and planetary radii for Alpha Centauri / Proxima Centauri, TRAPPIST-1, and Kepler-186.'
  },
  esaGaia: {
    id: 'esaGaia',
    name: 'ESA Gaia DR3 & Milky Way Structure Studies',
    url: 'https://www.cosmos.esa.int/web/gaia/dr3',
    note: 'Representative galactic scale (~105,700 ly diameter, ~26,670 ly Sun distance from Sagittarius A*). Spiral star positions in Level 1 are procedurally synthesized.'
  },
  iauGazetteer: {
    id: 'iauGazetteer',
    name: 'IAU / USGS Gazetteer of Planetary Nomenclature',
    url: 'https://planetarynames.wr.usgs.gov/',
    note: 'Verified planetary surface feature coordinates for Mars, Moon, Mercury, Venus, and Pluto.'
  },
  proceduralNotice: {
    id: 'proceduralNotice',
    name: 'INTERACTVERSE Procedural PBR Simulation',
    url: null,
    note: 'All 3D textures, cloud layers, nebulae, and exoplanet surfaces are generated procedurally in-browser for zero-dependency offline rendering. Visual orbital distances are compressed in Level 2 for clarity.'
  }
};

export const QUALITY_PRESETS = {
  LOW: {
    id: 'LOW',
    label: 'Low',
    maxPixelRatio: 1.0,
    antialias: false,
    bloom: false,
    galaxyStars: 22000,
    skyStars: 2500,
    asteroidCount: 450,
    kuiperCount: 400,
    nebulaCount: 45,
    systemPlanetSegs: [24, 18],
    planetSegs: [48, 36],
    overviewSegs: [64, 48],
    systemTexWidth: 256,
    planetTexWidth: 512,
    overviewTexWidth: 1024,
    enableClouds: true,
    enableAtmosphere: true
  },
  MEDIUM: {
    id: 'MEDIUM',
    label: 'Medium',
    maxPixelRatio: 1.5,
    antialias: true,
    bloom: true,
    bloomStrength: 0.42,
    galaxyStars: 55000,
    skyStars: 4500,
    asteroidCount: 1000,
    kuiperCount: 900,
    nebulaCount: 80,
    systemPlanetSegs: [32, 24],
    planetSegs: [64, 48],
    overviewSegs: [96, 64],
    systemTexWidth: 512,
    planetTexWidth: 1024,
    overviewTexWidth: 1024,
    enableClouds: true,
    enableAtmosphere: true
  },
  HIGH: {
    id: 'HIGH',
    label: 'High',
    maxPixelRatio: 2.0,
    antialias: true,
    bloom: true,
    bloomStrength: 0.55,
    galaxyStars: 95000,
    skyStars: 7000,
    asteroidCount: 1800,
    kuiperCount: 1400,
    nebulaCount: 120,
    systemPlanetSegs: [40, 28],
    planetSegs: [96, 64],
    overviewSegs: [128, 96],
    systemTexWidth: 512,
    planetTexWidth: 1024,
    overviewTexWidth: 2048,
    enableClouds: true,
    enableAtmosphere: true
  },
  ULTRA: {
    id: 'ULTRA',
    label: 'Ultra',
    maxPixelRatio: 2.0,
    antialias: true,
    bloom: true,
    bloomStrength: 0.65,
    galaxyStars: 135000,
    skyStars: 9500,
    asteroidCount: 2600,
    kuiperCount: 2200,
    nebulaCount: 160,
    systemPlanetSegs: [48, 32],
    planetSegs: [128, 96],
    overviewSegs: [160, 112],
    systemTexWidth: 512,
    planetTexWidth: 2048,
    overviewTexWidth: 2048,
    enableClouds: true,
    enableAtmosphere: true
  }
};
