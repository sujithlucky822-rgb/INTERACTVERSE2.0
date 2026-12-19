/**
 * INTERACTVERSE — 3D Barred Spiral Galaxy Generator (Level 1)
 *
 * Renders the Milky Way as a full volumetric interactive 3D galaxy:
 *   - Elongated central galactic bar + dense glowing bulge (Sagittarius A*)
 *   - 4 logarithmic spiral arms (Scutum–Centaurus, Perseus, Sagittarius, Norma)
 *   - Orion Spur star density enhancement
 *   - Physically inspired stellar temperature color distribution (hot blue O/B arms,
 *     warm golden G/K bulge & core, scattered red/amber giants)
 *   - Interactive 3D star-system beacons with raycast spheres & subtle pulse rings
 *   - Subtle differential galactic rotation
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { STAR_SYSTEMS } from '../data/AstronomyData.js';
import { createRng, clamp } from '../core/Utils.js';
import { NebulaSystem } from './NebulaSystem.js';

export class GalaxyGenerator {
  constructor(quality) {
    this.group = new THREE.Group();
    this.group.name = 'MilkyWayGalaxy';

    this.rotateGroup = new THREE.Group();
    this.group.add(this.rotateGroup);

    this.starPoints = null;
    this.nebulae = null;
    this.markerMeshes = [];
    this.markerGroups = new Map();
    this.hitTargets = [];
    this.selectedSystemId = 'solar';
    this.hoveredSystemId = null;
    this.fadeAlpha = 1.0;

    this.uniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 1.0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
    };

    this._buildGalaxy(quality);
    this._buildCoreBlackHoleMarker();
    this._buildSystemBeacons();
    this._buildScaleRings();
  }

  _buildGalaxy(quality) {
    const totalStars = quality.galaxyStars || 60000;
    const rng = createRng(20261219);

    const positions = new Float32Array(totalStars * 3);
    const colors = new Float32Array(totalStars * 3);
    const sizes = new Float32Array(totalStars);
    const phases = new Float32Array(totalStars);

    const maxRadius = 54.0; // ~54,000 ly radius -> ~108,000 ly diameter (1u = 1,000 ly)
    const armCount = 4;
    const armTwist = 0.21;
    const armOffsets = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];

    const colCore = new THREE.Color('#fff2d4');
    const colBulge = new THREE.Color('#ffd08a');
    const colArmBlue = new THREE.Color('#6fb4ff');
    const colArmCyan = new THREE.Color('#96deff');
    const colArmPink = new THREE.Color('#e08db0');
    const colDiskWarm = new THREE.Color('#e8d2b0');
    const tmpCol = new THREE.Color();

    // Box-Muller Gaussian helper
    const gauss = () => {
      const u1 = Math.max(1e-6, rng());
      const u2 = rng();
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    };

    for (let i = 0; i < totalStars; i++) {
      const roll = rng();
      let x, y, z, size;

      if (roll < 0.16) {
        // Central elongated galactic bar + dense bulge
        const r = Math.abs(gauss()) * 5.8;
        const a = rng() * Math.PI * 2;
        const bx = Math.cos(a) * r * 1.85;
        const bz = Math.sin(a) * r * 0.72;
        const barRot = 0.42;
        x = bx * Math.cos(barRot) - bz * Math.sin(barRot);
        z = bx * Math.sin(barRot) + bz * Math.cos(barRot);
        y = gauss() * (2.6 * Math.exp(-r / 8.5) + 0.35);

        tmpCol.copy(colCore).lerp(colBulge, clamp(r / 11.5, 0, 1));
        const br = 0.72 + rng() * 0.28;
        tmpCol.multiplyScalar(br);
        size = 1.6 + Math.pow(rng(), 2.8) * 3.6;
      } else if (roll < 0.80) {
        // Major logarithmic spiral arms
        const armIdx = i % armCount;
        // Stronger density toward inner/mid arms, feathery outer tail
        const r = 3.2 + Math.pow(rng(), 1.12) * (maxRadius - 3.2);
        const spreadFactor = 0.16 + (r / maxRadius) * 0.56;
        const armAngle = armOffsets[armIdx] + r * armTwist + gauss() * spreadFactor * 0.62;
        const rJitter = gauss() * (1.1 + r * 0.045);
        const finalR = Math.max(0.5, r + rJitter);

        x = Math.cos(armAngle) * finalR;
        z = Math.sin(armAngle) * finalR;
        const diskThick = 1.9 * Math.exp(-finalR / 26.0) + 0.45;
        y = gauss() * diskThick;

        const rNorm = clamp(finalR / maxRadius, 0, 1);
        const mixPick = rng();
        if (mixPick < 0.12 && finalR > 10 && finalR < 44) {
          tmpCol.copy(colArmPink);
        } else if (mixPick < 0.52) {
          tmpCol.copy(colBulge).lerp(colArmBlue, Math.pow(rNorm, 0.55));
        } else {
          tmpCol.copy(colBulge).lerp(colArmCyan, Math.pow(rNorm, 0.65));
        }
        // Subtle brightness clusters inside arms
        const br = 0.45 + Math.pow(rng(), 1.8) * 0.55;
        tmpCol.multiplyScalar(br);
        size = 1.1 + Math.pow(rng(), 3.8) * 5.2;
      } else if (roll < 0.96) {
        // Diffuse galactic disk & inter-arm population + halo
        const r = Math.pow(rng(), 0.72) * maxRadius * 1.12;
        const angle = rng() * Math.PI * 2;
        x = Math.cos(angle) * r;
        z = Math.sin(angle) * r;
        const isHalo = rng() < 0.14;
        y = gauss() * (isHalo ? 10.5 * Math.exp(-r / 42) + 2.0 : 2.3 * Math.exp(-r / 30) + 0.5);

        tmpCol.copy(colBulge).lerp(colDiskWarm, rng()).lerp(colArmBlue, rng() * 0.35);
        tmpCol.multiplyScalar(0.28 + rng() * 0.42);
        size = 0.9 + Math.pow(rng(), 3.0) * 2.4;
      } else {
        // Tight young star clusters / bright O-B associations in Orion Spur & arms
        const clusterBaseR = 14 + rng() * 28;
        const armIdx = i % armCount;
        const a = armOffsets[armIdx] + clusterBaseR * armTwist;
        x = Math.cos(a) * clusterBaseR + gauss() * 1.2;
        z = Math.sin(a) * clusterBaseR + gauss() * 1.2;
        y = gauss() * 0.6;
        tmpCol.copy(rng() < 0.7 ? colArmCyan : colArmPink).multiplyScalar(0.95);
        size = 2.6 + rng() * 3.8;
      }

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      colors[i * 3] = tmpCol.r;
      colors[i * 3 + 1] = tmpCol.g;
      colors[i * 3 + 2] = tmpCol.b;
      sizes[i] = size;
      phases[i] = rng() * Math.PI * 2;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geom.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      uniforms: this.uniforms,
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aPhase;
        varying vec3 vColor;
        varying float vTwinkle;
        uniform float uTime;
        uniform float uPixelRatio;

        void main() {
          vColor = color;
          vTwinkle = 0.88 + 0.12 * sin(uTime * 0.9 + aPhase * 5.0);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          float dist = max(12.0, -mvPosition.z);
          gl_PointSize = clamp(aSize * uPixelRatio * (92.0 / dist), 1.0, 18.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vTwinkle;
        uniform float uOpacity;

        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float glow = smoothstep(0.5, 0.0, d);
          float core = pow(glow, 2.5);
          vec3 finalCol = vColor * (0.75 + core * 0.95) * vTwinkle;
          gl_FragColor = vec4(finalCol, core * uOpacity * 0.85);
        }
      `
    });

    this.starPoints = new THREE.Points(geom, mat);
    this.starPoints.name = 'GalaxyStars';
    this.rotateGroup.add(this.starPoints);

    // Volumetric nebulae & dark dust lanes
    this.nebulae = new NebulaSystem(quality.nebulaCount || 90);
    this.rotateGroup.add(this.nebulae.group);
  }

  _buildCoreBlackHoleMarker() {
    // Sagittarius A* subtle reference ring + bright core point
    const coreGeom = new THREE.SphereGeometry(0.45, 24, 24);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff8e6 });
    this.sgrA = new THREE.Mesh(coreGeom, coreMat);
    this.sgrA.name = 'SagittariusAStar';
    this.rotateGroup.add(this.sgrA);

    const ringGeom = new THREE.RingGeometry(1.1, 1.28, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffd28a,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const ring = new THREE.Mesh(ringGeom, ringMat);
    ring.rotation.x = Math.PI * 0.5;
    this.rotateGroup.add(ring);
  }

  _buildScaleRings() {
    // Ultra-subtle galactic reference circles (25,000 ly & 50,000 ly radii)
    this.scaleRingsGroup = new THREE.Group();
    const radii = [26.67, 50];
    for (const r of radii) {
      const pts = [];
      const segs = 128;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      const m = new THREE.LineBasicMaterial({
        color: r < 30 ? 0x5ce1e6 : 0x3b6594,
        transparent: true,
        opacity: r < 30 ? 0.14 : 0.09,
        depthWrite: false
      });
      this.scaleRingsGroup.add(new THREE.Line(g, m));
    }
    this.rotateGroup.add(this.scaleRingsGroup);
  }

  _buildSystemBeacons() {
    const ringGeom = new THREE.RingGeometry(0.85, 1.06, 48);
    const outerRingGeom = new THREE.RingGeometry(1.45, 1.56, 48);
    const coreGeom = new THREE.SphereGeometry(0.32, 20, 20);
    const hitGeom = new THREE.SphereGeometry(2.1, 12, 12);

    for (const sys of STAR_SYSTEMS) {
      const g = new THREE.Group();
      g.position.set(sys.galaxyPos[0], sys.galaxyPos[1], sys.galaxyPos[2]);
      g.userData.systemId = sys.id;

      const starCol = new THREE.Color(sys.starColor || '#ffffff');
      const coreMat = new THREE.MeshBasicMaterial({
        color: starCol,
        transparent: true,
        opacity: 1.0
      });
      const coreMesh = new THREE.Mesh(coreGeom, coreMat);
      g.add(coreMesh);

      const innerMat = new THREE.MeshBasicMaterial({
        color: sys.id === 'solar' ? 0x5ce1e6 : 0x89c2ff,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const innerRing = new THREE.Mesh(ringGeom, innerMat);
      g.add(innerRing);

      const pulseMat = new THREE.MeshBasicMaterial({
        color: sys.id === 'solar' ? 0x5ce1e6 : 0x7cb9ff,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const pulseRing = new THREE.Mesh(outerRingGeom, pulseMat);
      g.add(pulseRing);

      // Invisible larger sphere for comfortable desktop/touch picking
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(hitGeom, hitMat);
      hitMesh.userData.systemId = sys.id;
      hitMesh.userData.kind = 'system';
      g.add(hitMesh);

      this.hitTargets.push(hitMesh);
      this.markerMeshes.push({ id: sys.id, group: g, coreMesh, innerRing, pulseRing, sys });
      this.markerGroups.set(sys.id, g);
      this.rotateGroup.add(g);
    }
  }

  getSystemWorldPosition(systemId, out = new THREE.Vector3()) {
    const g = this.markerGroups.get(systemId);
    if (!g) return out.set(0, 0, 0);
    this.rotateGroup.updateMatrixWorld(true);
    return g.getWorldPosition(out);
  }

  setSelectedSystem(systemId) {
    this.selectedSystemId = systemId;
  }

  setHoveredSystem(systemId) {
    this.hoveredSystemId = systemId;
  }

  setOpacity(alpha) {
    this.fadeAlpha = clamp(alpha, 0, 1);
    this.uniforms.uOpacity.value = this.fadeAlpha;
    if (this.nebulae) this.nebulae.setOpacity(this.fadeAlpha);
    if (this.scaleRingsGroup) {
      for (const line of this.scaleRingsGroup.children) {
        line.material.opacity = (line === this.scaleRingsGroup.children[0] ? 0.14 : 0.09) * this.fadeAlpha;
      }
    }
    for (const m of this.markerMeshes) {
      m.coreMesh.material.opacity = this.fadeAlpha;
      m.innerRing.material.opacity = 0.85 * this.fadeAlpha;
      m.pulseRing.material.opacity = 0.45 * this.fadeAlpha;
    }
    if (this.sgrA) this.sgrA.visible = this.fadeAlpha > 0.05;
  }

  getLabelAnchors(camera, width, height) {
    const anchors = [];
    const worldPos = new THREE.Vector3();
    for (const m of this.markerMeshes) {
      m.group.getWorldPosition(worldPos);
      const projected = worldPos.clone().project(camera);
      if (projected.z > 1 || projected.z < -1) continue;
      anchors.push({
        id: m.id,
        label: m.sys.name,
        sublabel: m.id === 'solar' ? 'Home · G2V' : `${m.sys.distanceFromEarthLy} ly`,
        kind: 'system',
        x: (projected.x * 0.5 + 0.5) * width,
        y: (-projected.y * 0.5 + 0.5) * height,
        selected: m.id === this.selectedSystemId,
        hovered: m.id === this.hoveredSystemId,
        priority: m.id === 'solar' ? 10 : m.id === this.selectedSystemId ? 9 : 6
      });
    }
    // Sagittarius A* galactic center label
    const center = new THREE.Vector3(0, 0, 0).project(camera);
    if (center.z < 1 && center.z > -1) {
      anchors.push({
        id: 'sgr-a',
        label: 'Sagittarius A*',
        sublabel: 'Galactic Core',
        kind: 'landmark',
        x: (center.x * 0.5 + 0.5) * width,
        y: (-center.y * 0.5 + 0.5) * height,
        selected: false,
        hovered: false,
        priority: 4
      });
    }
    return anchors;
  }

  update(dt, elapsed, camera, rotatePaused = false) {
    this.uniforms.uTime.value = elapsed;
    if (!rotatePaused) {
      // Subtle majestic galactic rotation (~1 full turn in ~7 minutes)
      this.rotateGroup.rotation.y += dt * 0.015;
    }

    // Billboard pulse beacons toward camera for crisp 360° readability
    for (let i = 0; i < this.markerMeshes.length; i++) {
      const m = this.markerMeshes[i];
      m.innerRing.quaternion.copy(camera.quaternion);
      // Cancel parent Y rotation on billboard rings
      const invQ = new THREE.Quaternion().setFromEuler(this.rotateGroup.rotation).invert();
      m.innerRing.quaternion.premultiply(invQ);
      m.pulseRing.quaternion.copy(m.innerRing.quaternion);

      const isSel = m.id === this.selectedSystemId;
      const isHov = m.id === this.hoveredSystemId;
      const pulse = 1.0 + 0.35 * Math.sin(elapsed * 2.6 + i * 1.4);
      const scale = isSel ? 1.32 : isHov ? 1.18 : 1.0;
      m.innerRing.scale.setScalar(scale);
      m.pulseRing.scale.setScalar(scale * pulse);
      m.innerRing.material.color.setHex(isSel ? 0x5ce1e6 : isHov ? 0xffffff : 0x89c2ff);
      m.pulseRing.material.opacity = (isSel ? 0.62 : isHov ? 0.5 : 0.25) * (1.2 - pulse * 0.35) * this.fadeAlpha;
    }
  }

  rebuild(quality) {
    if (this.starPoints) {
      this.rotateGroup.remove(this.starPoints);
      this.starPoints.geometry.dispose();
      this.starPoints.material.dispose();
    }
    if (this.nebulae) {
      this.rotateGroup.remove(this.nebulae.group);
      this.nebulae.dispose();
    }
    this._buildGalaxy(quality);
  }
}
