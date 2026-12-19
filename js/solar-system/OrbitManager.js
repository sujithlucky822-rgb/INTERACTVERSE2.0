/**
 * INTERACTVERSE — Keplerian Orbit Solver & Orbit Path Visualizer
 *
 * Solves Kepler's equation M = E - e * sin(E) via Newton-Raphson iterations
 * so orbital eccentricity and inclination behave accurately.
 * Supports visibility modes: 'all', 'selected', 'none'.
 * Note: Orbital radii are compressed in Level 2 (explicitly labeled schematic).
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { DEG2RAD } from '../core/Utils.js';

export function solveKepler(meanAnomaly, e) {
  let E = e < 0.8 ? meanAnomaly : Math.PI;
  for (let i = 0; i < 6; i++) {
    const f = E - e * Math.sin(E) - meanAnomaly;
    const fp = 1 - e * Math.cos(E);
    E -= f / Math.max(1e-6, fp);
  }
  return E;
}

/**
 * Compute orbital position in parent-star local coordinates given semi-major axis a,
 * eccentricity e, inclination incDeg, and mean anomaly M.
 */
export function computeOrbitPoint(a, e, incDeg, M, out = new THREE.Vector3()) {
  const E = solveKepler(M, Math.min(e, 0.82));
  const xOrb = a * (Math.cos(E) - e);
  const zOrb = a * Math.sqrt(Math.max(0.01, 1 - e * e)) * Math.sin(E);
  const inc = incDeg * DEG2RAD;
  const y = zOrb * Math.sin(inc);
  const z = zOrb * Math.cos(inc);
  return out.set(xOrb, y, z);
}

export class OrbitManager {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'OrbitsGroup';
    this.orbitLines = new Map(); // bodyId -> { line, baseColor, centerGroup }
    this.visibilityMode = 'all'; // 'all' | 'selected' | 'none'
    this.selectedBodyId = null;
    this.paused = false;
    this.speedMultiplier = 1.0;
    this.simTimeDays = 0;
  }

  addOrbit(body, centerOffset = new THREE.Vector3()) {
    const segs = 160;
    const pts = [];
    const a = body.orbitRadiusScene;
    const e = body.eccentricity || 0;
    const inc = body.inclinationDeg || 0;
    const tmp = new THREE.Vector3();

    for (let i = 0; i <= segs; i++) {
      const M = (i / segs) * Math.PI * 2;
      computeOrbitPoint(a, e, inc, M, tmp);
      pts.push(tmp.clone().add(centerOffset));
    }

    const geom = new THREE.BufferGeometry().setFromPoints(pts);
    const isDwarf = body.category === 'dwarf';
    const isHabitable =
      body.id === 'earth' ||
      body.id === 'proxima-b' ||
      body.id === 'trappist-1e' ||
      body.id === 'trappist-1f' ||
      body.id === 'trappist-1g' ||
      body.id === 'kepler-186f';

    const baseColor = isHabitable ? 0x5ce1e6 : isDwarf ? 0x9aa4c2 : 0x5e88b8;
    const mat = new THREE.LineBasicMaterial({
      color: baseColor,
      transparent: true,
      opacity: isHabitable ? 0.48 : isDwarf ? 0.24 : 0.30,
      depthWrite: false
    });

    const line = new THREE.Line(geom, mat);
    line.name = `Orbit_${body.id}`;
    this.group.add(line);
    this.orbitLines.set(body.id, {
      line,
      baseColor,
      baseOpacity: mat.opacity
    });
  }

  addCustomOrbit(id, a, e, incDeg, colorHex = 0x7cb9ff, opacity = 0.28, centerOffset = new THREE.Vector3()) {
    const segs = 160;
    const pts = [];
    const tmp = new THREE.Vector3();
    for (let i = 0; i <= segs; i++) {
      computeOrbitPoint(a, e, incDeg, (i / segs) * Math.PI * 2, tmp);
      pts.push(tmp.clone().add(centerOffset));
    }
    const geom = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity,
      depthWrite: false
    });
    const line = new THREE.Line(geom, mat);
    this.group.add(line);
    this.orbitLines.set(id, { line, baseColor: colorHex, baseOpacity: opacity });
  }

  setVisibilityMode(mode) {
    this.visibilityMode = mode; // 'all' | 'selected' | 'none'
    this._refreshStyles();
  }

  setSelectedBody(bodyId) {
    this.selectedBodyId = bodyId;
    this._refreshStyles();
  }

  _refreshStyles() {
    for (const [id, entry] of this.orbitLines.entries()) {
      const isSel = id === this.selectedBodyId;
      if (this.visibilityMode === 'none') {
        entry.line.visible = false;
      } else if (this.visibilityMode === 'selected') {
        entry.line.visible = isSel;
        entry.line.material.opacity = isSel ? 0.9 : 0;
        entry.line.material.color.setHex(isSel ? 0x5ce1e6 : entry.baseColor);
      } else {
        entry.line.visible = true;
        entry.line.material.opacity = isSel ? 0.92 : entry.baseOpacity;
        entry.line.material.color.setHex(isSel ? 0x5ce1e6 : entry.baseColor);
      }
    }
  }

  advance(dt) {
    if (this.paused) return;
    // Balanced base pace: 1x ≈ ~18 Earth days per second (Earth completes an orbit in ~20s)
    this.simTimeDays += dt * 18.0 * this.speedMultiplier;
  }

  clear() {
    for (const entry of this.orbitLines.values()) {
      this.group.remove(entry.line);
      entry.line.geometry.dispose();
      entry.line.material.dispose();
    }
    this.orbitLines.clear();
  }
}
