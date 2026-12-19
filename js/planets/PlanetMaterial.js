/**
 * INTERACTVERSE — Procedural PBR Planet Texture & Custom Shader Engine
 *
 * Generates seamless 3D-noise-driven equirectangular PBR texture sets
 * directly in the browser (100% offline, zero external image dependencies,
 * zero CORS or third-party licensing issues):
 *   - Albedo (map)
 *   - Normal Map (Sobel gradient from procedural elevation field)
 *   - Roughness Map (glossy liquid oceans vs rough continents/craters)
 *   - Emissive Map (Earth night-side cities, Io lava calderas, hot exoplanet magma)
 *   - Cloud Layer (dynamic drifting cyclonic decks)
 *   - Elevation / Hypsometric Relief Map (Level 4 inspection)
 *   - Thermal / Schematic Band Map (Level 4 inspection)
 *   - Concentric Ring Map (Saturn C/B/Cassini/A/Encke/F & Uranus narrow rings)
 *
 * Coordinate Alignment Guarantee:
 *   Matches Three.js SphereGeometry UV mapping EXACTLY:
 *     u = (lon + 180) / 360  -> canvasX = u * width
 *     lat = 90 - (canvasY / height) * 180
 *   So Mount Everest (27.99°N, 86.93°E), Olympus Mons (18.65°N, 133.8°W),
 *   Great Red Spot (22°S, 45°W), and Sputnik Planitia (25°N, 175°E)
 *   all render directly beneath their verified Level 4 pins!
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { clamp, createRng, fbm3D, lerp, pointInPoly, ridgedFbm3D, smoothstep, DEG2RAD } from '../core/Utils.js';

// Simplified recognizable Earth continental polygons [lon, lat]
const EARTH_POLYS = [
  // North America
  [[-168, 66], [-162, 71], [-140, 70], [-125, 70], [-110, 68], [-94, 70], [-82, 63], [-64, 60], [-56, 51], [-66, 44], [-71, 41], [-76, 35], [-81, 25], [-84, 30], [-97, 26], [-95, 19], [-88, 21], [-83, 10], [-78, 8], [-85, 10], [-93, 15], [-105, 20], [-114, 31], [-118, 34], [-124, 41], [-125, 49], [-134, 57], [-148, 61], [-162, 55]],
  // Greenland
  [[-46, 60], [-36, 66], [-20, 74], [-22, 82], [-48, 83], [-68, 79], [-55, 68]],
  // South America
  [[-78, 9], [-71, 11], [-62, 10], [-50, 1], [-35, -6], [-39, -15], [-43, -23], [-53, -33], [-63, -41], [-68, -55], [-74, -52], [-73, -38], [-71, -20], [-81, -5], [-79, 2]],
  // Eurasia (Europe + Asia + India + Arabia)
  [[-9, 38], [-9, 43], [-2, 43], [-4, 48], [2, 51], [8, 54], [10, 58], [5, 62], [18, 69], [32, 70], [44, 67], [60, 69], [80, 73], [112, 74], [142, 71], [175, 66], [160, 58], [142, 54], [136, 45], [129, 36], [122, 39], [120, 31], [122, 23], [110, 20], [109, 12], [103, 2], [99, 10], [95, 17], [88, 22], [80, 8], [73, 18], [67, 25], [56, 26], [59, 21], [44, 13], [35, 29], [36, 36], [27, 37], [26, 41], [19, 40], [14, 45], [16, 40], [10, 44], [3, 42], [-5, 36]],
  // UK & Ireland
  [[-6, 50], [2, 51], [1, 55], [-3, 59], [-7, 57], [-10, 52]],
  // Japan
  [[130, 31], [135, 34], [140, 36], [142, 40], [145, 44], [140, 43], [136, 37], [131, 33]],
  // Africa
  [[-17, 15], [-16, 21], [-10, 31], [-5, 35], [10, 37], [11, 33], [22, 32], [32, 31], [39, 22], [43, 12], [51, 11], [41, -2], [40, -14], [34, -24], [28, -33], [18, -34], [13, -20], [11, -5], [9, 4], [2, 6], [-8, 5], [-15, 11]],
  // Madagascar
  [[44, -25], [47, -25], [50, -14], [49, -12], [44, -18]],
  // Indonesia / SE Asia Islands
  [[95, 5], [104, -5], [118, -8], [120, -4], [109, 2], [99, 4]],
  // Australia
  [[114, -22], [122, -17], [132, -12], [142, -11], [149, -20], [153, -27], [150, -37], [139, -36], [128, -32], [115, -34], [113, -26]],
  // New Zealand
  [[167, -46], [174, -41], [178, -37], [173, -35], [170, -42]],
  // Antarctica
  [[-180, -72], [-150, -76], [-110, -74], [-70, -68], [-55, -64], [-30, -73], [0, -70], [45, -68], [90, -67], [135, -67], [170, -72], [180, -72], [180, -90], [-180, -90]]
];

function isEarthLand(lon, lat) {
  for (let i = 0; i < EARTH_POLYS.length; i++) {
    if (pointInPoly(lon, lat, EARTH_POLYS[i])) return true;
  }
  return false;
}

// Precompute crater list per seed for fast crater evaluation
function makeCraters(seed, count, minR = 0.04, maxR = 0.24) {
  const rng = createRng(seed);
  const list = [];
  for (let i = 0; i < count; i++) {
    const u = rng();
    const v = rng();
    const th = u * Math.PI * 2;
    const ph = Math.acos(2 * v - 1);
    const r = minR + Math.pow(rng(), 2.4) * (maxR - minR);
    list.push({
      x: Math.sin(ph) * Math.cos(th),
      y: Math.cos(ph),
      z: Math.sin(ph) * Math.sin(th),
      r,
      depth: 0.4 + rng() * 0.6,
      rays: rng() > 0.85
    });
  }
  return list;
}

function evalCraters(dx, dy, dz, craters) {
  let delta = 0;
  let rayBright = 0;
  for (let i = 0; i < craters.length; i++) {
    const c = craters[i];
    const dot = dx * c.x + dy * c.y + dz * c.z;
    // Fast reject using chord approximation
    if (dot < 1 - c.r * c.r * 1.4) continue;
    const dist = Math.sqrt(Math.max(0, 2 - 2 * dot));
    const q = dist / c.r;
    if (q < 1.35) {
      if (q < 0.82) {
        delta -= (1 - q * q / 0.6724) * c.depth * 0.28;
      } else if (q < 1.02) {
        const rim = Math.sin(((q - 0.82) / 0.2) * Math.PI);
        delta += rim * c.depth * 0.14;
      } else {
        const ejecta = 1 - (q - 1.02) / 0.33;
        delta += ejecta * c.depth * 0.04;
      }
      if (c.rays && q > 0.7 && q < 1.35) {
        rayBright += (1 - (q - 0.7) / 0.65) * 0.35;
      }
    }
  }
  return { delta, rayBright };
}

function hypsometricColor(h) {
  // Scientific elevation false-color ramp: deep navy -> cyan -> green -> ochre -> red -> white
  const t = clamp(h, 0, 1);
  if (t < 0.28) return [lerp(12, 34, t / 0.28), lerp(28, 128, t / 0.28), lerp(95, 195, t / 0.28)];
  if (t < 0.48) return [lerp(34, 72, (t - 0.28) / 0.2), lerp(128, 178, (t - 0.28) / 0.2), lerp(195, 120, (t - 0.28) / 0.2)];
  if (t < 0.68) return [lerp(72, 224, (t - 0.48) / 0.2), lerp(178, 188, (t - 0.48) / 0.2), lerp(120, 74, (t - 0.48) / 0.2)];
  if (t < 0.86) return [lerp(224, 176, (t - 0.68) / 0.18), lerp(188, 72, (t - 0.68) / 0.18), lerp(74, 48, (t - 0.68) / 0.18)];
  return [lerp(176, 245, (t - 0.86) / 0.14), lerp(72, 244, (t - 0.86) / 0.14), lerp(48, 248, (t - 0.86) / 0.14)];
}

function thermalColor(tNorm) {
  // Inferno/scientific thermal ramp
  const t = clamp(tNorm, 0, 1);
  if (t < 0.3) return [lerp(18, 92, t / 0.3), lerp(16, 28, t / 0.3), lerp(68, 148, t / 0.3)];
  if (t < 0.6) return [lerp(92, 212, (t - 0.3) / 0.3), lerp(28, 72, (t - 0.3) / 0.3), lerp(148, 74, (t - 0.3) / 0.3)];
  if (t < 0.85) return [lerp(212, 248, (t - 0.6) / 0.25), lerp(72, 186, (t - 0.6) / 0.25), lerp(74, 48, (t - 0.6) / 0.25)];
  return [lerp(248, 255, (t - 0.85) / 0.15), lerp(186, 250, (t - 0.85) / 0.15), lerp(48, 210, (t - 0.85) / 0.15)];
}

/**
 * Compute one pixel of planetary surface PBR properties.
 */
