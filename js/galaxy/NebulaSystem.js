/**
 * INTERACTVERSE — Procedural Volumetric Nebula & Dust Lane System
 *
 * Generates soft fBM-textured cloud sprites placed along the Milky Way's
 * spiral arms:
 *   - Luminous blue/cyan reflection nebulae
 *   - Warm rose/coral H-II ionized star-forming regions
 *   - Dark absorbing interstellar dust clouds framing the bright arms
 *   - Soft golden galactic core glow
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { createRng, noise3D } from '../core/Utils.js';

function createCloudTexture(seed, size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const half = size * 0.5;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x - half) / half;
      const ny = (y - half) / half;
      const dist = Math.hypot(nx, ny);
      const radial = Math.max(0, 1 - dist);
      const falloff = radial * radial * (3 - 2 * radial);

      // Multi-octave organic wispy texture
      let n = 0;
      n += 0.55 * noise3D(nx * 2.4 + 3.1, ny * 2.4 - 1.7, 0.5, seed);
      n += 0.30 * noise3D(nx * 5.2 - 1.3, ny * 5.2 + 2.2, 1.8, seed + 17);
      n += 0.15 * noise3D(nx * 9.5 + 0.4, ny * 9.5 - 0.8, 3.1, seed + 41);

      const alpha = Math.max(0, Math.min(255, Math.round(falloff * (0.28 + 0.92 * n) * 255)));
      const idx = (y * size + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = alpha;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class NebulaSystem {
  constructor(count = 100) {
    this.group = new THREE.Group();
    this.group.name = 'NebulaAndDustSystem';
    this.sprites = [];
    this.textures = [createCloudTexture(19), createCloudTexture(73)];
    this.opacityMultiplier = 1.0;

    this._buildCoreHalo();
    this._buildArmNebulae(count);
  }

  _buildCoreHalo() {
    const coreCanvas = document.createElement('canvas');
    coreCanvas.width = 256;
    coreCanvas.height = 256;
    const ctx = coreCanvas.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 2, 128, 128, 126);
    g.addColorStop(0.0, 'rgba(255, 248, 224, 0.95)');
    g.addColorStop(0.16, 'rgba(255, 212, 148, 0.62)');
    g.addColorStop(0.38, 'rgba(218, 152, 108, 0.24)');
    g.addColorStop(0.7, 'rgba(92, 118, 182, 0.06)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    const coreTex = new THREE.CanvasTexture(coreCanvas);
    coreTex.colorSpace = THREE.SRGBColorSpace;
    this.textures.push(coreTex);

    const coreMat = new THREE.SpriteMaterial({
      map: coreTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.95
    });
    const core = new THREE.Sprite(coreMat);
    core.scale.set(28, 20, 1);
    core.userData.baseOpacity = 0.95;
    this.group.add(core);
    this.sprites.push(core);

    // Secondary elongated bar glow
    const barMat = new THREE.SpriteMaterial({
      map: coreTex,
      color: new THREE.Color('#ffd39a'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.55
    });
    const bar = new THREE.Sprite(barMat);
    bar.scale.set(42, 16, 1);
    bar.userData.baseOpacity = 0.55;
    this.group.add(bar);
    this.sprites.push(bar);
  }

  _buildArmNebulae(count) {
    const rng = createRng(90210);
    const armCount = 4;
    const armTwist = 0.21;
    const armOffsets = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];

    const h2Colors = [
      new THREE.Color('#3b86ff'),
      new THREE.Color('#3fc2e8'),
      new THREE.Color('#c25d8a'),
      new THREE.Color('#80b8ff'),
      new THREE.Color('#f0a278')
    ];

    for (let i = 0; i < count; i++) {
      const armIdx = i % armCount;
      const r = 8 + Math.pow(rng(), 0.78) * 44;
      const baseAngle = armOffsets[armIdx] + r * armTwist;
      const jitterAngle = (rng() - 0.5) * (0.48 + r * 0.006);
      const isDust = rng() < 0.26;
      const angle = baseAngle + jitterAngle + (isDust ? -0.14 : 0);

      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const y = (rng() - 0.5) * (isDust ? 1.8 : 2.8) * Math.exp(-r / 65);

      const tex = this.textures[i % 2];
      let mat;
      let scale;
      let baseOp;

      if (isDust) {
        mat = new THREE.SpriteMaterial({
          map: tex,
          color: new THREE.Color('#09070d'),
          transparent: true,
          depthWrite: false,
          blending: THREE.NormalBlending,
          opacity: 0.42
        });
        scale = 9 + rng() * 14;
        baseOp = 0.42;
      } else {
        const col = rng() < 0.24 ? h2Colors[2] : h2Colors[Math.floor(rng() * h2Colors.length)];
        baseOp = 0.09 + rng() * 0.14;
        mat = new THREE.SpriteMaterial({
          map: tex,
          color: col,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: baseOp
        });
        scale = 7 + rng() * 13;
      }

      const sprite = new THREE.Sprite(mat);
      sprite.position.set(x, y, z);
      sprite.scale.set(scale * (1 + rng() * 0.45), scale * (0.75 + rng() * 0.35), 1);
      sprite.userData.baseOpacity = baseOp;
      this.group.add(sprite);
      this.sprites.push(sprite);
    }
  }

  setOpacity(alpha) {
    this.opacityMultiplier = alpha;
    for (const s of this.sprites) {
      s.material.opacity = s.userData.baseOpacity * alpha;
    }
  }

  dispose() {
    for (const s of this.sprites) {
      s.material.dispose();
    }
    for (const t of this.textures) {
      t.dispose();
    }
    this.sprites = [];
  }
}
