/**
 * INTERACTVERSE — Continuous Multi-Scale Navigation Engine
 *
 * Orchestrates seamless forward and reverse transitions between:
 *   LEVEL 1 — GALAXY VIEW
 *   LEVEL 2 — SOLAR SYSTEM VIEW
 *   LEVEL 3 — PLANET EXPLORATION
 *   LEVEL 4 — PLANETARY OVERVIEW MODE
 *
 * Coordinates:
 *   - Camera flight paths + bloom surge + subtle warp-streak pulse (zero jarring reloads!)
 *   - Group visibility cross-fades across local coordinate frames
 *   - URL hash deep-linking & browser back/forward history
 *   - Exploration history log for the left sidebar
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { LEVELS, ScaleManager } from './ScaleManager.js';
import { CAMERA_MODES } from './CameraManager.js';
import { getSystemById, findBodyById } from '../data/AstronomyData.js';
import { clamp } from './Utils.js';

export class NavigationManager {
  constructor({
    sceneManager,
    cameraManager,
    galaxy,
    starSystem,
    planetView,
    planetOverview,
    audioEngine,
    onStateChange,
    onTextureProgress,
    onWarpEffect
  }) {
    this.sceneManager = sceneManager;
    this.cameraManager = cameraManager;
    this.galaxy = galaxy;
    this.starSystem = starSystem;
    this.planetView = planetView;
    this.planetOverview = planetOverview;
    this.audio = audioEngine;
    this.onStateChange = onStateChange || (() => {});
    this.onTextureProgress = onTextureProgress || (() => {});
    this.onWarpEffect = onWarpEffect || (() => {});

    this.scaleManager = new ScaleManager();

    this.level = LEVELS.GALAXY;
    this.activeSystem = getSystemById('solar');
    this.selectedSystemId = 'solar';
    this.selectedBody = null; // planet or moon currently highlighted/explored
    this.isTransitioning = false;
    this.history = [{ id: 'milky-way', level: LEVELS.GALAXY, label: 'Milky Way Galaxy' }];

    // Add level groups to scene cleanly
    this.sceneManager.scene.add(this.galaxy.group);
    this.sceneManager.scene.add(this.starSystem.group);
    this.sceneManager.scene.add(this.planetView.group);

    this.starSystem.group.visible = false;
    this.planetView.group.visible = false;

    // Hook continuous zoom-wheel boundary crossings!
    this.cameraManager.onZoomBoundary = (dir) => this._handleZoomBoundary(dir);

    // Browser back/forward hash navigation
    window.addEventListener('hashchange', () => this._syncFromHash());

    this._applyLevelConfig(LEVELS.GALAXY, true);
  }

  _recordHistory(id, level, label) {
    const existing = this.history.findIndex((h) => h.id === id && h.level === level);
    if (existing !== -1) this.history.splice(existing, 1);
    this.history.unshift({ id, level, label });
    if (this.history.length > 12) this.history.pop();
  }

  _updateHash() {
    let hash = '#galaxy';
    if (this.level === LEVELS.SYSTEM) {
      hash = `#system=${encodeURIComponent(this.activeSystem.id)}`;
    } else if (this.level === LEVELS.PLANET && this.selectedBody) {
      hash = `#planet=${encodeURIComponent(this.selectedBody.id)}`;
    } else if (this.level === LEVELS.OVERVIEW && this.selectedBody) {
      hash = `#overview=${encodeURIComponent(this.selectedBody.id)}`;
    }
    if (window.location.hash !== hash) {
      history.replaceState(null, '', hash);
    }
  }

  _syncFromHash() {
    const raw = (window.location.hash || '').replace(/^#/, '');
    if (!raw || raw === 'galaxy') {
      if (this.level !== LEVELS.GALAXY) this.goToGalaxy();
      return;
    }
    const [key, val] = raw.split('=');
    const id = decodeURIComponent(val || '');
    if (key === 'system' && id) {
      this.enterSystem(id);
    } else if (key === 'planet' && id) {
      const found = findBodyById(id);
      if (found && found.kind !== 'star') this.enterPlanet(found.body, found.system);
    } else if (key === 'overview' && id) {
      const found = findBodyById(id);
      if (found && found.kind !== 'star') this.enterOverview(found.body, found.system);
    }
  }

  applyInitialHashIfPresent() {
    const raw = (window.location.hash || '').replace(/^#/, '');
    if (raw && raw !== 'galaxy') {
      this._syncFromHash();
      return true;
    }
    return false;
  }

  _applyLevelConfig(level, instantPose = false) {
    if (level === LEVELS.GALAXY) {
      this.cameraManager.clearFollowTarget();
      this.cameraManager.configureLevelLimits({
        minDistance: 14,
        maxDistance: 260,
        enablePan: true,
        zoomInDist: 16.5,
        zoomOutDist: null,
        baseMode: CAMERA_MODES.ORBIT,
        rotateSpeed: 0.65,
        near: 0.25,
        far: 3200
      });
      this.scaleManager.setContext({ level: LEVELS.GALAXY, targetName: 'Milky Way Galaxy' });
      if (instantPose) {
        this.cameraManager.setPose(new THREE.Vector3(0, 62, 118), new THREE.Vector3(0, 0, 0));
      }
    } else if (level === LEVELS.SYSTEM) {
      const maxR = this.starSystem.maxOrbitScene || 60.5;
      this.cameraManager.configureLevelLimits({
        minDistance: 4.0,
        maxDistance: Math.max(110, maxR * 2.4),
        enablePan: true,
        zoomInDist: 4.5,
        zoomOutDist: Math.max(106, maxR * 2.3),
        baseMode: CAMERA_MODES.ORBIT,
        rotateSpeed: 0.68,
        near: 0.15,
        far: 3200
      });
      this.scaleManager.setContext({
        level: LEVELS.SYSTEM,
        system: this.activeSystem,
        targetName: this.selectedBody ? this.selectedBody.name : this.activeSystem.name
      });
    } else if (level === LEVELS.PLANET) {
      this.cameraManager.clearFollowTarget();
      const maxD = this.selectedBody && this.selectedBody.hasRings ? 8.2 : 6.4;
      this.cameraManager.configureLevelLimits({
        minDistance: 1.55,
        maxDistance: maxD,
        enablePan: true,
        zoomInDist: 1.72,
        zoomOutDist: maxD * 0.96,
        baseMode: CAMERA_MODES.ORBIT,
        rotateSpeed: 0.58,
        near: 0.04,
        far: 3200
      });
      this.scaleManager.setContext({
        level: LEVELS.PLANET,
        system: this.activeSystem,
        body: this.selectedBody,
        targetName: this.selectedBody ? this.selectedBody.name : 'Planet'
      });
    } else if (level === LEVELS.OVERVIEW) {
      this.cameraManager.clearFollowTarget();
      const minD = 1.24; // Hard safe clearance: camera never clips inside planet surface!
      const maxD = this.selectedBody && this.selectedBody.hasRings ? 6.2 : 4.8;
      this.cameraManager.configureLevelLimits({
        minDistance: minD,
        maxDistance: maxD,
        enablePan: false,
        zoomInDist: null,
        zoomOutDist: maxD * 0.96,
        baseMode: CAMERA_MODES.OVERVIEW,
        rotateSpeed: 0.52,
        near: 0.02,
        far: 3200
      });
      this.scaleManager.setContext({
        level: LEVELS.OVERVIEW,
        system: this.activeSystem,
        body: this.selectedBody,
        targetName: this.selectedBody ? this.selectedBody.name : 'Globe Overview'
      });
    }
  }

  _handleZoomBoundary(dir) {
    if (this.isTransitioning) return;
    if (dir === 'in') {
      if (this.level === LEVELS.GALAXY) {
        this.enterSystem(this.selectedSystemId || 'solar');
      } else if (this.level === LEVELS.SYSTEM) {
        const targetBody = this.selectedBody || this.activeSystem.bodies[2] || this.activeSystem.bodies[0];
        if (targetBody) this.enterPlanet(targetBody, this.activeSystem);
      } else if (this.level === LEVELS.PLANET && this.selectedBody) {
        this.enterOverview(this.selectedBody, this.activeSystem);
      }
    } else if (dir === 'out') {
      if (this.level === LEVELS.OVERVIEW && this.selectedBody) {
        this.enterPlanet(this.selectedBody, this.activeSystem, true);
      } else if (this.level === LEVELS.PLANET) {
        this.enterSystem(this.activeSystem.id, true);
      } else if (this.level === LEVELS.SYSTEM) {
        this.goToGalaxy();
      }
    }
  }

  stepBack() {
    this._handleZoomBoundary('out');
  }

  /* ==================== LEVEL TRANSITIONS ==================== */

  goToGalaxy() {
    if (this.isTransitioning) return;
    if (this.level === LEVELS.GALAXY) {
      this.resetCamera();
      return;
    }

    this.isTransitioning = true;
    this.audio.playTransition();
    this.onWarpEffect(0.85);
    this.cameraManager.clearFollowTarget();
    this.planetOverview.setActive(false);

    const startLevel = this.level;
    const prevSysPos = this.galaxy.getSystemWorldPosition(this.activeSystem.id, new THREE.Vector3());

    // Pull out gently then cross-fade into Galaxy view
    const startCam = this.cameraManager.camera.position.clone();
    this.cameraManager.flyTo({
      position: startCam.clone().multiplyScalar(1.38),
      target: new THREE.Vector3(0, 0, 0),
      duration: 0.55,
      interruptible: false,
      onUpdate: (t) => {
        this.sceneManager.setBloomBoost(Math.sin(t * Math.PI) * 0.25);
        if (startLevel === LEVELS.SYSTEM) {
          this.starSystem.group.scale.setScalar(1 - t * 0.22);
        }
      },
      onComplete: () => {
        this.starSystem.group.visible = false;
        this.starSystem.group.scale.setScalar(1);
        this.planetView.group.visible = false;
        this.galaxy.group.visible = true;
        this.galaxy.setOpacity(0.05);

        this.level = LEVELS.GALAXY;
        this.selectedBody = null;
        this._applyLevelConfig(LEVELS.GALAXY, false);
        this.cameraManager.setPose(
          prevSysPos.clone().add(new THREE.Vector3(0, 12, 24)),
          prevSysPos
        );
        this._recordHistory('milky-way', LEVELS.GALAXY, 'Milky Way Galaxy');
        this._updateHash();

        this.cameraManager.flyTo({
          position: new THREE.Vector3(0, 62, 118),
          target: new THREE.Vector3(0, 0, 0),
          duration: 1.05,
          interruptible: true,
          onUpdate: (t) => {
            this.galaxy.setOpacity(clamp(t * 1.4, 0.05, 1.0));
            this.sceneManager.setBloomBoost((1 - t) * 0.18);
          },
          onComplete: () => {
            this.galaxy.setOpacity(1.0);
            this.sceneManager.setBloomBoost(0);
            this.onWarpEffect(0);
            this.isTransitioning = false;
          }
        });
        this.onStateChange(this.getSnapshot());
      }
    });
  }

  focusSystemBeacon(systemId) {
    this.selectedSystemId = systemId;
    this.galaxy.setSelectedSystem(systemId);
    const sys = getSystemById(systemId);
    this.scaleManager.setContext({ level: LEVELS.GALAXY, targetName: `${sys.name} (Galactic Marker)` });

    const targetPos = this.galaxy.getSystemWorldPosition(systemId, new THREE.Vector3());
    const dir = targetPos.clone().normalize();
    const camPos = targetPos.clone().add(dir.multiplyScalar(22)).add(new THREE.Vector3(0, 14, 18));
    this.audio.playSelect();
    this.cameraManager.flyTo({
      position: camPos,
      target: targetPos,
      duration: 0.95,
      arcHeight: 4.5,
      interruptible: true
    });
    this.onStateChange(this.getSnapshot());
  }

  enterSystem(systemId, fromPlanet = false) {
    if (this.isTransitioning) return;
    const sys = getSystemById(systemId);
    this.isTransitioning = true;
    this.audio.playTransition();
    this.onWarpEffect(fromPlanet ? 0.55 : 0.95);
    this.selectedSystemId = sys.id;
    this.activeSystem = sys;
    this.galaxy.setSelectedSystem(sys.id);
    this.planetOverview.setActive(false);

    const finalizeSystem = () => {
      this.galaxy.group.visible = false;
      this.planetView.group.visible = false;
      this.starSystem.group.visible = true;
      this.starSystem.group.scale.setScalar(fromPlanet ? 1.0 : 0.25);

      if (this.starSystem.systemData !== sys) {
        this.starSystem.loadSystem(sys, this.sceneManager.quality);
      }

      const prevBody = fromPlanet ? this.selectedBody : null;
      this.level = LEVELS.SYSTEM;
      this.starSystem.setSelectedBody(prevBody ? prevBody.id : null);
      this._applyLevelConfig(LEVELS.SYSTEM, false);

      const sysMax = Math.max(46, this.starSystem.maxOrbitScene * 1.15);
      const endPos = prevBody
        ? this.starSystem.getBodyWorldPosition(prevBody.id, new THREE.Vector3()).add(new THREE.Vector3(8, 12, 18))
        : new THREE.Vector3(0, sysMax * 0.56, sysMax * 0.92);
      const endTarget = prevBody
        ? this.starSystem.getBodyWorldPosition(prevBody.id, new THREE.Vector3())
        : new THREE.Vector3(0, 0, 0);

      this.cameraManager.setPose(
        endPos.clone().multiplyScalar(fromPlanet ? 0.5 : 1.7),
        endTarget
      );

      this._recordHistory(sys.id, LEVELS.SYSTEM, sys.name);
      this._updateHash();

      this.cameraManager.flyTo({
        position: endPos,
        target: endTarget,
        duration: 1.05,
        interruptible: true,
        onUpdate: (t) => {
          if (!fromPlanet) {
            const s = 0.25 + 0.75 * Math.pow(t, 0.65);
            this.starSystem.group.scale.setScalar(s);
          }
          this.sceneManager.setBloomBoost((1 - t) * 0.22);
        },
        onComplete: () => {
          this.starSystem.group.scale.setScalar(1.0);
          this.sceneManager.setBloomBoost(0);
          this.onWarpEffect(0);
          this.isTransitioning = false;
        }
      });

      this.onStateChange(this.getSnapshot());
    };

    if (this.level === LEVELS.GALAXY) {
      const targetPos = this.galaxy.getSystemWorldPosition(sys.id, new THREE.Vector3());
      this.cameraManager.flyTo({
        position: targetPos.clone().add(new THREE.Vector3(0, 2.5, 4.5)),
        target: targetPos,
        duration: 0.78,
        interruptible: false,
        onUpdate: (t) => {
          this.galaxy.setOpacity(1 - t * 0.9);
          this.sceneManager.setBloomBoost(t * 0.35);
        },
        onComplete: () => {
          this.galaxy.setOpacity(1.0);
          finalizeSystem();
        }
      });
    } else if (this.level === LEVELS.PLANET || this.level === LEVELS.OVERVIEW) {
      const start = this.cameraManager.camera.position.clone();
      this.cameraManager.flyTo({
        position: start.multiplyScalar(1.6),
        target: new THREE.Vector3(0, 0, 0),
        duration: 0.45,
        interruptible: false,
        onComplete: finalizeSystem
      });
    } else {
      finalizeSystem();
    }
  }

  selectBodyInSystem(bodyId) {
    const found = findBodyById(bodyId);
    if (!found) return;
    if (found.kind === 'star') {
      this.selectedBody = null;
      this.starSystem.setSelectedBody(null);
      this.cameraManager.clearFollowTarget();
      this.scaleManager.setContext({ level: LEVELS.SYSTEM, system: this.activeSystem, targetName: found.body.name });
      const sp = this.starSystem.getBodyWorldPosition(found.body.id, new THREE.Vector3());
      this.cameraManager.flyTo({
        position: sp.clone().add(new THREE.Vector3(0, 8, 16)),
        target: sp,
        duration: 0.85,
        interruptible: true
      });
      this.audio.playSelect();
      this.onStateChange({ ...this.getSnapshot(), focusedStar: found.body });
      return;
    }

    this.selectedBody = found.body;
    this.starSystem.setSelectedBody(found.body.id);
    this.scaleManager.setContext({ level: LEVELS.SYSTEM, system: this.activeSystem, targetName: found.body.name });
    this.audio.playSelect();

    const wp = this.starSystem.getBodyWorldPosition(found.body.id, new THREE.Vector3());
    const dist = Math.max((found.body.renderRadius || 0.7) * 5.2, 4.8);
    this.cameraManager.clearFollowTarget();
    this.cameraManager.flyTo({
      position: wp.clone().add(new THREE.Vector3(dist * 0.75, dist * 0.45, dist)),
      target: wp,
      duration: 0.82,
      arcHeight: 1.5,
      interruptible: true,
      onComplete: () => {
        if (this.level === LEVELS.SYSTEM && this.selectedBody && this.selectedBody.id === found.body.id) {
          this.cameraManager.setFollowTarget(() =>
            this.starSystem.getBodyWorldPosition(found.body.id, new THREE.Vector3())
          );
        }
      }
    });

    this.onStateChange(this.getSnapshot());
  }

  enterPlanet(body, system = this.activeSystem, fromOverview = false) {
    if (this.isTransitioning || !body) return;
    this.isTransitioning = true;
    this.audio.playTransition();
    if (!fromOverview) this.onWarpEffect(0.7);
    this.activeSystem = system || this.activeSystem;
    this.selectedSystemId = this.activeSystem.id;
    this.selectedBody = body;
    this.cameraManager.clearFollowTarget();

    const finalize = () => {
      this.galaxy.group.visible = false;
      this.starSystem.group.visible = false;
      this.planetView.group.visible = true;
      this.planetOverview.setActive(false);

      if (this.planetView.body !== body || fromOverview) {
        if (this.planetView.body !== body) {
          this.planetView.loadBody(body, this.sceneManager.quality, 'PLANET', this.onTextureProgress);
          this.planetOverview.loadFeatures(body);
        }
      }

      this.level = LEVELS.PLANET;
      this._applyLevelConfig(LEVELS.PLANET, false);
      const endDist = body.hasRings ? 4.85 : 3.35;
      const startDist = fromOverview ? 2.2 : endDist * 1.95;

      this.cameraManager.setPose(
        new THREE.Vector3(startDist * 0.72, startDist * 0.34, startDist * 0.85),
        new THREE.Vector3(0, 0, 0)
      );
      this._recordHistory(body.id, LEVELS.PLANET, body.name);
      this._updateHash();

      this.cameraManager.flyTo({
        position: new THREE.Vector3(endDist * 0.65, endDist * 0.28, endDist * 0.78),
        target: new THREE.Vector3(0, 0, 0),
        duration: fromOverview ? 0.65 : 0.95,
        interruptible: true,
        onUpdate: (t) => {
          this.sceneManager.setBloomBoost((1 - t) * 0.14);
        },
        onComplete: () => {
          this.sceneManager.setBloomBoost(0);
          this.onWarpEffect(0);
          this.isTransitioning = false;
        }
      });

      this.onStateChange(this.getSnapshot());
    };

    if (this.level === LEVELS.SYSTEM) {
      const wp = this.starSystem.getBodyWorldPosition(body.id, new THREE.Vector3());
      const offset = (body.renderRadius || 0.7) * 1.85;
      this.cameraManager.flyTo({
        position: wp.clone().add(new THREE.Vector3(offset, offset * 0.4, offset)),
        target: wp,
        duration: 0.62,
        interruptible: false,
        onUpdate: (t) => this.sceneManager.setBloomBoost(t * 0.18),
        onComplete: finalize
      });
    } else {
      finalize();
    }
  }

  enterOverview(body = this.selectedBody, system = this.activeSystem) {
    if (this.isTransitioning || !body) return;
    this.isTransitioning = true;
    this.audio.playTransition();
    this.activeSystem = system || this.activeSystem;
    this.selectedSystemId = this.activeSystem.id;
    this.selectedBody = body;
    this.cameraManager.clearFollowTarget();

    this.galaxy.group.visible = false;
    this.starSystem.group.visible = false;
    this.planetView.group.visible = true;

    // Reload planet with maximum overview geometry & relief/thermal layers!
    if (this.planetView.body !== body) {
      this.planetView.loadBody(body, this.sceneManager.quality, 'OVERVIEW', this.onTextureProgress);
    } else if (!this.planetView.currentBundle || !this.planetView.currentBundle.topoMap) {
      this.planetView.loadBody(body, this.sceneManager.quality, 'OVERVIEW', this.onTextureProgress);
    }

    this.planetOverview.loadFeatures(body);
    this.planetOverview.setActive(true);
    this.level = LEVELS.OVERVIEW;
    this._applyLevelConfig(LEVELS.OVERVIEW, false);
    this._recordHistory(body.id, LEVELS.OVERVIEW, `${body.name} (Overview)`);
    this._updateHash();

    const targetDist = body.hasRings ? 3.55 : 2.38;
    const endPos = this.cameraManager.camera.position.clone();
    if (endPos.length() < 0.5 || endPos.length() > 8) {
      endPos.set(targetDist * 0.65, targetDist * 0.35, targetDist * 0.75);
    } else {
      endPos.normalize().multiplyScalar(targetDist);
    }

    this.cameraManager.flyTo({
      position: endPos,
      target: new THREE.Vector3(0, 0, 0),
      duration: 0.78,
      interruptible: true,
      onComplete: () => {
        this.isTransitioning = false;
      }
    });

    this.onStateChange(this.getSnapshot());
  }

  focusOverviewFeature(feature) {
    if (!feature) return;
    this.planetOverview.setSelectedFeature(feature);
    const q = this.planetView.getSpinWorldQuaternion();
    this.audio.playSelect();
    this.cameraManager.focusLatLon(feature.lat, feature.lon, q, 2.02, 0.95);
    this.onStateChange({ ...this.getSnapshot(), selectedFeature: feature });
  }

  resetCamera() {
    this.audio.playClick();
    if (this.level === LEVELS.GALAXY) {
      this.cameraManager.flyTo({
        position: new THREE.Vector3(0, 62, 118),
        target: new THREE.Vector3(0, 0, 0),
        duration: 0.9,
        interruptible: true
      });
    } else if (this.level === LEVELS.SYSTEM) {
      this.cameraManager.clearFollowTarget();
      const maxR = Math.max(46, this.starSystem.maxOrbitScene * 1.15);
      this.cameraManager.flyTo({
        position: new THREE.Vector3(0, maxR * 0.56, maxR * 0.92),
        target: new THREE.Vector3(0, 0, 0),
        duration: 0.9,
        interruptible: true
      });
    } else if (this.level === LEVELS.PLANET && this.selectedBody) {
      const d = this.selectedBody.hasRings ? 4.85 : 3.35;
      this.cameraManager.flyTo({
        position: new THREE.Vector3(d * 0.65, d * 0.28, d * 0.78),
        target: new THREE.Vector3(0, 0, 0),
        duration: 0.75,
        interruptible: true
      });
    } else if (this.level === LEVELS.OVERVIEW && this.selectedBody) {
      const d = this.selectedBody.hasRings ? 3.55 : 2.38;
      this.cameraManager.flyTo({
        position: new THREE.Vector3(d * 0.65, d * 0.35, d * 0.75),
        target: new THREE.Vector3(0, 0, 0),
        duration: 0.75,
        interruptible: true
      });
    }
  }

  getSnapshot() {
    return {
      level: this.level,
      system: this.activeSystem,
      selectedSystemId: this.selectedSystemId,
      body: this.selectedBody,
      history: this.history.slice(),
      cameraMode: this.cameraManager.mode
    };
  }
}
