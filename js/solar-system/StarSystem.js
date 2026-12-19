/**
 * INTERACTVERSE — Star System Renderer (Level 2)
 *
 * Builds the active star system cleanly in a local coordinate space:
 *   - Animated GLSL photosphere star(s) with plasma granulation, limb darkening,
 *     volumetric corona halo, and binary barycenter motion (Alpha Centauri A/B!)
 *   - Planets & dwarf planets with Keplerian orbits, axial tilts, atmospheres, rings
 *   - Moons via MoonSystem
 *   - InstancedMesh Asteroid Belt (between Mars & Jupiter) & Kuiper Belt
 *   - Periodic Comet 1P/Halley with dynamic Sun-repelled dual ion & dust tails
 *   - Habitable Zone subtle translucent indicator ring
 *   - Selection reticle & raycast hit targets
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { createRng, clamp, DEG2RAD } from '../core/Utils.js';
import { OrbitManager, computeOrbitPoint } from './OrbitManager.js';
import { MoonSystem } from './MoonSystem.js';
import { createAtmosphereMaterial, createRingMaterial, generateRingTexture } from '../planets/PlanetMaterial.js';

function createCoronaSpriteTexture(hexColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const col = new THREE.Color(hexColor);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);

  const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 126);
  grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  grad.addColorStop(0.18, `rgba(${r},${g},${b},0.85)`);
  grad.addColorStop(0.45, `rgba(${r},${g},${b},0.22)`);
  grad.addColorStop(0.75, `rgba(${r},${g},${b},0.04)`);
  grad.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStarPhotosphereMaterial(coreHex, edgeHex) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uCoreColor: { value: new THREE.Color(coreHex) },
      uEdgeColor: { value: new THREE.Color(edgeHex) }
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vNormal = normalize(normal);
        vPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uCoreColor;
      uniform vec3 uEdgeColor;
      varying vec3 vNormal;
      varying vec3 vPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z
        );
      }
      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.08;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 np = normalize(vPos) * 4.5;
        float n1 = fbm(np + vec3(uTime * 0.08, uTime * 0.05, -uTime * 0.06));
        float n2 = fbm(np * 2.1 - vec3(uTime * 0.12, 0.0, uTime * 0.09));
        float gran = n1 * 0.65 + n2 * 0.35;

        // Subtle sunspot darkening
        float spot = smoothstep(0.24, 0.36, gran);
        vec3 surface = mix(uEdgeColor * 0.55, mix(uEdgeColor, uCoreColor, gran), 0.3 + 0.7 * spot);

        // Limb darkening / glowing rim
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float mu = max(0.0, dot(normalize(vWorldNormal), viewDir));
        float limb = pow(mu, 0.42);
        vec3 col = surface * (0.72 + limb * 0.62) + uEdgeColor * pow(1.0 - mu, 3.0) * 0.7;

        gl_FragColor = vec4(col * 1.15, 1.0);
      }
    `
  });
}

export class StarSystem {
  constructor(planetLOD) {
    this.planetLOD = planetLOD;
    this.group = new THREE.Group();
    this.group.name = 'ActiveStarSystem';

    this.orbits = new OrbitManager();
    this.group.add(this.orbits.group);

    this.systemData = null;
    this.starEntries = [];
    this.planetEntries = new Map(); // id -> entry
    this.hitTargets = [];
    this.moonSystems = [];
    this.belts = [];
    this.comet = null;
    this.habitableZoneMesh = null;
    this.reticle = null;
    this.selectedBodyId = null;
    this.hoveredBodyId = null;
    this.ringTextures = {};
    this.sharedTextures = [];
    this.lights = [];
    this.maxOrbitScene = 60.5;
    this.maxOrbitAU = 39.5;
  }

  loadSystem(systemData, quality) {
    this.clear();
    this.systemData = systemData;

    this.maxOrbitScene = Math.max(...systemData.bodies.map((b) => b.orbitRadiusScene), 20);
    this.maxOrbitAU = Math.max(...systemData.bodies.map((b) => b.semiMajorAxisAU || 1), 1);

    // Build stars & local light sources
    this._buildStars(systemData);

    // Build habitable zone translucent band (for Solar System, TRAPPIST-1, Kepler-186)
    this._buildHabitableZone(systemData);

    // Build planets & moons
    const segs = quality.systemPlanetSegs || [32, 24];
    const texW = quality.systemTexWidth || 256;

    for (const body of systemData.bodies) {
      const centerStar = body.orbitCenterStarId
        ? this.starEntries.find((s) => s.star.id === body.orbitCenterStarId)
        : this.starEntries[0];
      const orbitOffset = centerStar && centerStar.star.localCenter
        ? new THREE.Vector3(...centerStar.star.localCenter)
        : new THREE.Vector3(0, 0, 0);

      this.orbits.addOrbit(body, orbitOffset);

      const container = new THREE.Group();
      container.name = `Body_${body.id}`;

      const tiltGroup = new THREE.Group();
      tiltGroup.rotation.z = (body.axialTiltDeg || 0) * DEG2RAD;
      container.add(tiltGroup);

      const texBundle = this.planetLOD.getSystemTexture(body, texW);
      const geom = new THREE.SphereGeometry(body.renderRadius, segs[0], segs[1]);
      const mat = new THREE.MeshStandardMaterial({
        map: texBundle.map,
        roughness: body.textureType === 'earth' || body.textureType === 'exo-ocean' ? 0.55 : 0.85,
        metalness: 0.05
      });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.userData = { id: body.id, kind: 'planet', body };
      tiltGroup.add(mesh);

      // Subtle atmospheric halo on System view for worlds with atmospheres
      let atmoMesh = null;
      if (body.atmosphereColor && quality.enableAtmosphere !== false) {
        const atmoGeom = new THREE.SphereGeometry(body.renderRadius * 1.14, 24, 18);
        const atmoMat = createAtmosphereMaterial(body.atmosphereColor, new THREE.Vector3(1, 0, 0), 0.72, THREE.BackSide);
        atmoMesh = new THREE.Mesh(atmoGeom, atmoMat);
        tiltGroup.add(atmoMesh);
      }

      // Rings (Saturn, Uranus)
      let ringMesh = null;
      if (body.hasRings) {
        const style = body.ringStyle || 'saturn';
        if (!this.ringTextures[style]) {
          this.ringTextures[style] = generateRingTexture(style);
        }
        const rIn = body.renderRadius * (body.ringInner || 1.3);
        const rOut = body.renderRadius * (body.ringOuter || 2.3);
        const rGeom = new THREE.RingGeometry(rIn, rOut, 96);
        const rMat = createRingMaterial(
          this.ringTextures[style],
          rIn,
          rOut,
          new THREE.Vector3(1, 0, 0),
          body.renderRadius
        );
        ringMesh = new THREE.Mesh(rGeom, rMat);
        ringMesh.rotation.x = Math.PI * 0.5;
        tiltGroup.add(ringMesh);
      }

      // Invisible enlarged hit target sphere for easy mobile/desktop picking
      const hitGeom = new THREE.SphereGeometry(Math.max(body.renderRadius * 1.9, 1.15), 12, 12);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(hitGeom, hitMat);
      hitMesh.userData = { id: body.id, kind: 'planet', body };
      container.add(hitMesh);
      this.hitTargets.push(hitMesh);

      // Moons
      const moonSys = new MoonSystem(body, this.planetLOD, this.hitTargets, quality);
      container.add(moonSys.group);
      this.moonSystems.push(moonSys);

      this.group.add(container);
      this.planetEntries.set(body.id, {
        body,
        container,
        tiltGroup,
        mesh,
        atmoMesh,
        ringMesh,
        hitMesh,
        orbitOffset,
        moonSys
      });
    }

    // Asteroid belt & Kuiper belt & Halley's Comet for Solar System
    if (systemData.hasAsteroidBelt) {
      this._buildInstancedBelt('AsteroidBelt', 18.7, 23.0, 0.9, quality.asteroidCount || 1000, 0x8f877d, 0.09, 0.2, 4100);
    }
    if (systemData.hasKuiperBelt) {
      this._buildInstancedBelt('KuiperBelt', 55.5, 68.0, 2.8, quality.kuiperCount || 900, 0x7e8ba1, 0.12, 0.28, 7200);
    }
    if (systemData.hasComet) {
      this._buildComet();
    }

    this._buildSelectionReticle();
    this.update(0, 0);
  }

  _buildStars(systemData) {
    for (const s of systemData.stars) {
      const starGroup = new THREE.Group();
      if (s.localCenter) {
        starGroup.position.set(...s.localCenter);
      }

      const geom = new THREE.SphereGeometry(s.renderRadius, 40, 32);
      const mat = createStarPhotosphereMaterial(s.color, s.coronaColor);
      const mesh = new THREE.Mesh(geom, mat);
      mesh.userData = { id: s.id, kind: 'star', body: s };
      starGroup.add(mesh);
      this.hitTargets.push(mesh);

      // Corona glow sprites
      const glowTex = createCoronaSpriteTexture(s.coronaColor);
      this.sharedTextures.push(glowTex);
      const spriteMat = new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.95
      });
      const corona = new THREE.Sprite(spriteMat);
      corona.scale.setScalar(s.renderRadius * 5.2);
      starGroup.add(corona);

      // Light source from star (no decay so outer planets stay crisply illuminated)
      const light = new THREE.PointLight(new THREE.Color(s.color), s.localCenter ? 1.5 : 2.9, 0, 0);
      starGroup.add(light);
      this.lights.push(light);

      this.group.add(starGroup);
      this.starEntries.push({ star: s, group: starGroup, mesh, mat, corona });
    }
  }

  _buildHabitableZone(systemData) {
    // Visual schematic band matching system planets known to lie in HZ
    let inner = 0;
    let outer = 0;
    let center = new THREE.Vector3(0, 0, 0);

    if (systemData.id === 'solar') {
      inner = 11.4; outer = 15.1;
    } else if (systemData.id === 'trappist-1') {
      inner = 11.4; outer = 20.6;
    } else if (systemData.id === 'kepler-186') {
      inner = 18.8; outer = 24.4;
    } else if (systemData.id === 'alpha-centauri') {
      inner = 4.9; outer = 6.9;
      center.set(18.5, 1.4, -10.0);
    }
    if (inner <= 0) return;

    const geom = new THREE.RingGeometry(inner, outer, 128);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x38d8b0,
      transparent: true,
      opacity: 0.055,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.habitableZoneMesh = new THREE.Mesh(geom, mat);
    this.habitableZoneMesh.rotation.x = Math.PI * 0.5;
    this.habitableZoneMesh.position.copy(center);
    this.habitableZoneMesh.position.y -= 0.06;
    this.habitableZoneMesh.visible = true;
    this.group.add(this.habitableZoneMesh);
  }

  _buildInstancedBelt(name, innerR, outerR, heightSpread, count, colorHex, minScale, maxScale, seed) {
    const rng = createRng(seed);
    // Faceted rocky asteroid geometry
    const geom = new THREE.DodecahedronGeometry(1.0, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.94,
      metalness: 0.08
    });
    const inst = new THREE.InstancedMesh(geom, mat, count);
    inst.name = name;
    inst.frustumCulled = false;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const r = innerR + rng() * (outerR - innerR);
      const a = rng() * Math.PI * 2;
      const y = (rng() - 0.5) * heightSpread * (0.4 + 0.6 * rng());
      dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      dummy.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
      const baseS = minScale + Math.pow(rng(), 2.2) * (maxScale - minScale);
      dummy.scale.set(baseS * (0.7 + rng() * 0.7), baseS * (0.6 + rng() * 0.6), baseS * (0.7 + rng() * 0.7));
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;

    this.group.add(inst);
    this.belts.push({ mesh: inst, speed: name === 'KuiperBelt' ? 0.008 : 0.022 });
  }

  _buildComet() {
    // Comet 1P/Halley schematic inclined elliptical orbit (clear visualization!)
    const a = 32;
    const e = 0.74;
    const inc = 28;
    this.orbits.addCustomOrbit('comet-halley', a, e, inc, 0x8ed6ff, 0.22);

    const cometGroup = new THREE.Group();
    const nucleus = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.18, 1),
      new THREE.MeshStandardMaterial({ color: 0xb5c0cc, roughness: 0.9 })
    );
    cometGroup.add(nucleus);

    const comaTex = createCoronaSpriteTexture('#9be6ff');
    this.sharedTextures.push(comaTex);
    const coma = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: comaTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.85
      })
    );
    coma.scale.setScalar(1.3);
    cometGroup.add(coma);

    // Ion tail (narrow, cyan-blue, points straight away from Sun!)
    const ionGeom = new THREE.ConeGeometry(0.28, 4.8, 16, 1, true);
    ionGeom.translate(0, -2.4, 0);
    ionGeom.rotateX(Math.PI * 0.5);
    const ionMat = new THREE.MeshBasicMaterial({
      color: 0x6ecbff,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const ionTail = new THREE.Mesh(ionGeom, ionMat);
    cometGroup.add(ionTail);

    // Dust tail (broader, warm pale gold)
    const dustGeom = new THREE.ConeGeometry(0.55, 3.6, 16, 1, true);
    dustGeom.translate(0, -1.8, 0);
    dustGeom.rotateX(Math.PI * 0.5);
    const dustMat = new THREE.MeshBasicMaterial({
      color: 0xffe4b8,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const dustTail = new THREE.Mesh(dustGeom, dustMat);
    cometGroup.add(dustTail);

    this.group.add(cometGroup);
    this.comet = { group: cometGroup, ionTail, dustTail, a, e, inc };
  }

  _buildSelectionReticle() {
    const geom = new THREE.RingGeometry(1.32, 1.44, 64);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x5ce1e6,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.reticle = new THREE.Mesh(geom, mat);
    this.reticle.visible = false;
    this.group.add(this.reticle);
  }

  setSelectedBody(bodyId) {
    this.selectedBodyId = bodyId;
    this.orbits.setSelectedBody(bodyId);
  }

  setHoveredBody(bodyId) {
    this.hoveredBodyId = bodyId;
  }

  setHabitableZoneVisible(visible) {
    if (this.habitableZoneMesh) this.habitableZoneMesh.visible = !!visible;
  }

  setOrbitVisibilityMode(mode) {
    this.orbits.setVisibilityMode(mode);
    const showMoons = mode !== 'none';
    for (const ms of this.moonSystems) {
      ms.setOrbitVisibility(showMoons);
    }
  }

  getBodyWorldPosition(bodyId, out = new THREE.Vector3()) {
    const entry = this.planetEntries.get(bodyId);
    if (entry) return entry.container.getWorldPosition(out);

    for (const ms of this.moonSystems) {
      const mEntry = ms.moons.find((m) => m.body.id === bodyId);
      if (mEntry) return mEntry.mesh.getWorldPosition(out);
    }

    const starEntry = this.starEntries.find((s) => s.star.id === bodyId);
    if (starEntry) return starEntry.group.getWorldPosition(out);

    return out.set(0, 0, 0);
  }

  getLabelAnchors(camera, width, height) {
    const anchors = [];
    const wp = new THREE.Vector3();

    for (const s of this.starEntries) {
      s.group.getWorldPosition(wp);
      const p = wp.clone().project(camera);
      if (p.z < -1 || p.z > 1) continue;
      anchors.push({
        id: s.star.id,
        label: s.star.name,
        sublabel: s.star.type.split(' ')[0],
        kind: 'star',
        x: (p.x * 0.5 + 0.5) * width,
        y: (-p.y * 0.5 + 0.5) * height - 18,
        selected: s.star.id === this.selectedBodyId,
        hovered: s.star.id === this.hoveredBodyId,
        priority: 9
      });
    }

    for (const [id, entry] of this.planetEntries.entries()) {
      entry.container.getWorldPosition(wp);
      const p = wp.clone().project(camera);
      if (p.z < -1 || p.z > 1) continue;
      const dist = camera.position.distanceTo(wp);
      anchors.push({
        id,
        label: entry.body.name,
        sublabel: entry.body.category === 'dwarf' ? 'Dwarf' : null,
        kind: 'planet',
        x: (p.x * 0.5 + 0.5) * width,
        y: (-p.y * 0.5 + 0.5) * height - 14,
        selected: id === this.selectedBodyId,
        hovered: id === this.hoveredBodyId,
        priority: id === this.selectedBodyId ? 10 : id === this.hoveredBodyId ? 9 : clamp(8 - dist * 0.04, 2, 7)
      });
    }

    if (this.comet) {
      this.comet.group.getWorldPosition(wp);
      const p = wp.clone().project(camera);
      if (p.z > -1 && p.z < 1) {
        anchors.push({
          id: 'comet-halley',
          label: '1P/Halley',
          sublabel: 'Comet',
          kind: 'landmark',
          x: (p.x * 0.5 + 0.5) * width,
          y: (-p.y * 0.5 + 0.5) * height - 10,
          selected: false,
          hovered: false,
          priority: 3
        });
      }
    }

    return anchors;
  }

  update(dt, elapsed, camera = null) {
    this.orbits.advance(dt);
    const tDays = this.orbits.simTimeDays;

    // Update stars (photosphere shimmer + Alpha Centauri A/B binary orbit!)
    for (const s of this.starEntries) {
      s.mat.uniforms.uTime.value = elapsed;
      if (s.star.binaryOffset) {
        const ang = (s.star.binaryPhase || 0) + elapsed * 0.12;
        s.group.position.set(
          Math.cos(ang) * s.star.binaryOffset,
          0,
          Math.sin(ang) * s.star.binaryOffset
        );
      }
    }

    // Update planets along Keplerian ellipses
    const tmpPos = new THREE.Vector3();
    const sunDir = new THREE.Vector3();
    const starWorld = new THREE.Vector3();

    for (const entry of this.planetEntries.values()) {
      const b = entry.body;
      const effPeriod = Math.max(8, Math.pow(Math.max(1, b.orbitalPeriodDays), 0.58) * 10.5);
      const meanAnom = (b.initialAngle || 0) + (tDays / effPeriod) * Math.PI * 2;
      computeOrbitPoint(b.orbitRadiusScene, b.eccentricity || 0, b.inclinationDeg || 0, meanAnom, tmpPos);
      tmpPos.add(entry.orbitOffset);
      entry.container.position.copy(tmpPos);

      // Update direction to host star for accurate atmosphere & ring shadow!
      starWorld.copy(entry.orbitOffset);
      sunDir.subVectors(starWorld, tmpPos).normalize();
      if (entry.atmoMesh) entry.atmoMesh.material.uniforms.uSunDir.value.copy(sunDir);
      if (entry.ringMesh) entry.ringMesh.material.uniforms.uSunDir.value.copy(sunDir);

      // Planet axial spin
      if (!this.orbits.paused) {
        const dir = (b.rotationPeriodHours || 24) < 0 ? -1 : 1;
        const spinSpeed = clamp(0.45 / Math.sqrt(Math.max(1, Math.abs(b.rotationPeriodHours || 24) / 24)), 0.06, 0.9);
        entry.mesh.rotation.y += dt * spinSpeed * dir * Math.min(this.orbits.speedMultiplier, 8);
      }

      entry.moonSys.update(tDays);
    }

    // Belts subtle orbital drift
    if (!this.orbits.paused) {
      for (const belt of this.belts) {
        belt.mesh.rotation.y += dt * belt.speed * Math.min(this.orbits.speedMultiplier, 12);
      }
    }

    // Update Comet 1P/Halley + orient tail away from Sun
    if (this.comet) {
      const M = 0.7 + (tDays / 280) * Math.PI * 2;
      computeOrbitPoint(this.comet.a, this.comet.e, this.comet.inc, M, tmpPos);
      this.comet.group.position.copy(tmpPos);
      const away = tmpPos.clone().normalize();
      const targetLook = tmpPos.clone().add(away);
      this.comet.ionTail.lookAt(targetLook);
      this.comet.dustTail.lookAt(targetLook.clone().add(new THREE.Vector3(0.2, 0.05, -0.2)));
      // Fade tail intensity closer to Sun
      const distSun = tmpPos.length();
      const strength = clamp(1.4 - distSun / 48, 0.25, 1.0);
      this.comet.ionTail.material.opacity = 0.34 * strength;
      this.comet.dustTail.material.opacity = 0.2 * strength;
    }

    // Update selection reticle billboard
    if (this.reticle && camera) {
      if (this.selectedBodyId && this.planetEntries.has(this.selectedBodyId)) {
        const e = this.planetEntries.get(this.selectedBodyId);
        this.reticle.visible = true;
        this.reticle.position.copy(e.container.position);
        this.reticle.scale.setScalar(e.body.renderRadius * (1.08 + 0.08 * Math.sin(elapsed * 3.5)));
        this.reticle.quaternion.copy(camera.quaternion);
      } else {
        this.reticle.visible = false;
      }
    }
  }

  clear() {
    this.orbits.clear();
    for (const s of this.starEntries) {
      this.group.remove(s.group);
      s.mesh.geometry.dispose();
      s.mat.dispose();
      s.corona.material.dispose();
    }
    this.starEntries = [];

    for (const entry of this.planetEntries.values()) {
      this.group.remove(entry.container);
      entry.mesh.geometry.dispose();
      entry.mesh.material.dispose();
      if (entry.atmoMesh) {
        entry.atmoMesh.geometry.dispose();
        entry.atmoMesh.material.dispose();
      }
      if (entry.ringMesh) {
        entry.ringMesh.geometry.dispose();
        entry.ringMesh.material.dispose();
      }
      entry.hitMesh.geometry.dispose();
      entry.hitMesh.material.dispose();
      entry.moonSys.dispose();
    }
    this.planetEntries.clear();
    this.moonSystems = [];
    this.hitTargets = [];

    for (const b of this.belts) {
      this.group.remove(b.mesh);
      b.mesh.geometry.dispose();
      b.mesh.material.dispose();
    }
    this.belts = [];

    if (this.comet) {
      this.group.remove(this.comet.group);
      this.comet.ionTail.geometry.dispose();
      this.comet.ionTail.material.dispose();
      this.comet.dustTail.geometry.dispose();
      this.comet.dustTail.material.dispose();
      this.comet = null;
    }

    if (this.habitableZoneMesh) {
      this.group.remove(this.habitableZoneMesh);
      this.habitableZoneMesh.geometry.dispose();
      this.habitableZoneMesh.material.dispose();
      this.habitableZoneMesh = null;
    }

    if (this.reticle) {
      this.group.remove(this.reticle);
      this.reticle.geometry.dispose();
      this.reticle.material.dispose();
      this.reticle = null;
    }

    for (const t of this.sharedTextures) {
      t.dispose();
    }
    this.sharedTextures = [];

    this.lights = [];
  }
}
