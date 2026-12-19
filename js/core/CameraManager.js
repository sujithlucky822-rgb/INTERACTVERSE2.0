/**
 * INTERACTVERSE — Multi-Mode Camera Controller
 *
 * Implements:
 *   MODE A — ORBIT     : Full 360° horizontal & full vertical spherical rotation,
 *                        pan, damped scroll/pinch zoom, dynamic near/far clipping.
 *   MODE B — CINEMATIC : Curved fly-to interpolation with moving-target tracking
 *                        and graceful interruption on manual user interaction.
 *   MODE C — OVERVIEW  : Planetary globe inspection with strict safe clearance
 *                        (camera never enters planet surface), smooth lat/lon focus.
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { OrbitControls } from '../../vendor/three/addons/controls/OrbitControls.js';
import { clamp, easeInOutCubic, latLonToVec3 } from './Utils.js';

export const CAMERA_MODES = {
  ORBIT: 'ORBIT',
  CINEMATIC: 'CINEMATIC',
  OVERVIEW: 'OVERVIEW'
};

export class CameraManager {
  constructor(camera, domElement, opts = {}) {
    this.camera = camera;
    this.domElement = domElement;
    this.onModeChange = opts.onModeChange || null;
    this.onZoomBoundary = opts.onZoomBoundary || null;

    this.mode = CAMERA_MODES.ORBIT;
    this.reducedMotion = false;

    this.controls = new OrbitControls(camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.rotateSpeed = 0.65;
    this.controls.zoomSpeed = 0.95;
    this.controls.panSpeed = 0.7;
    this.controls.screenSpacePanning = true;
    // Allow viewing from practically directly above, below, and full 360° around!
    this.controls.minPolarAngle = 0.004;
    this.controls.maxPolarAngle = Math.PI - 0.004;
    this.controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN
    };
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN
    };

    // Active fly-to animation
    this.transition = null;
    this.followTargetFn = null; // optional callback returning Vector3 of moving planet in System view
    this.lastFollowPos = new THREE.Vector3();

    // Auto-zoom cross-level boundary state (with cooldown to avoid ping-ponging)
    this.boundaryConfig = {
      zoomInDist: null,
      zoomOutDist: null,
      enabled: true
    };
    this.boundaryCooldownUntil = 0;
    this.edgeScrollAccum = 0;

    // Default initial camera pose (dramatic angled view above Milky Way)
    this.camera.position.set(0, 62, 118);
    this.controls.target.set(0, 0, 0);
    this.controls.update();

    this._bindInteraction();
    this._tmpVec = new THREE.Vector3();
    this._tmpVec2 = new THREE.Vector3();
    this._tmpDir = new THREE.Vector3();
  }

  _bindInteraction() {
    // Cancel active cinematic flight immediately when the user grabs controls.
    this.controls.addEventListener('start', () => {
      if (this.transition && this.transition.interruptible) {
        this.transition = null;
        this._setMode(this._baseMode || CAMERA_MODES.ORBIT);
      }
    });

    // Detect intentional wheel push past zoom-in / zoom-out thresholds for continuous transitions!
    this.domElement.addEventListener(
      'wheel',
      (e) => {
        if (!this.boundaryConfig.enabled || !this.onZoomBoundary) return;
        if (this.transition) return;
        const now = performance.now();
        if (now < this.boundaryCooldownUntil) return;

        const dist = this.camera.position.distanceTo(this.controls.target);
        const zoomingIn = e.deltaY < 0;
        const zoomingOut = e.deltaY > 0;

        if (zoomingIn && this.boundaryConfig.zoomInDist !== null && dist <= this.boundaryConfig.zoomInDist * 1.04) {
          this.edgeScrollAccum += Math.min(Math.abs(e.deltaY), 160);
          if (this.edgeScrollAccum >= 220) {
            this.edgeScrollAccum = 0;
            this.boundaryCooldownUntil = now + 950;
            this.onZoomBoundary('in');
          }
        } else if (zoomingOut && this.boundaryConfig.zoomOutDist !== null && dist >= this.boundaryConfig.zoomOutDist * 0.96) {
          this.edgeScrollAccum += Math.min(Math.abs(e.deltaY), 160);
          if (this.edgeScrollAccum >= 260) {
            this.edgeScrollAccum = 0;
            this.boundaryCooldownUntil = now + 950;
            this.onZoomBoundary('out');
          }
        } else {
          this.edgeScrollAccum = Math.max(0, this.edgeScrollAccum - 40);
        }
      },
      { passive: true }
    );
  }

  _setMode(mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    if (this.onModeChange) this.onModeChange(mode);
  }

  setMode(mode) {
    this._baseMode = mode;
    this._setMode(mode);
  }

  setReducedMotion(flag) {
    this.reducedMotion = !!flag;
    this.controls.enableDamping = !flag;
  }

  configureLevelLimits({
    minDistance,
    maxDistance,
    enablePan = true,
    zoomInDist = null,
    zoomOutDist = null,
    baseMode = CAMERA_MODES.ORBIT,
    rotateSpeed = 0.65,
    near = 0.05,
    far = 3000
  }) {
    this.controls.minDistance = minDistance;
    this.controls.maxDistance = maxDistance;
    this.controls.enablePan = enablePan;
    this.controls.rotateSpeed = rotateSpeed;
    this.camera.near = near;
    this.camera.far = far;
    this.camera.updateProjectionMatrix();

    this.boundaryConfig.zoomInDist = zoomInDist;
    this.boundaryConfig.zoomOutDist = zoomOutDist;
    this.edgeScrollAccum = 0;
    this.boundaryCooldownUntil = performance.now() + 700;
    this._baseMode = baseMode;
    this._setMode(baseMode);
  }

  setFollowTarget(fn) {
    this.followTargetFn = fn;
    if (fn) {
      const p = fn();
      if (p) this.lastFollowPos.copy(p);
    }
  }

  clearFollowTarget() {
    this.followTargetFn = null;
  }

  /**
   * Instant pose (used sparingly on initial boot or origin rebase).
   */
  setPose(pos, target) {
    this.transition = null;
    this.camera.position.set(pos.x, pos.y, pos.z);
    this.controls.target.set(target.x, target.y, target.z);
    this.controls.update();
  }

  /**
   * Smooth cinematic transition to target position and camera offset.
   */
  flyTo({
    position,
    target,
    duration = 1.35,
    arcHeight = 0,
    interruptible = true,
    onUpdate = null,
    onComplete = null
  }) {
    const dur = this.reducedMotion ? 0.01 : Math.max(0.15, duration);
    this._setMode(CAMERA_MODES.CINEMATIC);

    this.transition = {
      startPos: this.camera.position.clone(),
      endPos: position.clone(),
      startTarget: this.controls.target.clone(),
      endTarget: target.clone(),
      arcHeight,
      elapsed: 0,
      duration: dur,
      interruptible,
      onUpdate,
      onComplete
    };
  }

  /**
   * Rotate camera smoothly to inspect a specific (lat, lon) on a tilted planet mesh
   * in local Planet/Overview coordinates (center at 0,0,0, radius = 1).
   */
  focusLatLon(latDeg, lonDeg, planetGroupQuaternion, distance = 2.45, duration = 1.05) {
    const localPt = latLonToVec3(latDeg, lonDeg, distance, new THREE.Vector3());
    if (planetGroupQuaternion) {
      localPt.applyQuaternion(planetGroupQuaternion);
    }
    this.flyTo({
      position: localPt,
      target: new THREE.Vector3(0, 0, 0),
      duration,
      arcHeight: 0.4,
      interruptible: true,
      onComplete: () => this._setMode(this._baseMode || CAMERA_MODES.OVERVIEW)
    });
  }

  /**
   * Programmatic smooth zoom button step (+1 = zoom in, -1 = zoom out).
   */
  stepZoom(direction) {
    const dist = this.camera.position.distanceTo(this.controls.target);
    const factor = direction > 0 ? 0.72 : 1.38;
    const minD = this.controls.minDistance;
    const maxD = this.controls.maxDistance;
    const nextDist = clamp(dist * factor, minD, maxD);

    if (direction > 0 && this.boundaryConfig.zoomInDist !== null && dist <= this.boundaryConfig.zoomInDist * 1.08 && this.onZoomBoundary) {
      this.onZoomBoundary('in');
      return;
    }
    if (direction < 0 && this.boundaryConfig.zoomOutDist !== null && dist >= this.boundaryConfig.zoomOutDist * 0.92 && this.onZoomBoundary) {
      this.onZoomBoundary('out');
      return;
    }

    this._tmpDir.subVectors(this.camera.position, this.controls.target).normalize();
    const endPos = this.controls.target.clone().addScaledVector(this._tmpDir, nextDist);
    this.flyTo({
      position: endPos,
      target: this.controls.target.clone(),
      duration: 0.45,
      interruptible: true,
      onComplete: () => this._setMode(this._baseMode || CAMERA_MODES.ORBIT)
    });
  }

  /**
   * Cancel active transition cleanly.
   */
  cancelTransition() {
    if (this.transition) {
      this.transition = null;
      this._setMode(this._baseMode || CAMERA_MODES.ORBIT);
    }
  }

  update(dt) {
    // Move camera + target together with tracked orbiting planet in Solar System view
    if (this.followTargetFn && !this.transition) {
      const currentPos = this.followTargetFn();
      if (currentPos) {
        this._tmpVec.subVectors(currentPos, this.lastFollowPos);
        this.camera.position.add(this._tmpVec);
        this.controls.target.add(this._tmpVec);
        this.lastFollowPos.copy(currentPos);
      }
    }

    if (this.transition) {
      const tr = this.transition;
      tr.elapsed += dt;
      const rawT = clamp(tr.elapsed / tr.duration, 0, 1);
      const t = easeInOutCubic(rawT);

      this._tmpVec.lerpVectors(tr.startPos, tr.endPos, t);
      if (tr.arcHeight > 0) {
        const arc = Math.sin(t * Math.PI) * tr.arcHeight;
        this._tmpVec.y += arc;
      }

      // Dynamic end target if following a moving body
      const endTarget = tr.endTarget;
      this._tmpVec2.lerpVectors(tr.startTarget, endTarget, t);

      this.camera.position.copy(this._tmpVec);
      this.controls.target.copy(this._tmpVec2);
      this.camera.lookAt(this.controls.target);

      if (tr.onUpdate) tr.onUpdate(rawT, t);

      if (rawT >= 1) {
        this.transition = null;
        this.controls.update();
        this._setMode(this._baseMode || CAMERA_MODES.ORBIT);
        if (tr.onComplete) tr.onComplete();
      }
    } else {
      this.controls.update();
    }

    // Dynamic clipping plane management to keep depth buffer sharp at close planet zoom
    const dist = this.camera.position.distanceTo(this.controls.target);
    if (this.controls.minDistance >= 1.0 && this.controls.maxDistance <= 12.0) {
      // Planet / Overview local precision frame
      const idealNear = clamp(dist * 0.02, 0.015, 0.25);
      if (Math.abs(this.camera.near - idealNear) > 0.008) {
        this.camera.near = idealNear;
        this.camera.updateProjectionMatrix();
      }
    }
  }

  dispose() {
    this.controls.dispose();
  }
}
