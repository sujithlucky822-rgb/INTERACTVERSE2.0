/**
 * INTERACTVERSE — Planetary Moon System
 * Builds inclined & retrograde natural satellites around their host planet
 * with subtle orbital rings and raycast hit spheres.
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { DEG2RAD } from '../core/Utils.js';

export class MoonSystem {
  constructor(planetBody, planetLOD, hitTargets, quality) {
    this.group = new THREE.Group();
    this.group.name = `Moons_${planetBody.id}`;
    this.moons = [];
    this.orbitLines = [];

    if (!planetBody.moons || !planetBody.moons.length) return;

    const segs = quality.systemPlanetSegs ? [Math.max(16, quality.systemPlanetSegs[0] - 12), Math.max(12, quality.systemPlanetSegs[1] - 8)] : [18, 14];

    for (let i = 0; i < planetBody.moons.length; i++) {
      const m = planetBody.moons[i];
      const tex = planetLOD.getSystemTexture(m, 128);
      const geom = new THREE.SphereGeometry(m.renderRadius, segs[0], segs[1]);
      const mat = new THREE.MeshStandardMaterial({
        map: tex.map,
        roughness: 0.88,
        metalness: 0.04
      });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.userData = { id: m.id, kind: 'moon', body: m, parentPlanet: planetBody };

      // Slight comfortable pick target for tiny moons
      const hitGeom = new THREE.SphereGeometry(Math.max(m.renderRadius * 2.4, 0.34), 10, 10);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(hitGeom, hitMat);
      hitMesh.userData = { id: m.id, kind: 'moon', body: m, parentPlanet: planetBody };
      mesh.add(hitMesh);
      hitTargets.push(hitMesh);

      // Orbit path tilted by inclinationDeg
      const orbitGroup = new THREE.Group();
      orbitGroup.rotation.x = (m.inclinationDeg > 90 ? 180 - m.inclinationDeg : m.inclinationDeg) * DEG2RAD;
      const pts = [];
      for (let k = 0; k <= 64; k++) {
        const a = (k / 64) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * m.orbitRadius, 0, Math.sin(a) * m.orbitRadius));
      }
      const lineGeom = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({
        color: m.retrograde ? 0xf5b76b : 0x7da4cc,
        transparent: true,
        opacity: 0.25,
        depthWrite: false
      });
      const line = new THREE.Line(lineGeom, lineMat);
      orbitGroup.add(line);
      orbitGroup.add(mesh);

      this.group.add(orbitGroup);
      this.orbitLines.push(line);
      this.moons.push({
        body: m,
        mesh,
        orbitGroup,
        phase: i * 1.9 + 0.5
      });
    }
  }

  setOrbitVisibility(visible) {
    for (const line of this.orbitLines) {
      line.visible = visible;
    }
  }

  update(simTimeDays) {
    for (const entry of this.moons) {
      const m = entry.body;
      const period = Math.max(0.25, m.orbitalPeriodDays || 10);
      const dir = m.retrograde ? -1 : 1;
      // Scale angular velocity gracefully so fast moons don't blur strobingly
      const effPeriod = Math.max(2.5, Math.pow(period, 0.72) * 1.9);
      const angle = entry.phase + dir * (simTimeDays / effPeriod) * Math.PI * 2;
      entry.mesh.position.set(Math.cos(angle) * m.orbitRadius, 0, Math.sin(angle) * m.orbitRadius);
      entry.mesh.rotation.y = angle + Math.PI;
    }
  }

  dispose() {
    for (const entry of this.moons) {
      entry.mesh.geometry.dispose();
      entry.mesh.material.dispose();
      for (const c of entry.mesh.children) {
        if (c.geometry) c.geometry.dispose();
        if (c.material) c.material.dispose();
      }
    }
    for (const line of this.orbitLines) {
      line.geometry.dispose();
      line.material.dispose();
    }
  }
}
