/**
 * INTERACTVERSE — Scientific Planet & System Information Service
 * Joins AstronomyData with verified DataSources, provides global search,
 * and enforces honest "Data unavailable" defaults rather than fabricated values.
 */

import { GALAXY_DATA, STAR_SYSTEMS, findBodyById, getCatalogCounts } from '../data/AstronomyData.js';
import { DATA_LAST_UPDATED, DATA_SOURCES, SOLAR_EPOCH } from '../data/DataSources.js';

const UNAVAILABLE = 'Data unavailable';

function val(v, suffix = '') {
  if (v === null || v === undefined || v === '') return UNAVAILABLE;
  return suffix ? `${v}${suffix}` : String(v);
}

export class PlanetInformation {
  static getGalaxyDossier() {
    return {
      kind: 'galaxy',
      id: GALAXY_DATA.id,
      title: GALAXY_DATA.name,
      subtitle: GALAXY_DATA.classification,
      badge: 'Simulated 3D Structure',
      description: GALAXY_DATA.description,
      notice: GALAXY_DATA.dataNotice,
      tabs: {
        overview: [
          ['Classification', GALAXY_DATA.classification],
          ['Estimated Diameter', `~${GALAXY_DATA.diameterLy.toLocaleString('en-US')} light-years`],
          ['Thin Disk Thickness', `~${GALAXY_DATA.diskThicknessLy.toLocaleString('en-US')} light-years`],
          ['Estimated Stars', GALAXY_DATA.estimatedStars],
          ['Central Core', GALAXY_DATA.centralBlackHole],
          ['Solar System Offset', `~${GALAXY_DATA.sunDistanceFromCoreLy.toLocaleString('en-US')} ly from core`],
          ['Galactic Year', `~${GALAXY_DATA.galacticRotationPeriodMyr} million years`],
          ['Approximate Age', `~${GALAXY_DATA.ageGyr} billion years`]
        ],
        sources: GALAXY_DATA.sources.map((id) => DATA_SOURCES[id]).filter(Boolean)
      }
    };
  }

  static getSystemDossier(system) {
    const counts = {
      stars: system.stars.length,
      planets: system.bodies.filter((b) => b.category === 'planet' || b.category === 'exoplanet').length,
      dwarfs: system.bodies.filter((b) => b.category === 'dwarf').length,
      moons: system.bodies.reduce((sum, b) => sum + (b.moons ? b.moons.length : 0), 0)
    };
    return {
      kind: 'system',
      id: system.id,
      title: system.name,
      subtitle: system.subtitle,
      badge: system.id === 'solar' ? 'J2000 Reference' : 'Verified Exoplanet System',
      description: system.description,
      notice: system.dataNotice,
      tabs: {
        overview: [
          ['Spectral Class', val(system.spectralClass)],
          ['Distance from Earth', system.distanceFromEarthLy === 0 ? '0 ly (Home system)' : `${system.distanceFromEarthLy} light-years`],
          ['Galactic Position', val(system.positionNote)],
          ['Represented Stars', String(counts.stars)],
          ['Represented Planets', String(counts.planets)],
          ['Dwarf Planets', String(counts.dwarfs)],
          ['Major Moons Shown', String(counts.moons)],
          ['Habitable Zone (est.)', system.habitableZoneAU ? `${system.habitableZoneAU[0]} – ${system.habitableZoneAU[1]} AU` : UNAVAILABLE],
          ['Epoch Note', system.id === 'solar' ? SOLAR_EPOCH : 'Published catalog orbital elements']
        ],
        sources: system.sources.map((id) => DATA_SOURCES[id]).filter(Boolean)
      }
    };
  }

