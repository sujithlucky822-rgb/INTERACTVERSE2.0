/**
 * INTERACTVERSE — Multi-Scale Coordinate & Distance Manager
 *
 * Prevents floating-point precision loss across ~21 orders of magnitude
 * (from 105,700 ly galactic diameter down to meters above a planet's surface)
 * by maintaining dedicated local coordinate frames per exploration level:
 *
 *   GALAXY   : 1 scene unit = 1,000 ly (Milky Way ≈ 105.7 units wide)
 *   SYSTEM   : Local heliocentric frame centered at active star (0,0,0).
 *              Orbital radii are schematic/compressed so all worlds fit comfortably;
 *              physical distance is mapped monotonically from camera radial distance
 *              and explicitly tagged "Schematic Scale".
 *   PLANET   : Local planet-centric frame centered at (0,0,0), 1 scene unit = planet.radiusKm.
 *              Linear physical precision! Exact altitude = (d - 1) * planet.radiusKm.
 *   OVERVIEW : Same exact linear planet-centric frame (1 scene unit = planet.radiusKm),
 *              with tight safe orbital clearance for surface inspection.
 */

import { PHYSICAL_CONSTANTS } from '../data/AstronomyData.js';
import { clamp } from './Utils.js';

export const LEVELS = {
  GALAXY: 'GALAXY',
  SYSTEM: 'SYSTEM',
  PLANET: 'PLANET',
  OVERVIEW: 'OVERVIEW'
};

export const LEVEL_LABELS = {
  GALAXY: 'Galaxy View',
  SYSTEM: 'Solar System View',
  PLANET: 'Planet Exploration',
  OVERVIEW: 'Planetary Overview'
};

export const SCALE_LABELS = {
  GALAXY: 'Galactic',
  SYSTEM: 'Stellar System',
  PLANET: 'Planetary',
  OVERVIEW: 'Planetary Overview'
};

export const GALAXY_UNITS_PER_LY = 1 / 1000; // 1 scene unit = 1,000 ly

export class ScaleManager {
  constructor() {
    this.level = LEVELS.GALAXY;
    this.activeSystem = null;
    this.activeBody = null;
    this.targetName = 'Milky Way Galaxy';
    this.lastReadout = {
      level: LEVELS.GALAXY,
      levelLabel: LEVEL_LABELS.GALAXY,
      scaleLabel: SCALE_LABELS.GALAXY,
      targetName: 'Milky Way Galaxy',
      distanceValue: 130000,
      distanceUnit: 'ly',
      distanceFormatted: '130,000',
      altitudeFormatted: null,
      altitudeUnit: null,
      isSimulated: true,
      modeBadge: 'Simulated Galactic Scale',
      rawSceneDistance: 130
    };
  }

  setContext({ level, system = null, body = null, targetName = null }) {
    this.level = level;
    this.activeSystem = system;
    this.activeBody = body;
    if (targetName) this.targetName = targetName;
    else if (level === LEVELS.GALAXY) this.targetName = 'Milky Way Galaxy';
    else if (level === LEVELS.SYSTEM && system) this.targetName = system.name;
    else if (body) this.targetName = body.name;
  }

