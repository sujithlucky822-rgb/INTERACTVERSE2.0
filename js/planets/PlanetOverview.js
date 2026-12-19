/**
 * INTERACTVERSE — Level 4: Planetary Overview Mode Controller
 *
 * IMPORTANT: Strictly a scientific 3D globe overview.
 * NO astronauts, NO third-person characters, NO walking, NO landing gameplay.
 *
 * Provides:
 *   - Toggleable Latitude / Longitude spherical graticule (equator & prime meridian highlighted)
 *   - Toggleable Axial Tilt pole axis rod & N/S indicator
 *   - Verified geographical surface feature pins placed at EXACT (lat, lon) coordinates
 *     aligned pixel-for-pixel with procedural globe textures
 *   - Live raycast pointer (latitude, longitude) coordinate readout across the globe
 *   - Smooth click-to-focus feature camera rotation
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { DEG2RAD, latLonToVec3, vec3ToLatLon } from '../core/Utils.js';

export class PlanetOverview {
  constructor(planetView) {
    this.planetView = planetView;
    this.active = false;
    this.graticuleGroup = new THREE.Group();
    this.axisGroup = new THREE.Group();
    this.pinsGroup = new THREE.Group();
    this.pinEntries = [];
    this.pinHitTargets = [];
    this.selectedFeature = null;
    this.hoveredFeature = null;

    this.graticuleVisible = true;
    this.axisVisible = true;
    this.pinsVisible = true;

    this._buildGraticule();
    this._buildAxisIndicator();

    this.planetView.spinGroup.add(this.graticuleGroup);
    this.planetView.spinGroup.add(this.pinsGroup);
    this.planetView.tiltGroup.add(this.axisGroup);

    this.setActive(false);
  }

  _buildGraticule() {
    const r = 1.008;
    // Latitude parallels every 30°
    for (let lat = -60; lat <= 60; lat += 30) {
      const pts = [];
      for (let lon = -180; lon <= 180; lon += 4) {
        pts.push(latLonToVec3(lat, lon, r, new THREE.Vector3()));
      }
      const geom = new THREE.BufferGeometry().setFromPoints(pts);
      const isEq = lat === 0;
      const mat = new THREE.LineBasicMaterial({
        color: isEq ? 0x5ce1e6 : 0x89b9e6,
        transparent: true,
        opacity: isEq ? 0.55 : 0.22,
        depthWrite: false
      });
      this.graticuleGroup.add(new THREE.Line(geom, mat));
    }
    // Longitude meridians every 30°
    for (let lon = -180; lon < 180; lon += 30) {
      const pts = [];
      for (let lat = -90; lat <= 90; lat += 4) {
        pts.push(latLonToVec3(lat, lon, r, new THREE.Vector3()));
      }
      const geom = new THREE.BufferGeometry().setFromPoints(pts);
      const isPM = lon === 0;
      const mat = new THREE.LineBasicMaterial({
        color: isPM ? 0xf5b76b : 0x89b9e6,
        transparent: true,
        opacity: isPM ? 0.48 : 0.20,
        depthWrite: false
      });
      this.graticuleGroup.add(new THREE.Line(geom, mat));
    }
  }

  _buildAxisIndicator() {
    const pts = [new THREE.Vector3(0, -1.36, 0), new THREE.Vector3(0, 1.42, 0)];
    const geom = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: 0x5ce1e6,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });
    this.axisGroup.add(new THREE.Line(geom, mat));

    // Tiny North pole diamond marker
    const north = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.032, 0),
      new THREE.MeshBasicMaterial({ color: 0x5ce1e6 })
    );
    north.position.set(0, 1.42, 0);
    this.axisGroup.add(north);
  }

  loadFeatures(body) {
    this.clearPins();
    const features = body && body.features ? body.features : [];
    const pinGeom = new THREE.SphereGeometry(0.019, 12, 12);
    const ringGeom = new THREE.RingGeometry(0.028, 0.038, 24);
    const hitGeom = new THREE.SphereGeometry(0.075, 10, 10);

    for (let i = 0; i < features.length; i++) {
      const feat = features[i];
      const base = latLonToVec3(feat.lat, feat.lon, 1.005, new THREE.Vector3());
      const tip = latLonToVec3(feat.lat, feat.lon, 1.045, new THREE.Vector3());

      const g = new THREE.Group();
      const stemGeom = new THREE.BufferGeometry().setFromPoints([base, tip]);
      const stemMat = new THREE.LineBasicMaterial({ color: 0x5ce1e6, transparent: true, opacity: 0.85 });
      g.add(new THREE.Line(stemGeom, stemMat));

      const dotMat = new THREE.MeshBasicMaterial({ color: 0x5ce1e6 });
      const dot = new THREE.Mesh(pinGeom, dotMat);
      dot.position.copy(tip);
      g.add(dot);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x5ce1e6,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const ring = new THREE.Mesh(ringGeom, ringMat);
      ring.position.copy(tip);
      ring.lookAt(tip.clone().multiplyScalar(2));
      g.add(ring);

      const hitMesh = new THREE.Mesh(hitGeom, new THREE.MeshBasicMaterial({ visible: false }));
      hitMesh.position.copy(tip);
      hitMesh.userData = { kind: 'feature', feature: feat, index: i };
      g.add(hitMesh);

      this.pinsGroup.add(g);
      this.pinHitTargets.push(hitMesh);
      this.pinEntries.push({ feature: feat, group: g, tip, dot, ring, stemMat });
    }

    this.selectedFeature = null;
    this.hoveredFeature = null;
    this._refreshVisibility();
  }

  setActive(flag) {
    this.active = !!flag;
    this._refreshVisibility();
  }

  setGraticuleVisible(flag) {
    this.graticuleVisible = !!flag;
    this._refreshVisibility();
  }

  setAxisVisible(flag) {
    this.axisVisible = !!flag;
    this._refreshVisibility();
  }

  setPinsVisible(flag) {
    this.pinsVisible = !!flag;
    this._refreshVisibility();
  }

  setSelectedFeature(feat) {
    this.selectedFeature = feat;
  }

  setHoveredFeature(feat) {
    this.hoveredFeature = feat;
  }

  _refreshVisibility() {
    this.graticuleGroup.visible = this.active && this.graticuleVisible;
    this.axisGroup.visible = this.active && this.axisVisible;
    this.pinsGroup.visible = this.active && this.pinsVisible;
  }

  /**
   * Convert a world-space raycast hit on the planet surface into true (lat, lon)
   * accounting for both axial tilt and live spin rotation!
   */
  worldPointToLatLon(worldPoint) {
    const localPt = worldPoint.clone();
    this.planetView.spinGroup.worldToLocal(localPt);
    return vec3ToLatLon(localPt.x, localPt.y, localPt.z);
  }

  getLabelAnchors(camera, width, height) {
    if (!this.active || !this.pinsVisible) return [];
    const anchors = [];
    const worldTip = new THREE.Vector3();
    const worldNormal = new THREE.Vector3();
    const toCam = new THREE.Vector3();

    this.planetView.spinGroup.updateMatrixWorld(true);
    for (const p of this.pinEntries) {
      worldTip.copy(p.tip).applyMatrix4(this.planetView.spinGroup.matrixWorld);
      worldNormal.copy(worldTip).normalize();
      toCam.subVectors(camera.position, worldTip).normalize();

      // Hide pins on the far occluded hemisphere!
      if (worldNormal.dot(toCam) < 0.08) continue;

      const proj = worldTip.clone().project(camera);
      if (proj.z < -1 || proj.z > 1) continue;

      const isSel = this.selectedFeature && this.selectedFeature.name === p.feature.name;
      const isHov = this.hoveredFeature && this.hoveredFeature.name === p.feature.name;
      anchors.push({
        id: `feat-${p.feature.name}`,
        label: p.feature.name,
        sublabel: p.feature.terrain,
        kind: 'feature',
        feature: p.feature,
        x: (proj.x * 0.5 + 0.5) * width,
        y: (-proj.y * 0.5 + 0.5) * height - 10,
        selected: isSel,
        hovered: isHov,
        priority: isSel ? 10 : isHov ? 9 : 6
      });
    }
    return anchors;
  }

  update(elapsed) {
    if (!this.active) return;
    for (let i = 0; i < this.pinEntries.length; i++) {
      const p = this.pinEntries[i];
      const isSel = this.selectedFeature && this.selectedFeature.name === p.feature.name;
      const isHov = this.hoveredFeature && this.hoveredFeature.name === p.feature.name;
      const pulse = 1 + 0.25 * Math.sin(elapsed * 3.0 + i * 0.9);
      p.ring.scale.setScalar((isSel ? 1.5 : isHov ? 1.3 : 1.0) * pulse);
      const col = isSel ? 0xf5b76b : isHov ? 0xffffff : 0x5ce1e6;
      p.dot.material.color.setHex(col);
      p.ring.material.color.setHex(col);
      p.stemMat.color.setHex(col);
    }
  }

  clearPins() {
    for (const p of this.pinEntries) {
      this.pinsGroup.remove(p.group);
      p.group.traverse((c) => {
        if (c.geometry) c.geometry.dispose();
        if (c.material) c.material.dispose();
      });
    }
    this.pinEntries = [];
    this.pinHitTargets = [];
  }
}
