/**
 * INTERACTVERSE — Standalone High-Detail Planet Assembly (Levels 3 & 4)
 *
 * Uses a dedicated local coordinate frame centered at (0, 0, 0) where:
 *   1 scene unit = planet.meanRadiusKm
 *
 * Features:
 *   - Progressive LOD texture & sphere geometry upgrade (instant base map -> async 1024/2048 PBR)
 *   - Physically based MeshStandardMaterial (normalMap, roughnessMap)
 *   - Custom GLSL night-side city lights / volcanic caldera overlay
 *   - Elevated drifting cloud layer (toggleable)
 *   - Back & front Rayleigh/Mie atmospheric scattering rim (toggleable)
 *   - Planetary rings with analytic planet-shadow shader (Saturn, Uranus)
 *   - Directional Sunlight angle control (terminator inspection!)
 *   - Inspection layer switching: 'true' (True Color) | 'elevation' (Relief) | 'thermal' (Thermal/Bands)
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { DEG2RAD } from '../core/Utils.js';
import {
  createAtmosphereMaterial,
  createNightLightsMaterial,
  createRingMaterial,
  generateRingTexture
} from './PlanetMaterial.js';

export class PlanetView {
  constructor(planetLOD) {
    this.planetLOD = planetLOD;
    this.group = new THREE.Group();
    this.group.name = 'ActivePlanetFrame';

    this.tiltGroup = new THREE.Group();
    this.spinGroup = new THREE.Group();
    this.tiltGroup.add(this.spinGroup);
    this.group.add(this.tiltGroup);

    // Local directional sun light (moves with terminator slider)
    this.sunLight = new THREE.DirectionalLight(0xfff7e8, 2.75);
    this.sunDir = new THREE.Vector3(1.0, 0.22, 0.65).normalize();
    this.sunLight.position.copy(this.sunDir).multiplyScalar(12);
    this.group.add(this.sunLight);

    // Subtle cool starlight rim fill on far night side so silhouette stays readable
    this.fillLight = new THREE.DirectionalLight(0x4b6da8, 0.26);
    this.fillLight.position.copy(this.sunDir).multiplyScalar(-8);
    this.group.add(this.fillLight);

    this.body = null;
    this.currentBundle = null;
    this.surfaceMesh = null;
    this.cloudMesh = null;
    this.nightMesh = null;
    this.atmoBack = null;
    this.atmoFront = null;
    this.ringMesh = null;
    this.ringTex = null;

    this.autoRotate = true;
    this.cloudsVisible = true;
    this.atmosphereVisible = true;
    this.layerMode = 'true'; // 'true' | 'elevation' | 'thermal'
    this.sunAzimuthDeg = 32;
  }

  loadBody(body, quality, level = 'PLANET', onProgress = null) {
    this.clear();
    this.body = body;
    this.layerMode = 'true';

    // Apply real axial tilt cleanly around Z axis
    const tiltDeg = body.axialTiltDeg || 0;
    // Keep Uranus readable while preserving true axial angle
    this.tiltGroup.rotation.set(0, 0, tiltDeg * DEG2RAD);
    this.spinGroup.rotation.set(0, -Math.PI * 0.35, 0);

    // Match light temperature gently for M-dwarf exoplanets
    if (body.parentSystem === 'trappist-1') {
      this.sunLight.color.set('#ffd0b3');
    } else if (body.parentSystem === 'kepler-186') {
      this.sunLight.color.set('#ffe0c2');
    } else if (body.parentSystem === 'alpha-centauri' && body.orbitCenterStarId === 'proxima-cen') {
      this.sunLight.color.set('#ffc8a8');
    } else {
      this.sunLight.color.set('#fff8ec');
    }

    const segs = level === 'OVERVIEW'
      ? (quality.overviewSegs || [112, 84])
      : (quality.planetSegs || [84, 60]);

    // Step 1: Instant base texture so transition is instantaneous (zero blank sphere!)
    const quickBundle = this.planetLOD.getSystemTexture(body, 256);
    this.currentBundle = quickBundle;

    const geom = new THREE.SphereGeometry(1.0, segs[0], segs[1]);
    const mat = new THREE.MeshStandardMaterial({
      map: quickBundle.map,
      roughness: body.textureType === 'earth' || body.textureType === 'exo-ocean' ? 0.55 : 0.85,
      metalness: 0.04
    });
    this.surfaceMesh = new THREE.Mesh(geom, mat);
    this.surfaceMesh.name = `Surface_${body.id}`;
    this.spinGroup.add(this.surfaceMesh);

    // Atmosphere scattering shells (back-side glow + subtle front terminator rim)
    if (body.atmosphereColor) {
      const aBackGeom = new THREE.SphereGeometry(1.095, 64, 48);
      const aBackMat = createAtmosphereMaterial(body.atmosphereColor, this.sunDir, 0.82, THREE.BackSide);
      this.atmoBack = new THREE.Mesh(aBackGeom, aBackMat);
      this.atmoBack.visible = this.atmosphereVisible;
      this.tiltGroup.add(this.atmoBack);

      const aFrontGeom = new THREE.SphereGeometry(1.022, 64, 48);
      const aFrontMat = createAtmosphereMaterial(body.atmosphereColor, this.sunDir, 0.36, THREE.FrontSide);
      this.atmoFront = new THREE.Mesh(aFrontGeom, aFrontMat);
      this.atmoFront.visible = this.atmosphereVisible;
      this.tiltGroup.add(this.atmoFront);
    }

    // Concentric rings with analytic planet-shadow shader
    if (body.hasRings) {
      const rIn = body.ringInner || 1.28;
      const rOut = body.ringOuter || 2.38;
      this.ringTex = generateRingTexture(body.ringStyle || 'saturn');
      const rGeom = new THREE.RingGeometry(rIn, rOut, 160);
      const rMat = createRingMaterial(this.ringTex, rIn, rOut, this.sunDir, 1.0);
      this.ringMesh = new THREE.Mesh(rGeom, rMat);
      this.ringMesh.rotation.x = Math.PI * 0.5;
      this.tiltGroup.add(this.ringMesh);
    }

    // Step 2: Async non-blocking PBR + Normal + Roughness + Emissive + Clouds + Layers upgrade
    const targetWidth = level === 'OVERVIEW'
      ? (quality.overviewTexWidth || 1024)
      : (quality.planetTexWidth || 1024);

    if (onProgress) onProgress(0.05);
    this.planetLOD.loadDetailedBundle(body, targetWidth, true, onProgress).then((bundle) => {
      if (!bundle || this.body !== body || !this.surfaceMesh) return;
      this.currentBundle = bundle;

      const sm = this.surfaceMesh.material;
      sm.map = this.layerMode === 'elevation' && bundle.topoMap
        ? bundle.topoMap
        : this.layerMode === 'thermal' && bundle.thermalMap
          ? bundle.thermalMap
          : bundle.map;
      if (bundle.normalMap) {
        sm.normalMap = bundle.normalMap;
        sm.normalScale = new THREE.Vector2(
          body.textureType === 'earth' ? 0.95 : body.textureType === 'jupiter' || body.textureType === 'saturn' ? 0.35 : 1.15,
          body.textureType === 'earth' ? 0.95 : body.textureType === 'jupiter' || body.textureType === 'saturn' ? 0.35 : 1.15
        );
      }
      if (bundle.roughnessMap) {
        sm.roughnessMap = bundle.roughnessMap;
        sm.roughness = 1.0; // controlled by roughnessMap
      }
      sm.needsUpdate = true;

      // Add night-side city lights or lava glow strictly on night hemisphere!
      if (bundle.emissiveMap && !this.nightMesh) {
        const nGeom = new THREE.SphereGeometry(1.0025, segs[0], segs[1]);
        const nMat = createNightLightsMaterial(bundle.emissiveMap, this.sunDir);
        this.nightMesh = new THREE.Mesh(nGeom, nMat);
        this.nightMesh.visible = this.layerMode === 'true';
        this.spinGroup.add(this.nightMesh);
      }

      // Add drifting clouds sphere
      if (bundle.cloudMap && !this.cloudMesh) {
        const cGeom = new THREE.SphereGeometry(1.012, segs[0], segs[1]);
        const cMat = new THREE.MeshStandardMaterial({
          map: bundle.cloudMap,
          transparent: true,
          opacity: body.textureType === 'venus' ? 0.9 : 0.78,
          depthWrite: false,
          roughness: 0.9
        });
        this.cloudMesh = new THREE.Mesh(cGeom, cMat);
        this.cloudMesh.visible = this.cloudsVisible && this.layerMode === 'true';
        this.spinGroup.add(this.cloudMesh);
      }

      if (onProgress) onProgress(1.0);
    });
  }

  /**
   * Switch between True Color, Procedural Elevation Relief, and Thermal Band layers.
   */
  setLayerMode(mode) {
    this.layerMode = mode;
    if (!this.surfaceMesh || !this.currentBundle) return;
    const sm = this.surfaceMesh.material;
    if (mode === 'elevation' && this.currentBundle.topoMap) {
      sm.map = this.currentBundle.topoMap;
      sm.roughnessMap = null;
      sm.roughness = 0.85;
    } else if (mode === 'thermal' && this.currentBundle.thermalMap) {
      sm.map = this.currentBundle.thermalMap;
      sm.roughnessMap = null;
      sm.roughness = 0.8;
    } else {
      sm.map = this.currentBundle.map;
      sm.roughnessMap = this.currentBundle.roughnessMap || null;
      sm.roughness = this.currentBundle.roughnessMap ? 1.0 : 0.8;
    }
    sm.needsUpdate = true;

    if (this.cloudMesh) this.cloudMesh.visible = this.cloudsVisible && mode === 'true';
    if (this.nightMesh) this.nightMesh.visible = mode === 'true';
  }

  setCloudsVisible(visible) {
    this.cloudsVisible = !!visible;
    if (this.cloudMesh) this.cloudMesh.visible = this.cloudsVisible && this.layerMode === 'true';
  }

  setAtmosphereVisible(visible) {
    this.atmosphereVisible = !!visible;
    if (this.atmoBack) this.atmoBack.visible = this.atmosphereVisible;
    if (this.atmoFront) this.atmoFront.visible = this.atmosphereVisible;
  }

  setSunAzimuth(deg) {
    this.sunAzimuthDeg = deg;
    const rad = deg * DEG2RAD;
    this.sunDir.set(Math.cos(rad), 0.22, Math.sin(rad)).normalize();
    this.sunLight.position.copy(this.sunDir).multiplyScalar(12);
    this.fillLight.position.copy(this.sunDir).multiplyScalar(-8);
    if (this.atmoBack) this.atmoBack.material.uniforms.uSunDir.value.copy(this.sunDir);
    if (this.atmoFront) this.atmoFront.material.uniforms.uSunDir.value.copy(this.sunDir);
    if (this.ringMesh) this.ringMesh.material.uniforms.uSunDir.value.copy(this.sunDir);
    if (this.nightMesh) this.nightMesh.material.uniforms.uSunDir.value.copy(this.sunDir);
  }

  getSpinWorldQuaternion(out = new THREE.Quaternion()) {
    this.spinGroup.updateMatrixWorld(true);
    return this.spinGroup.getWorldQuaternion(out);
  }

  update(dt, inOverview = false) {
    if (this.autoRotate && this.body) {
      // Gentle inspection spin (slower in Overview so users can comfortably click surface pins)
      const dir = (this.body.rotationPeriodHours || 24) < 0 ? -1 : 1;
      const speed = inOverview ? 0.032 : 0.085;
      this.spinGroup.rotation.y += dt * speed * dir;
    }
    if (this.cloudMesh) {
      this.cloudMesh.rotation.y += dt * 0.022;
    }
  }

  clear() {
    this.planetLOD.cancelPending();
    for (const [grp, prop] of [
      [this.spinGroup, 'surfaceMesh'],
      [this.spinGroup, 'cloudMesh'],
      [this.spinGroup, 'nightMesh'],
      [this.tiltGroup, 'atmoBack'],
      [this.tiltGroup, 'atmoFront'],
      [this.tiltGroup, 'ringMesh']
    ]) {
      if (this[prop]) {
        grp.remove(this[prop]);
        this[prop].geometry.dispose();
        this[prop].material.dispose();
        this[prop] = null;
      }
    }
    if (this.ringTex) {
      this.ringTex.dispose();
      this.ringTex = null;
    }
    this.body = null;
    this.currentBundle = null;
  }
}