function samplePlanetPixel(type, lat, lon, dx, dy, dz, seed, craters, opts = {}) {
  const absLat = Math.abs(lat);
  const f1 = fbm3D(dx * 2.6, dy * 2.6, dz * 2.6, 5, seed);
  const f2 = fbm3D(dx * 7.2 + 3.1, dy * 7.2 - 1.4, dz * 7.2 + 2.2, 4, seed + 13);
  const ridge = ridgedFbm3D(dx * 5.0, dy * 5.0, dz * 5.0, 4, seed + 29);

  let r = 128, g = 128, b = 128;
  let height = f1;
  let rough = 0.82;
  let er = 0, eg = 0, eb = 0; // emissive
  let thermal = clamp(1 - absLat / 90, 0, 1);

  if (type === 'earth') {
    const warp = (f2 - 0.5) * 4.2;
    const isLand = isEarthLand(lon + warp, lat + warp * 0.55);
    const coastNoise = fbm3D(dx * 11, dy * 11, dz * 11, 3, seed + 71);
    const polarIce = absLat > 74 + (f1 - 0.5) * 14 || lat < -68 + (f1 - 0.5) * 7;

    if (polarIce) {
      r = 224 + f2 * 22;
      g = 232 + f2 * 18;
      b = 240 + f2 * 14;
      height = 0.62 + f2 * 0.1;
      rough = 0.72;
      thermal = 0.08 + f2 * 0.08;
    } else if (isLand) {
      const mountain = Math.pow(ridge, 1.55);
      // Elevate Himalayas & Andes regions roughly so topography matches reality!
      const himalaya = Math.exp(-Math.pow((lat - 30) / 8, 2) - Math.pow((lon - 86) / 14, 2)) * 0.42;
      const andes = Math.exp(-Math.pow((lat + 18) / 26, 2) - Math.pow((lon + 70) / 4.5, 2)) * 0.34;
      const rockies = Math.exp(-Math.pow((lat - 45) / 16, 2) - Math.pow((lon + 112) / 8, 2)) * 0.25;
      height = clamp(0.50 + f1 * 0.22 + mountain * 0.22 + himalaya + andes + rockies, 0.49, 1.0);
      rough = 0.84 + f2 * 0.12;

      // Aridity proxy (Sahara, Arabia, Outback, SW US)
      const sahara = Math.exp(-Math.pow((lat - 23) / 11, 2) - Math.pow((lon - 14) / 28, 2));
      const arabia = Math.exp(-Math.pow((lat - 23) / 8, 2) - Math.pow((lon - 47) / 10, 2));
      const outback = Math.exp(-Math.pow((lat + 24) / 9, 2) - Math.pow((lon - 134) / 14, 2));
      const desertBand = clamp((sahara + arabia + outback) * 1.15 + Math.exp(-Math.pow((absLat - 25) / 10, 2)) * (f1 - 0.32) * 0.4, 0, 1);

      // Lush green forest/plains vs golden desert vs alpine peaks
      const vegR = lerp(42, 74, f2);
      const vegG = lerp(88, 128, f1);
      const vegB = lerp(38, 52, f2);
      const desR = lerp(182, 214, f2);
      const desG = lerp(152, 178, f1);
      const desB = lerp(104, 128, f2);

      r = lerp(vegR, desR, desertBand);
      g = lerp(vegG, desG, desertBand);
      b = lerp(vegB, desB, desertBand);

      if (height > 0.72) {
        const rockMix = smoothstep(0.72, 0.84, height);
        r = lerp(r, 122, rockMix);
        g = lerp(g, 114, rockMix);
        b = lerp(b, 108, rockMix);
      }
      if (height > 0.85) {
        const snowMix = smoothstep(0.85, 0.94, height);
        r = lerp(r, 232, snowMix);
        g = lerp(g, 236, snowMix);
        b = lerp(b, 242, snowMix);
      }

      // Subtle night-side city lights clustered in populated regions (Europe, US, India, East Asia, Nile, SE Brazil)
      const pop =
        Math.exp(-Math.pow((lat - 49) / 8, 2) - Math.pow((lon - 11) / 14, 2)) +
        Math.exp(-Math.pow((lat - 39) / 7, 2) - Math.pow((lon + 78) / 10, 2)) +
        Math.exp(-Math.pow((lat - 36) / 6, 2) - Math.pow((lon + 119) / 6, 2)) +
        Math.exp(-Math.pow((lat - 23) / 9, 2) - Math.pow((lon - 79) / 8, 2)) +
        Math.exp(-Math.pow((lat - 34) / 8, 2) - Math.pow((lon - 117) / 10, 2)) +
        Math.exp(-Math.pow((lat - 36) / 4, 2) - Math.pow((lon - 139) / 4, 2)) +
        Math.exp(-Math.pow((lat - 30) / 4, 2) - Math.pow((lon - 31) / 3, 2)) +
        Math.exp(-Math.pow((lat + 22) / 5, 2) - Math.pow((lon + 46) / 5, 2)) * 0.7;
      const citySpark = Math.max(0, coastNoise - 0.50) * 2.2 * Math.min(1, pop);
      if (citySpark > 0.14) {
        const glow = Math.min(1, (citySpark - 0.14) * 2.1);
        er = Math.round(255 * glow);
        eg = Math.round(205 * glow);
        eb = Math.round(115 * glow);
      }
      thermal = clamp(0.92 - absLat / 95 + desertBand * 0.18 - height * 0.25, 0, 1);
    } else {
      // Oceans with shallow shelf glow and deep bathymetry
      const depth = clamp(coastNoise * 0.65 + f1 * 0.35, 0, 1);
      height = 0.08 + depth * 0.34;
      rough = 0.26 + f2 * 0.08;
      r = lerp(8, 26, depth);
      g = lerp(26, 78, depth);
      b = lerp(68, 146, depth);
      thermal = clamp(0.76 - absLat / 105 + f1 * 0.08, 0.12, 0.92);
    }
  } else if (type === 'mars') {
    const cr = evalCraters(dx, dy, dz, craters);
    // Real approximate landmark placement
    const valles = Math.exp(-Math.pow((lat + 13.9) / 3.2, 2) - Math.pow((lon + 59.2) / 18, 2));
    const olympus = Math.exp(-Math.pow((lat - 18.65) / 4.2, 2) - Math.pow((lon + 133.8) / 4.6, 2));
    const hellas = Math.exp(-Math.pow((lat + 42.4) / 10, 2) - Math.pow((lon - 70.5) / 14, 2));
    const syrtis = Math.exp(-Math.pow((lat - 9) / 11, 2) - Math.pow((lon - 67) / 8, 2));

    height = clamp(0.45 + f1 * 0.32 + ridge * 0.14 + cr.delta + olympus * 0.38 - valles * 0.34 - hellas * 0.26, 0, 1);
    const polar = absLat > 81 + (f2 - 0.5) * 6;
    if (polar) {
      r = 228; g = 222; b = 216;
      rough = 0.78;
      thermal = 0.08;
    } else {
      const darkBasalt = clamp(syrtis * 0.8 + smoothstep(0.55, 0.85, 1 - f1) * 0.52 + valles * 0.35, 0, 1);
      r = lerp(206, 114, darkBasalt) + (f2 - 0.5) * 24 + hellas * 28;
      g = lerp(114, 62, darkBasalt) + (f2 - 0.5) * 16 + hellas * 22;
      b = lerp(74, 44, darkBasalt) + (f2 - 0.5) * 12;
      rough = 0.9;
      thermal = clamp(0.75 - absLat / 100 + f1 * 0.12 - hellas * 0.08, 0.1, 0.9);
    }
  } else if (type === 'venus') {
    const band = Math.sin(lat * 0.11 + (f1 - 0.5) * 2.8) * 0.5 + 0.5;
    const chevron = fbm3D(dx * 2.2 + Math.abs(dy) * 1.4, dy * 6.0, dz * 2.2, 5, seed + 5);
    const mix = band * 0.45 + chevron * 0.55;
    r = lerp(188, 240, mix);
    g = lerp(146, 206, mix);
    b = lerp(84, 134, mix);
    height = 0.4 + mix * 0.35;
    rough = 0.62;
    thermal = clamp(0.88 - absLat / 380 + (f1 - 0.5) * 0.08, 0.6, 1.0);
  } else if (type === 'mercury' || type === 'moon' || type === 'ceres') {
    const cr = evalCraters(dx, dy, dz, craters);
    height = clamp(0.45 + f1 * 0.28 + ridge * 0.12 + cr.delta, 0, 1);
    rough = 0.92;
    if (type === 'moon') {
      // Dark basalt maria placed roughly at real lunar coordinates
      const mImbrium = Math.exp(-Math.pow((lat - 33) / 16, 2) - Math.pow((lon + 16) / 18, 2));
      const mTranq = Math.exp(-Math.pow((lat - 8.5) / 12, 2) - Math.pow((lon - 31) / 14, 2));
      const mProc = Math.exp(-Math.pow((lat - 18) / 26, 2) - Math.pow((lon + 57) / 18, 2));
      const mSeren = Math.exp(-Math.pow((lat - 28) / 12, 2) - Math.pow((lon - 18) / 12, 2));
      const mare = clamp((mImbrium + mTranq + mProc + mSeren) * 0.85, 0, 1);
      const base = lerp(188, 92, mare) + (f2 - 0.5) * 26 + cr.rayBright * 75 + cr.delta * 60;
      r = base; g = base * 0.99; b = base * 0.97;
    } else if (type === 'mercury') {
      const caloris = Math.exp(-Math.pow((lat - 30.5) / 13, 2) - Math.pow((lon + 170) / 15, 2)) * 0.45;
      const base = 112 + f1 * 62 + cr.delta * 90 + cr.rayBright * 55 + caloris * 28;
      r = base * 1.03; g = base * 0.98; b = base * 0.92;
      thermal = clamp(0.92 - absLat / 125 + f1 * 0.1, 0.2, 1.0);
    } else {
      // Ceres with bright Occator Crater salt faculae
      const occator = Math.exp(-Math.pow((lat - 19.8) / 2.2, 2) - Math.pow((lon + 120.7) / 2.2, 2));
      const base = 98 + f1 * 48 + cr.delta * 80 + occator * 145;
      r = base; g = base * 0.98; b = base * 0.94;
    }
  } else if (type === 'jupiter') {
    const turb = fbm3D(dx * 3.8, dy * 12.0, dz * 3.8, 5, seed) - 0.5;
    const warpLat = lat + turb * 7.8;
    const b1 = Math.sin(warpLat * 0.26);
    const b2 = Math.cos(warpLat * 0.13 + 0.6);
    const bandMix = clamp(0.5 + b1 * 0.34 + b2 * 0.22 + (f2 - 0.5) * 0.22, 0, 1);

    // Great Red Spot at 22° S, 45° W!
    const dLat = (lat + 22.0) / 6.2;
    const dLon = (((lon + 45.0) + 540) % 360 - 180) / 12.5;
    const grsDist = Math.hypot(dLat, dLon);
    const grs = grsDist < 1.15 ? smoothstep(1.15, 0.15, grsDist) : 0;
    const grsSwirl = grs * (0.65 + 0.35 * Math.sin(grsDist * 14 - Math.atan2(dLat, dLon) * 2));

    const zoneR = 232, zoneG = 216, zoneB = 192;
    const beltR = 178, beltG = 118, beltB = 82;
    r = lerp(beltR, zoneR, bandMix);
    g = lerp(beltG, zoneG, bandMix);
    b = lerp(beltB, zoneB, bandMix);

    // Polar bluish-grey toning
    const pole = smoothstep(55, 86, absLat);
    r = lerp(r, 118, pole * 0.65);
    g = lerp(g, 126, pole * 0.65);
    b = lerp(b, 140, pole * 0.55);

    // Mix Great Red Spot
    r = lerp(r, 206, grsSwirl * 0.92);
    g = lerp(g, 82, grsSwirl * 0.92);
    b = lerp(b, 56, grsSwirl * 0.92);
    height = 0.45 + bandMix * 0.25 + grs * 0.18;
    rough = 0.68;
    thermal = clamp(0.45 + bandMix * 0.3 + grs * 0.2 - pole * 0.25, 0.15, 0.95);
  } else if (type === 'saturn') {
    const turb = fbm3D(dx * 2.5, dy * 10.0, dz * 2.5, 4, seed) - 0.5;
    const warpLat = lat + turb * 3.5;
    const band = clamp(0.5 + Math.sin(warpLat * 0.22) * 0.3 + Math.cos(warpLat * 0.09) * 0.2, 0, 1);
    const pole = smoothstep(62, 88, absLat);
    r = lerp(196, 236, band) - pole * 48;
    g = lerp(172, 216, band) - pole * 32;
    b = lerp(128, 174, band) - pole * 6;
    height = 0.48 + band * 0.12;
    rough = 0.66;
    thermal = clamp(0.42 + band * 0.22 - pole * 0.18, 0.15, 0.85);
  } else if (type === 'uranus') {
    const haze = smoothstep(35, 88, absLat);
    const subtle = Math.sin(lat * 0.14) * 0.08 + (f1 - 0.5) * 0.08;
    r = 128 + subtle * 60 + haze * 38;
    g = 208 + subtle * 40 + haze * 28;
    b = 216 + subtle * 35 + haze * 22;
    height = 0.5 + subtle;
    rough = 0.58;
    thermal = clamp(0.22 + haze * 0.15, 0.1, 0.5);
  } else if (type === 'neptune') {
    const turb = (fbm3D(dx * 3.2, dy * 11.0, dz * 3.2, 4, seed) - 0.5) * 5.0;
    const band = Math.sin((lat + turb) * 0.21) * 0.5 + 0.5;
    const streak = smoothstep(0.68, 0.90, f2);
    const gds = Math.hypot((lat + 20) / 5.5, (((lon - 25) + 540) % 360 - 180) / 11);
    const storm = gds < 1.0 ? smoothstep(1.0, 0.2, gds) : 0;
    r = lerp(34, 62, band) + streak * 110 - storm * 18;
    g = lerp(74, 118, band) + streak * 115 - storm * 24;
    b = lerp(178, 232, band) + streak * 25 - storm * 28;
    height = 0.5 + band * 0.12 + streak * 0.12;
    rough = 0.55;
    thermal = clamp(0.25 + band * 0.22, 0.1, 0.6);
  } else if (type === 'pluto') {
    const sputnik = Math.exp(-Math.pow((lat - 25) / 16, 2) - Math.pow((((lon - 175) + 540) % 360 - 180) / 18, 2));
    const cthulhu = Math.exp(-Math.pow((lat + 6) / 14, 2) - Math.pow((lon - 85) / 40, 2));
    const baseR = lerp(182, 108, cthulhu) + (f1 - 0.5) * 32;
    const baseG = lerp(158, 72, cthulhu) + (f1 - 0.5) * 26;
    const baseB = lerp(136, 58, cthulhu) + (f1 - 0.5) * 20;
    r = lerp(baseR, 234, clamp(sputnik * 1.15, 0, 1));
    g = lerp(baseG, 226, clamp(sputnik * 1.15, 0, 1));
    b = lerp(baseB, 214, clamp(sputnik * 1.15, 0, 1));
    height = clamp(0.5 + f1 * 0.26 - sputnik * 0.22 + ridge * 0.18, 0, 1);
    rough = 0.85;
  } else if (type === 'io') {
    const caldera = smoothstep(0.76, 0.90, f2);
    r = lerp(218, 240, f1) - caldera * 185;
    g = lerp(192, 134, f2) - caldera * 120;
    b = lerp(62, 48, f1) - caldera * 35;
    if (caldera > 0.35) {
      er = 255; eg = Math.round(120 * caldera); eb = 22;
    }
    height = 0.5 + f1 * 0.25 - caldera * 0.2;
    rough = 0.84;
  } else if (type === 'europa' || type === 'enceladus') {
    const lineae = Math.pow(ridge, 3.0);
    r = type === 'enceladus' ? lerp(228, 165, lineae) : lerp(212, 148, lineae);
    g = type === 'enceladus' ? lerp(236, 198, lineae) : lerp(206, 112, lineae);
    b = type === 'enceladus' ? lerp(244, 228, lineae) : lerp(196, 86, lineae);
    height = 0.55 - lineae * 0.18 + f2 * 0.08;
    rough = 0.38 + lineae * 0.4;
  } else if (type === 'ganymede' || type === 'callisto') {
    const cr = evalCraters(dx, dy, dz, craters);
    const groove = Math.sin(f1 * 18 + ridge * 8) * 0.5 + 0.5;
    const base = type === 'callisto' ? 88 + f1 * 56 + cr.delta * 90 + cr.rayBright * 85 : 108 + f1 * 62 + groove * 24 + cr.delta * 70;
    r = base * 1.04; g = base * 0.98; b = base * 0.90;
    height = clamp(0.48 + f1 * 0.25 + cr.delta, 0, 1);
    rough = 0.86;
  } else if (type === 'titan') {
    const band = Math.sin(lat * 0.09 + f1 * 2.1) * 0.5 + 0.5;
    r = lerp(198, 224, band);
    g = lerp(142, 166, band);
    b = lerp(68, 86, band);
    height = 0.5 + band * 0.12;
    rough = 0.65;
  } else if (type === 'exo-lava') {
    const crack = smoothstep(0.68, 0.86, ridge);
    r = lerp(64, 108, f1) + crack * 185;
    g = lerp(42, 68, f1) + crack * 98;
    b = lerp(38, 52, f1) + crack * 24;
    if (crack > 0.2) {
      er = Math.round(255 * crack);
      eg = Math.round(98 * crack);
      eb = Math.round(18 * crack);
    }
    height = 0.48 + f1 * 0.3 - crack * 0.2;
    rough = lerp(0.92, 0.35, crack);
    thermal = clamp(0.62 + crack * 0.38, 0.4, 1.0);
  } else if (type === 'exo-desert') {
    const dunes = f1 * 0.65 + ridge * 0.35;
    r = lerp(142, 208, dunes);
    g = lerp(96, 154, dunes);
    b = lerp(68, 108, dunes);
    height = dunes;
    rough = 0.88;
  } else if (type === 'exo-ocean') {
    const land = smoothstep(0.57, 0.64, f1);
    const ice = absLat > 72 + (f2 - 0.5) * 14;
    if (ice) {
      r = 216; g = 228; b = 240; rough = 0.7; height = 0.6;
    } else if (land > 0.2) {
      r = lerp(24, 96, land) + f2 * 30;
      g = lerp(74, 118, land) + f2 * 26;
      b = lerp(128, 76, land);
      rough = 0.82;
      height = 0.5 + land * 0.3;
    } else {
      r = 16 + f2 * 22; g = 62 + f1 * 48; b = 128 + f1 * 56;
      rough = 0.25;
      height = 0.25 + f1 * 0.15;
    }
  } else if (type === 'exo-tidally-locked') {
    // Eyeball world: warm open ocean facing substellar point (lon=0, lat=0), icy terminator ring
    const subDist = Math.acos(clamp(Math.cos(lat * DEG2RAD) * Math.cos(lon * DEG2RAD), -1, 1)) / Math.PI;
    const iceLine = 0.40 + (f1 - 0.5) * 0.12;
    if (subDist < iceLine) {
      const land = smoothstep(0.60, 0.68, f1);
      if (land > 0.2) {
        r = 78 + f2 * 40; g = 98 + f2 * 32; b = 88 + f2 * 28; rough = 0.82; height = 0.56 + land * 0.25;
      } else {
        r = 24; g = 88 + (1 - subDist) * 40; b = 152 + f2 * 30; rough = 0.24; height = 0.28;
      }
      thermal = clamp(0.95 - subDist * 1.1, 0.2, 0.95);
    } else {
      r = 188 + f2 * 38; g = 204 + f2 * 34; b = 222 + f2 * 26; rough = 0.72; height = 0.58 + f1 * 0.12;
      thermal = clamp(0.28 - (subDist - iceLine) * 0.45, 0.04, 0.32);
    }
  } else {
    const base = 110 + f1 * 70 + ridge * 30;
    r = base; g = base * 0.95; b = base * 0.88;
    height = f1;
  }

  return {
    r: clamp(Math.round(r), 0, 255),
    g: clamp(Math.round(g), 0, 255),
    b: clamp(Math.round(b), 0, 255),
    height: clamp(height, 0, 1),
    rough: clamp(Math.round(rough * 255), 0, 255),
    er, eg, eb,
    thermal: clamp(thermal, 0, 1)
  };
}

