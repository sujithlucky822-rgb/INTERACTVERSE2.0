/**
 * INTERACTVERSE — Progressive Planet Texture & Geometry LOD Cache
 *
 * Implements:
 *   - Instant low-res base map caching for Level 2 (Solar System)
 *   - Non-blocking async high-res upgrade (1024px / 2048px) for Level 3 & 4
 *   - Abortable upgrades when switching planets rapidly
 *   - Bounded LRU cache with explicit GPU texture.dispose() to prevent leaks
 */

import { generatePlanetTextureSet, disposeTextureBundle } from './PlanetMaterial.js';

export class PlanetLOD {
  constructor(maxCacheEntries = 18) {
    this.maxCacheEntries = maxCacheEntries;
    this.cache = new Map(); // key -> { bundle, lastUsed }
    this.pendingController = null;
  }

  _key(bodyId, width, includePBR, includeLayers) {
    return `${bodyId}|${width}|${includePBR ? 1 : 0}|${includeLayers ? 1 : 0}`;
  }

  _touch(key, bundle) {
    if (this.cache.has(key)) {
      const entry = this.cache.get(key);
      entry.lastUsed = performance.now();
      return entry.bundle;
    }
    this.cache.set(key, { bundle, lastUsed: performance.now() });
    this._evictIfNeeded();
    return bundle;
  }

  _evictIfNeeded() {
    while (this.cache.size > this.maxCacheEntries) {
      let oldestKey = null;
      let oldestTime = Infinity;
      for (const [k, v] of this.cache.entries()) {
        // Keep small base system thumbnails longer than huge 2048 maps
        const penalty = v.bundle.width >= 1024 ? -60000 : 0;
        if (v.lastUsed + penalty < oldestTime) {
          oldestTime = v.lastUsed + penalty;
          oldestKey = k;
        }
      }
      if (!oldestKey) break;
      const entry = this.cache.get(oldestKey);
      disposeTextureBundle(entry.bundle);
      this.cache.delete(oldestKey);
    }
  }

  /**
   * Synchronous lightweight texture for Level 2 Solar System view.
   */
  getSystemTexture(body, width = 256) {
    const k = this._key(body.id, width, false, false);
    if (this.cache.has(k)) {
      const entry = this.cache.get(k);
      entry.lastUsed = performance.now();
      return entry.bundle;
    }
    const bundle = generatePlanetTextureSet(body, width, {
      includePBR: false,
      includeLayers: false,
      async: false
    });
    return this._touch(k, bundle);
  }

  /**
   * Cancel any in-flight high-res streaming upgrade.
   */
  cancelPending() {
    if (this.pendingController) {
      this.pendingController.abort();
      this.pendingController = null;
    }
  }

  /**
   * Async high-resolution PBR + Relief + Thermal texture loader with progress callback.
   */
  async loadDetailedBundle(body, width = 1024, includeLayers = true, onProgress = null) {
    const k = this._key(body.id, width, true, includeLayers);
    if (this.cache.has(k)) {
      const entry = this.cache.get(k);
      entry.lastUsed = performance.now();
      if (onProgress) onProgress(1);
      return entry.bundle;
    }

    this.cancelPending();
    const ctrl = new AbortController();
    this.pendingController = ctrl;

    const bundle = await generatePlanetTextureSet(body, width, {
      includePBR: true,
      includeLayers,
      async: true,
      signal: ctrl.signal,
      onProgress
    });

    if (this.pendingController === ctrl) {
      this.pendingController = null;
    }
    if (!bundle) return null;
    return this._touch(k, bundle);
  }

  disposeAll() {
    this.cancelPending();
    for (const entry of this.cache.values()) {
      disposeTextureBundle(entry.bundle);
    }
    this.cache.clear();
  }
}
