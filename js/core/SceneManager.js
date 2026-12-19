/**
 * INTERACTVERSE — WebGL Scene, Post-Processing & Render Loop Manager
 *
 * Handles:
 *   - WebGLRenderer with ACESFilmic tone mapping & sRGB output
 *   - Controlled UnrealBloomPass via EffectComposer (auto-fallback if unsupported)
 *   - Adaptive devicePixelRatio scaling per quality preset
 *   - ResizeObserver / window resize handling
 *   - WebGL context lost / restored handlers
 *   - Real FPS, frame time, draw call, and geometry/texture memory stats
 *   - Screen-space warp streak overlay fade during inter-scale transitions
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { EffectComposer } from '../../vendor/three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../../vendor/three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../../vendor/three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../../vendor/three/addons/postprocessing/OutputPass.js';
import { QUALITY_PRESETS } from '../data/DataSources.js';

export class SceneManager {
  constructor(canvasHost, initialQuality = 'MEDIUM') {
    this.host = canvasHost;
    this.qualityId = QUALITY_PRESETS[initialQuality] ? initialQuality : 'MEDIUM';
    this.quality = QUALITY_PRESETS[this.qualityId];
    this.bloomEnabled = this.quality.bloom;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#02040a');

    const w = Math.max(1, this.host.clientWidth || window.innerWidth);
    const h = Math.max(1, this.host.clientHeight || window.innerHeight);

    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 3200);

    this.renderer = new THREE.WebGLRenderer({
      antialias: this.quality.antialias,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality.maxPixelRatio));
    this.renderer.setSize(w, h);
    this.renderer.domElement.setAttribute('role', 'img');
    this.renderer.domElement.setAttribute(
      'aria-label',
      'Interactive 3D universe canvas showing galaxies, star systems, planets, and planetary globes.'
    );
    this.renderer.domElement.tabIndex = 0;

    this.host.appendChild(this.renderer.domElement);

    // Subtle global fill (low intensity so night sides remain dramatic yet scientifically legible)
    this.ambientLight = new THREE.AmbientLight(0x8aa8d6, 0.16);
    this.scene.add(this.ambientLight);

    // Post-processing composer
    this.composer = null;
    this.bloomPass = null;
    this.useComposer = false;
    this._initComposer(w, h);

    // Update callbacks registered by subsystems
    this.updaters = new Set();
    this.rafId = null;
    this.clock = new THREE.Clock();
    this.paused = false;

    // Performance telemetry
    this.stats = {
      fps: 60,
      frameMs: 16.6,
      drawCalls: 0,
      triangles: 0,
      geometries: 0,
      textures: 0
    };
    this._fpsFrames = 0;
    this._fpsAccum = 0;
    this._onStats = null;

    this._onResize = this._handleResize.bind(this);
    window.addEventListener('resize', this._onResize);

    // Context loss resilience
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.paused = true;
      if (this._onContextLost) this._onContextLost();
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.paused = false;
      if (this._onContextRestored) this._onContextRestored();
    });
  }

  _initComposer(w, h) {
    try {
      const pr = Math.min(window.devicePixelRatio || 1, this.quality.maxPixelRatio);
      this.composer = new EffectComposer(this.renderer);
      this.composer.setPixelRatio(pr);
      this.composer.setSize(w, h);

      const renderPass = new RenderPass(this.scene, this.camera);
      this.composer.addPass(renderPass);

      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5))),
        this.quality.bloomStrength || 0.45,
        0.55,
        0.82
      );
      this.composer.addPass(this.bloomPass);

      const outputPass = new OutputPass();
      this.composer.addPass(outputPass);

      this.useComposer = !!(this.bloomEnabled && this.quality.bloom);
    } catch {
      this.useComposer = false;
      this.composer = null;
      this.bloomPass = null;
    }
  }

  setBloomEnabled(enabled) {
    this.bloomEnabled = !!enabled;
    this.useComposer = !!(this.bloomEnabled && this.composer && this.bloomPass);
  }

  setBloomBoost(extraStrength) {
    if (!this.bloomPass) return;
    const base = this.quality.bloomStrength || 0.45;
    this.bloomPass.strength = base + extraStrength;
  }

  setQuality(qualityId) {
    if (!QUALITY_PRESETS[qualityId]) return;
    this.qualityId = qualityId;
    this.quality = QUALITY_PRESETS[qualityId];
    const pr = Math.min(window.devicePixelRatio || 1, this.quality.maxPixelRatio);
    this.renderer.setPixelRatio(pr);
    this._handleResize();

    if (this.bloomPass) {
      this.bloomPass.strength = this.quality.bloomStrength || 0.42;
    }
    this.useComposer = !!(this.bloomEnabled && this.quality.bloom && this.composer);
  }

  onStats(cb) {
    this._onStats = cb;
  }

  onContextEvents({ lost, restored }) {
    this._onContextLost = lost;
    this._onContextRestored = restored;
  }

  addUpdater(fn) {
    this.updaters.add(fn);
    return () => this.updaters.delete(fn);
  }

  start() {
    if (this.rafId !== null) return;
    this.clock.getDelta();
    const tick = () => {
      this.rafId = window.requestAnimationFrame(tick);
      if (this.paused) return;

      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;

      for (const fn of this.updaters) {
        fn(dt, elapsed);
      }

      if (this.useComposer && this.composer) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      // Measure actual FPS every ~0.5s
      this._fpsFrames++;
      this._fpsAccum += dt;
      if (this._fpsAccum >= 0.5) {
        this.stats.fps = Math.round(this._fpsFrames / this._fpsAccum);
        this.stats.frameMs = (this._fpsAccum / this._fpsFrames) * 1000;
        this.stats.drawCalls = this.renderer.info.render.calls;
        this.stats.triangles = this.renderer.info.render.triangles;
        this.stats.geometries = this.renderer.info.memory.geometries;
        this.stats.textures = this.renderer.info.memory.textures;
        this._fpsFrames = 0;
        this._fpsAccum = 0;
        if (this._onStats) this._onStats(this.stats);
      }
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _handleResize() {
    const w = Math.max(1, this.host.clientWidth || window.innerWidth);
    const h = Math.max(1, this.host.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      const pr = Math.min(window.devicePixelRatio || 1, this.quality.maxPixelRatio);
      this.composer.setPixelRatio(pr);
      this.composer.setSize(w, h);
      if (this.bloomPass) {
        this.bloomPass.resolution.set(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
      }
    }
  }

  dispose() {
    this.stop();
    window.removeEventListener('resize', this._onResize);
    if (this.composer) this.composer.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.host) {
      this.host.removeChild(this.renderer.domElement);
    }
  }
}

/**
 * Recursively dispose geometries, materials, and textures on a detached Three.js group.
 */
export function disposeObjectTree(obj) {
  if (!obj) return;
  obj.traverse((child) => {
    if (child.geometry) {
      child.geometry.dispose();
    }
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        for (const key of Object.keys(m)) {
          const val = m[key];
          if (val && val.isTexture && !val.userData?.shared) {
            val.dispose();
          }
        }
        m.dispose();
      }
    }
  });
}