/**
 * Generates a full PBR CanvasTexture bundle for a body.
 * Supports non-blocking chunked generation (`async: true`) for crisp 1024/2048 maps!
 */
export function generatePlanetTextureSet(body, width = 512, opts = {}) {
  const height = Math.max(64, Math.floor(width * 0.5));
  const seed = body.seed || 101;
  const type = body.textureType || 'mercury';
  const includePBR = !!opts.includePBR;
  const includeLayers = !!opts.includeLayers;
  const includeClouds = !!body.hasClouds && includePBR;
  const includeEmissive = type === 'earth' || type === 'io' || type === 'exo-lava';

  const makeCanvas = () => {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    return c;
  };

  const cMap = makeCanvas();
  const ctxMap = cMap.getContext('2d');
  const imgMap = ctxMap.createImageData(width, height);

  const cRough = includePBR ? makeCanvas() : null;
  const ctxRough = cRough ? cRough.getContext('2d') : null;
  const imgRough = ctxRough ? ctxRough.createImageData(width, height) : null;

  const cEm = includeEmissive ? makeCanvas() : null;
  const ctxEm = cEm ? cEm.getContext('2d') : null;
  const imgEm = ctxEm ? ctxEm.createImageData(width, height) : null;

  const cNorm = includePBR ? makeCanvas() : null;
  const ctxNorm = cNorm ? cNorm.getContext('2d') : null;
  const imgNorm = ctxNorm ? ctxNorm.createImageData(width, height) : null;

  const cTopo = includeLayers ? makeCanvas() : null;
  const ctxTopo = cTopo ? cTopo.getContext('2d') : null;
  const imgTopo = ctxTopo ? ctxTopo.createImageData(width, height) : null;

  const cTherm = includeLayers ? makeCanvas() : null;
  const ctxTherm = cTherm ? cTherm.getContext('2d') : null;
  const imgTherm = ctxTherm ? ctxTherm.createImageData(width, height) : null;

  const cCloud = includeClouds ? makeCanvas() : null;
  const ctxCloud = cCloud ? cCloud.getContext('2d') : null;
  const imgCloud = ctxCloud ? ctxCloud.createImageData(width, height) : null;

  const heightBuf = includePBR ? new Float32Array(width * height) : null;

  const craterCount = type === 'mercury' || type === 'moon' || type === 'ceres' || type === 'callisto' ? 28 : type === 'mars' || type === 'ganymede' ? 16 : 0;
  const craters = craterCount > 0 ? makeCraters(seed + 99, craterCount, 0.05, 0.25) : [];

  const renderRows = (yStart, yEnd) => {
    for (let y = yStart; y < yEnd; y++) {
      const v = (y + 0.5) / height;
      const lat = 90 - v * 180;
      const theta = (90 - lat) * DEG2RAD;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      for (let x = 0; x < width; x++) {
        const u = (x + 0.5) / width;
        const lon = u * 360 - 180;
        const phi = (lon + 180) * DEG2RAD;
        const dx = -Math.cos(phi) * sinT;
        const dy = cosT;
        const dz = Math.sin(phi) * sinT;

        const p = samplePlanetPixel(type, lat, lon, dx, dy, dz, seed, craters);
        const idx = (y * width + x) * 4;

        imgMap.data[idx] = p.r;
        imgMap.data[idx + 1] = p.g;
        imgMap.data[idx + 2] = p.b;
        imgMap.data[idx + 3] = 255;

        if (heightBuf) heightBuf[y * width + x] = p.height;

        if (imgRough) {
          imgRough.data[idx] = p.rough;
          imgRough.data[idx + 1] = p.rough;
          imgRough.data[idx + 2] = p.rough;
          imgRough.data[idx + 3] = 255;
        }

        if (imgEm) {
          imgEm.data[idx] = p.er;
          imgEm.data[idx + 1] = p.eg;
          imgEm.data[idx + 2] = p.eb;
          imgEm.data[idx + 3] = 255;
        }

        if (imgTopo) {
          const [tr, tg, tb] = hypsometricColor(p.height);
          imgTopo.data[idx] = tr;
          imgTopo.data[idx + 1] = tg;
          imgTopo.data[idx + 2] = tb;
          imgTopo.data[idx + 3] = 255;
        }

        if (imgTherm) {
          const [hr, hg, hb] = thermalColor(p.thermal);
          imgTherm.data[idx] = hr;
          imgTherm.data[idx + 1] = hg;
          imgTherm.data[idx + 2] = hb;
          imgTherm.data[idx + 3] = 255;
        }

        if (imgCloud) {
          const cn = fbm3D(dx * 3.8 + 1.2, dy * 5.2, dz * 3.8 - 0.9, 5, seed + 505);
          const swirl = fbm3D(dx * 8.0 + cn * 1.4, dy * 8.0, dz * 8.0 - cn * 1.4, 3, seed + 707);
          const cloudVal = type === 'venus'
            ? smoothstep(0.32, 0.78, cn * 0.6 + swirl * 0.4) * 0.85
            : smoothstep(0.49, 0.76, cn * 0.65 + swirl * 0.35);
          const alpha = clamp(Math.round(cloudVal * 235), 0, 255);
          if (type === 'venus') {
            imgCloud.data[idx] = 242; imgCloud.data[idx + 1] = 216; imgCloud.data[idx + 2] = 158;
          } else {
            imgCloud.data[idx] = 246; imgCloud.data[idx + 1] = 250; imgCloud.data[idx + 2] = 255;
          }
          imgCloud.data[idx + 3] = alpha;
        }
      }
    }
  };

  const buildNormalsAndTextures = () => {
    ctxMap.putImageData(imgMap, 0, 0);
    const mapTex = new THREE.CanvasTexture(cMap);
    mapTex.colorSpace = THREE.SRGBColorSpace;
    mapTex.anisotropy = 4;

    const bundle = { map: mapTex, normalMap: null, roughnessMap: null, emissiveMap: null, cloudMap: null, topoMap: null, thermalMap: null, width };

    if (imgNorm && heightBuf) {
      const strength = type === 'jupiter' || type === 'saturn' || type === 'uranus' || type === 'neptune' ? 1.1 : 3.2;
      for (let y = 0; y < height; y++) {
        const yU = Math.max(0, y - 1);
        const yD = Math.min(height - 1, y + 1);
        for (let x = 0; x < width; x++) {
          const xL = (x - 1 + width) % width;
          const xR = (x + 1) % width;
          const dx = (heightBuf[y * width + xR] - heightBuf[y * width + xL]) * strength;
          const dy = (heightBuf[yD * width + x] - heightBuf[yU * width + x]) * strength;
          const nx = -dx;
          const ny = -dy;
          const nz = 1.0;
          const invLen = 1.0 / Math.hypot(nx, ny, nz);
          const idx = (y * width + x) * 4;
          imgNorm.data[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
          imgNorm.data[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
          imgNorm.data[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
          imgNorm.data[idx + 3] = 255;
        }
      }
      ctxNorm.putImageData(imgNorm, 0, 0);
      const nt = new THREE.CanvasTexture(cNorm);
      nt.anisotropy = 4;
      bundle.normalMap = nt;
    }

    if (imgRough) {
      ctxRough.putImageData(imgRough, 0, 0);
      bundle.roughnessMap = new THREE.CanvasTexture(cRough);
    }

    if (imgEm) {
      ctxEm.putImageData(imgEm, 0, 0);
      const et = new THREE.CanvasTexture(cEm);
      et.colorSpace = THREE.SRGBColorSpace;
      bundle.emissiveMap = et;
    }

    if (imgCloud) {
      ctxCloud.putImageData(imgCloud, 0, 0);
      const ct = new THREE.CanvasTexture(cCloud);
      ct.colorSpace = THREE.SRGBColorSpace;
      bundle.cloudMap = ct;
    }

    if (imgTopo) {
      ctxTopo.putImageData(imgTopo, 0, 0);
      const tt = new THREE.CanvasTexture(cTopo);
      tt.colorSpace = THREE.SRGBColorSpace;
      bundle.topoMap = tt;
    }

    if (imgTherm) {
      ctxTherm.putImageData(imgTherm, 0, 0);
      const tht = new THREE.CanvasTexture(cTherm);
      tht.colorSpace = THREE.SRGBColorSpace;
      bundle.thermalMap = tht;
    }

    return bundle;
  };

  if (!opts.async) {
    renderRows(0, height);
    return buildNormalsAndTextures();
  }

  // Non-blocking chunked generation using requestAnimationFrame slices
  return new Promise((resolve) => {
    const chunkRows = width >= 2048 ? 24 : 48;
    let y = 0;
    const step = () => {
      if (opts.signal && opts.signal.aborted) {
        resolve(null);
        return;
      }
      const nextY = Math.min(height, y + chunkRows);
      renderRows(y, nextY);
      y = nextY;
      if (opts.onProgress) opts.onProgress(y / height);
      if (y < height) {
        window.requestAnimationFrame(step);
      } else {
        resolve(buildNormalsAndTextures());
      }
    };
    window.requestAnimationFrame(step);
  });
}

/**
 * Generates radial ring texture for Saturn or Uranus.
 */
export function generateRingTexture(style = 'saturn') {
  const width = 512;
  const height = 16;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rng = createRng(style === 'saturn' ? 6069 : 7079);

  for (let x = 0; x < width; x++) {
    const t = x / (width - 1);
    let r = 215, g = 196, b = 164, a = 0;
    if (style === 'saturn') {
      const fine = 0.72 + 0.28 * Math.sin(t * 210) * Math.cos(t * 87) + (rng() - 0.5) * 0.14;
      if (t < 0.14) {
        // C ring (faint dusky inner ring)
        a = smoothstep(0.0, 0.06, t) * 0.28 * fine;
        r = 162; g = 148; b = 128;
      } else if (t < 0.58) {
        // B ring (bright dense golden-ivory ring)
        a = (0.72 + 0.22 * Math.sin(t * 42)) * fine;
        r = lerp(206, 240, fine);
        g = lerp(188, 224, fine);
        b = lerp(152, 186, fine);
      } else if (t < 0.65) {
        // Cassini Division (crisp dark gap!)
        a = 0.05;
        r = 90; g = 86; b = 80;
      } else if (t < 0.90) {
        // A ring with Encke gap around t = 0.84
        const encke = Math.abs(t - 0.84) < 0.012 ? 0.08 : 1.0;
        a = 0.62 * fine * encke;
        r = 212; g = 198; b = 172;
      } else if (t > 0.94 && t < 0.965) {
        // Delicate outer F ring
        a = 0.34;
        r = 224; g = 214; b = 196;
      }
    } else {
      // Uranus narrow icy rings
      const bands = [0.12, 0.28, 0.44, 0.56, 0.72, 0.89];
      for (const bp of bands) {
        const d = Math.abs(t - bp);
        if (d < 0.016) a = Math.max(a, (1 - d / 0.016) * 0.42);
      }
      r = 168; g = 218; b = 228;
    }

    ctx.fillStyle = `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${clamp(a, 0, 1).toFixed(3)})`;
    ctx.fillRect(x, 0, 1, height);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Custom GLSL Rayleigh/Fresnel Atmospheric Scattering Halo Material.
 */
export function createAtmosphereMaterial(colorHex, sunDir, intensity = 0.85, side = THREE.BackSide) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uSunDir: { value: sunDir.clone().normalize() },
      uIntensity: { value: intensity }
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalWorld;
      varying vec3 vPosWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vPosWorld = wp.xyz;
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uSunDir;
      uniform float uIntensity;
      varying vec3 vNormalWorld;
      varying vec3 vPosWorld;

      void main() {
        vec3 viewDir = normalize(cameraPosition - vPosWorld);
        vec3 n = normalize(vNormalWorld);
        float sunLight = smoothstep(-0.35, 0.55, dot(n, normalize(uSunDir)));
        ${side === THREE.BackSide
          ? 'float rim = pow(clamp(0.68 - dot(n, viewDir), 0.0, 1.0), 3.2);'
          : 'float rim = pow(clamp(1.0 - max(0.0, dot(n, viewDir)), 0.0, 1.0), 3.6);'}
        float alpha = rim * (0.28 + 0.85 * sunLight) * uIntensity;
        gl_FragColor = vec4(uColor * (1.0 + sunLight * 0.35), alpha);
      }
    `
  });
}

/**
 * Custom GLSL Planetary Ring Shader with TRUE Planet Shadow Cone Projection!
 */
export function createRingMaterial(ringTexture, innerR, outerR, sunDir, planetRadius = 1.0) {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: {
      uMap: { value: ringTexture },
      uInner: { value: innerR },
      uOuter: { value: outerR },
      uSunDir: { value: sunDir.clone().normalize() },
      uPlanetRadius: { value: planetRadius }
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      void main() {
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uInner;
      uniform float uOuter;
      uniform vec3 uSunDir;
      uniform float uPlanetRadius;
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;

      void main() {
        float r = length(vLocalPos.xy);
        float u = clamp((r - uInner) / max(0.001, uOuter - uInner), 0.0, 1.0);
        vec4 tex = texture2D(uMap, vec2(u, 0.5));
        if (tex.a < 0.015) discard;

        // Analytic ray-sphere shadow cast by the planet onto the ring plane
        vec3 sun = normalize(uSunDir);
        vec3 centerOffset = vWorldPos - (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float proj = dot(centerOffset, sun);
        float shadow = 1.0;
        if (proj < 0.0) {
          float perpDist = length(centerOffset - sun * proj);
          shadow = smoothstep(uPlanetRadius * 0.94, uPlanetRadius * 1.06, perpDist);
          shadow = mix(0.14, 1.0, shadow);
        }
        gl_FragColor = vec4(tex.rgb * shadow, tex.a);
      }
    `
  });
}

/**
 * Custom GLSL Night-Lights Overlay Shader (Earth city lights, Io lava, lava exoplanets)
 * Fades smoothly across the twilight terminator strictly onto the night hemisphere!
 */
export function createNightLightsMaterial(emissiveTex, sunDir) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uMap: { value: emissiveTex },
      uSunDir: { value: sunDir.clone().normalize() },
      uIntensity: { value: 1.0 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalWorld;
      void main() {
        vUv = uv;
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uSunDir;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormalWorld;

      void main() {
        float sunDot = dot(normalize(vNormalWorld), normalize(uSunDir));
        float nightMask = smoothstep(0.14, -0.22, sunDot);
        vec3 lights = texture2D(uMap, vUv).rgb * nightMask * uIntensity;
        if (length(lights) < 0.01) discard;
        gl_FragColor = vec4(lights, 1.0);
      }
    `
  });
}

/**
 * Dispose a texture bundle cleanly.
 */
export function disposeTextureBundle(bundle) {
  if (!bundle) return;
  for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'cloudMap', 'topoMap', 'thermalMap']) {
    if (bundle[k]) bundle[k].dispose();
  }
}