  static getStarDossier(star, system) {
    return {
      kind: 'star',
      id: star.id,
      title: star.name,
      subtitle: star.type,
      badge: `${system.name} Host Star`,
      description: star.description,
      notice: system.dataNotice,
      tabs: {
        overview: [
          ['Star Classification', val(star.type)],
          ['Parent System', system.name],
          ['Mean Radius', star.radiusKm ? `${star.radiusKm.toLocaleString('en-US')} km` : UNAVAILABLE],
          ['Photosphere Temp.', star.temperatureK ? `${star.temperatureK.toLocaleString('en-US')} K` : UNAVAILABLE],
          ['Mass', star.massSolar ? `${star.massSolar} M☉` : UNAVAILABLE],
          ['Luminosity', star.luminositySolar ? `${star.luminositySolar} L☉` : UNAVAILABLE],
          ['Approximate Age', star.ageGyr ? `~${star.ageGyr} billion years` : UNAVAILABLE],
          ['Rotation Period', star.rotationPeriodDays ? `~${star.rotationPeriodDays} days` : UNAVAILABLE]
        ],
        sources: system.sources.map((id) => DATA_SOURCES[id]).filter(Boolean)
      }
    };
  }

  static getBodyDossier(body, system, parentPlanet = null) {
    const isExo = body.category === 'exoplanet';
    const isMoon = body.category === 'moon';
    const atm = body.atmosphere || {};
    const surf = body.surface || {};
    const add = body.additional || {};

    return {
      kind: isMoon ? 'moon' : 'planet',
      id: body.id,
      body,
      system,
      parentPlanet,
      title: body.name,
      subtitle: body.type,
      badge: isExo ? 'Exoplanet · Simulated Surface' : isMoon ? `Moon of ${parentPlanet ? parentPlanet.name : 'Planet'}` : 'NASA/JPL Verified Data',
      colorPreview: body.colorPreview || '#7cb9ff',
      description: body.description,
      notice: isExo
        ? 'Orbital & radius values come from the NASA Exoplanet Archive. Surface imagery does not exist for exoplanets; 3D textures and elevations are procedural scientific simulations.'
        : 'Surface textures are procedurally generated for zero-dependency offline exploration. Physical and orbital metrics reflect NASA NSSDCA / JPL SSD reference values.',
      lastUpdated: DATA_LAST_UPDATED,
      tabs: {
        overview: [
          ['Object Type', val(body.type)],
          ['Parent System', system.name],
          ['Parent Body', parentPlanet ? parentPlanet.name : system.stars[0].name],
          ['Discovery', val(body.discovery || (isMoon ? 'Historic telescopic / spacecraft discovery' : UNAVAILABLE))],
          ['Discovery Date', val(body.discoveryDate)],
          ['Mean Temperature', val(body.meanTemp)]
        ],
        physical: [
          ['Mean Radius', body.meanRadiusKm ? `${body.meanRadiusKm.toLocaleString('en-US')} km` : UNAVAILABLE],
          ['Diameter', body.diameterKm ? `${body.diameterKm.toLocaleString('en-US')} km` : UNAVAILABLE],
          ['Mass', val(body.mass)],
          ['Mean Density', val(body.density)],
          ['Surface Gravity', val(body.gravity)],
          ['Escape Velocity', val(body.escapeVelocity)],
          ['Axial Tilt', body.axialTiltDeg !== undefined ? `${body.axialTiltDeg}°` : UNAVAILABLE]
        ],
        orbital: [
          [
            isMoon ? 'Mean Distance from Planet' : 'Semi-Major Axis',
            isMoon
              ? (body.semiMajorAxisKm ? `${body.semiMajorAxisKm.toLocaleString('en-US')} km` : UNAVAILABLE)
              : (body.semiMajorAxisAU ? `${body.semiMajorAxisAU} AU` : UNAVAILABLE)
          ],
          ['Orbital Period', body.orbitalPeriodDays ? `${body.orbitalPeriodDays.toLocaleString('en-US')} Earth days` : UNAVAILABLE],
          ['Rotation Period', body.rotationPeriodHours ? `${Math.abs(body.rotationPeriodHours).toLocaleString('en-US')} hrs${body.rotationPeriodHours < 0 ? ' (retrograde)' : ''}` : UNAVAILABLE],
          ['Orbital Eccentricity', body.eccentricity !== undefined ? String(body.eccentricity) : UNAVAILABLE],
          ['Orbital Inclination', body.inclinationDeg !== undefined ? `${body.inclinationDeg}°${body.retrograde ? ' (retrograde)' : ''}` : UNAVAILABLE],
          ['Reference Epoch', system.id === 'solar' ? SOLAR_EPOCH : 'Published discovery / refined fit']
        ],
        atmosphere: [
          ['Composition', val(atm.composition)],
          ['Surface Pressure', val(atm.pressure)],
          ['Thermal Regime', val(atm.temperature)],
          ['Cloud Systems', val(atm.clouds)],
          ['Wind Speeds', val(atm.winds)]
        ],
        surface: [
          ['Surface Geology', val(surf.geology)],
          ['Mountains', val(surf.mountains)],
          ['Craters / Basins', val(surf.craters)],
          ['Oceans / Liquids', val(surf.oceans)],
          ['Ice Presence', val(surf.ice)],
          ['Water Presence', val(surf.waterPresence)],
          ['Composition', val(surf.composition)]
        ],
        missions: [
          ['Magnetic Field', val(add.magneticField)],
          ['Natural Satellites', add.satellitesCount !== undefined ? String(add.satellitesCount) : UNAVAILABLE],
          ['Ring System', val(add.ringSystem)],
          ['Internal Structure', val(add.internalStructure)],
          ['Missions / Observatories', val(add.missions)],
          ['Key Discoveries', val(add.discoveries)]
        ],
        sources: (body.sources || []).map((id) => DATA_SOURCES[id]).filter(Boolean),
        features: body.features || []
      }
    };
  }