  /**
   * Compute live physical camera-to-target distance directly from current
   * Three.js scene camera & target coordinates.
   */
  computeReadout(cameraPos, targetPos, systemMaxOrbitAU = 39.5, systemMaxOrbitScene = 60.5) {
    const rawDist = cameraPos.distanceTo(targetPos);

    if (this.level === LEVELS.GALAXY) {
      const distLy = rawDist / GALAXY_UNITS_PER_LY;
      const fmt = this.formatPhysical(distLy, 'ly');
      this.lastReadout = {
        level: this.level,
        levelLabel: LEVEL_LABELS[this.level],
        scaleLabel: SCALE_LABELS[this.level],
        targetName: this.targetName,
        distanceValue: fmt.value,
        distanceUnit: fmt.unit,
        distanceFormatted: fmt.formatted,
        altitudeFormatted: null,
        altitudeUnit: null,
        isSimulated: true,
        modeBadge: 'Simulated Scale (1 u = 1,000 ly)',
        rawSceneDistance: rawDist
      };
      return this.lastReadout;
    }

    if (this.level === LEVELS.SYSTEM) {
      // If focused on a planet in system view, still provide clear radial distance mapping.
      const maxAU = Math.max(0.05, systemMaxOrbitAU);
      const maxScene = Math.max(8, systemMaxOrbitScene);
      const t = clamp(rawDist / (maxScene * 1.4), 0.0005, 8.0);
      // Smooth monotonic mapping anchored so r = maxScene corresponds near maxAU.
      const distAU = maxAU * Math.pow(t * 1.4, 1.35);
      const fmt = this.formatPhysical(distAU, 'AU');
      this.lastReadout = {
        level: this.level,
        levelLabel: LEVEL_LABELS[this.level],
        scaleLabel: SCALE_LABELS[this.level],
        targetName: this.targetName,
        distanceValue: fmt.value,
        distanceUnit: fmt.unit,
        distanceFormatted: fmt.formatted,
        altitudeFormatted: null,
        altitudeUnit: null,
        isSimulated: true,
        modeBadge: 'Schematic Scale (Compressed Orbits)',
        rawSceneDistance: rawDist
      };
      return this.lastReadout;
    }

    // PLANET & OVERVIEW: exact linear local coordinate frame (1 scene unit = radiusKm)
    const radiusKm = (this.activeBody && this.activeBody.meanRadiusKm) ? this.activeBody.meanRadiusKm : 6371;
    const centerDistKm = rawDist * radiusKm;
    const surfaceAltKm = Math.max(0, (rawDist - 1.0) * radiusKm);
    const distFmt = this.formatPhysical(centerDistKm, 'km');
    const altFmt = this.formatPhysical(surfaceAltKm, 'km');

    this.lastReadout = {
      level: this.level,
      levelLabel: LEVEL_LABELS[this.level],
      scaleLabel: SCALE_LABELS[this.level],
      targetName: this.targetName,
      distanceValue: distFmt.value,
      distanceUnit: distFmt.unit,
      distanceFormatted: distFmt.formatted,
      altitudeFormatted: altFmt.formatted,
      altitudeUnit: altFmt.unit,
      isSimulated: this.activeBody && this.activeBody.category === 'exoplanet',
      modeBadge: this.activeBody && this.activeBody.category === 'exoplanet'
        ? 'Linear Local Frame · Estimated Radius'
        : 'Physical Scale (1 u = R_body)',
      rawSceneDistance: rawDist
    };
    return this.lastReadout;
  }

  /**
   * Automatic unit conversion across ly, AU, km, and m.
   */
  formatPhysical(value, sourceUnit) {
    let km;
    if (sourceUnit === 'ly') km = value * PHYSICAL_CONSTANTS.LY_TO_KM;
    else if (sourceUnit === 'AU') km = value * PHYSICAL_CONSTANTS.AU_TO_KM;
    else if (sourceUnit === 'm') km = value / 1000;
    else km = value;

    const absKm = Math.abs(km);
    const lyVal = absKm / PHYSICAL_CONSTANTS.LY_TO_KM;
    const auVal = absKm / PHYSICAL_CONSTANTS.AU_TO_KM;

    if (sourceUnit === 'ly' && lyVal >= 0.01) {
      const decimals = lyVal >= 1000 ? 0 : lyVal >= 10 ? 1 : 2;
      return {
        value: km / PHYSICAL_CONSTANTS.LY_TO_KM,
        unit: 'ly',
        formatted: (km / PHYSICAL_CONSTANTS.LY_TO_KM).toLocaleString('en-US', { maximumFractionDigits: decimals })
      };
    }

    if (lyVal >= 0.1) {
      const decimals = lyVal >= 1000 ? 0 : lyVal >= 10 ? 1 : 2;
      return {
        value: km / PHYSICAL_CONSTANTS.LY_TO_KM,
        unit: 'ly',
        formatted: (km / PHYSICAL_CONSTANTS.LY_TO_KM).toLocaleString('en-US', { maximumFractionDigits: decimals })
      };
    }

    if (auVal >= 0.02) {
      const decimals = auVal >= 100 ? 0 : auVal >= 10 ? 1 : auVal >= 1 ? 2 : 3;
      return {
        value: km / PHYSICAL_CONSTANTS.AU_TO_KM,
        unit: 'AU',
        formatted: (km / PHYSICAL_CONSTANTS.AU_TO_KM).toLocaleString('en-US', { maximumFractionDigits: decimals })
      };
    }

    if (absKm >= 1.0) {
      const decimals = absKm >= 1000 ? 0 : absKm >= 10 ? 1 : 2;
      return {
        value: km,
        unit: 'km',
        formatted: km.toLocaleString('en-US', { maximumFractionDigits: decimals })
      };
    }

    const meters = km * PHYSICAL_CONSTANTS.KM_TO_M;
    return {
      value: meters,
      unit: 'm',
      formatted: Math.round(meters).toLocaleString('en-US')
    };
  }
}