  static getById(id) {
    if (id === 'milky-way') return this.getGalaxyDossier();
    const sys = STAR_SYSTEMS.find((s) => s.id === id);
    if (sys) return this.getSystemDossier(sys);
    const found = findBodyById(id);
    if (!found) return null;
    if (found.kind === 'star') return this.getStarDossier(found.body, found.system);
    return this.getBodyDossier(found.body, found.system, found.parentPlanet);
  }

  /**
   * Instant client-side search across galaxies, star systems, stars, planets, moons, and features.
   */
  static search(query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return [];
    const results = [];

    if ('milky way galaxy'.includes(q)) {
      results.push({ id: 'milky-way', kind: 'galaxy', name: 'Milky Way Galaxy', meta: 'Level 1 · Galaxy View' });
    }

    for (const sys of STAR_SYSTEMS) {
      if (sys.name.toLowerCase().includes(q) || sys.subtitle.toLowerCase().includes(q)) {
        results.push({ id: sys.id, kind: 'system', systemId: sys.id, name: sys.name, meta: `Star System · ${sys.spectralClass}` });
      }
      for (const s of sys.stars) {
        if (s.name.toLowerCase().includes(q)) {
          results.push({ id: s.id, kind: 'star', systemId: sys.id, name: s.name, meta: `Star · ${sys.name}` });
        }
      }
      for (const b of sys.bodies) {
        if (b.name.toLowerCase().includes(q) || b.type.toLowerCase().includes(q)) {
          results.push({ id: b.id, kind: 'planet', systemId: sys.id, name: b.name, meta: `${b.type} · ${sys.name}` });
        }
        if (b.moons) {
          for (const m of b.moons) {
            if (m.name.toLowerCase().includes(q)) {
              results.push({ id: m.id, kind: 'moon', systemId: sys.id, name: m.name, meta: `Moon of ${b.name} · ${sys.name}` });
            }
          }
        }
        if (b.features) {
          for (const f of b.features) {
            if (f.name.toLowerCase().includes(q) || f.terrain.toLowerCase().includes(q)) {
              results.push({
                id: b.id,
                kind: 'feature',
                systemId: sys.id,
                featureName: f.name,
                name: f.name,
                meta: `${f.terrain} on ${b.name}`
              });
            }
          }
        }
      }
    }

    return results.slice(0, 24);
  }

  static getCounts() {
    return getCatalogCounts();
  }
}
