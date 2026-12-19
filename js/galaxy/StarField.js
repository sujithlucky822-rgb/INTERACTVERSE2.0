/**
 * INTERACTVERSE — Deep-Space Sky Dome & Distant Starfield
 * Creates an atmospheric deep-space backdrop with subtle background nebula wash,
 * twinkling multi-temperature stars, and faint distant galaxies so the void
 * feels cavernous and alive from every 360° camera angle.
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { createRng } from '../core/Utils.js';

export class StarField {
  constructor(quality) {
    this.group = new THREE.Group();
    this.group.name = 'DeepSpaceBackground';
    this.timeUniform = { value: 0 };
    this._buildSkyDome();
    this._buildStars(quality.skyStars || 5000);
    this._buildDistantGalaxies();
  }

  _buildSkyDome() {
    const geom = new THREE.SphereGeometry(1400, 32, 24);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uOpacity: { value: 1.0 }
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        uniform float uOpacity;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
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
            p *= 2.07;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 d = normalize(vDir);
          // Tilt subtle background cosmic band
          float band = exp(-pow(abs(d.y * 0.92 + d.x * 0.34), 1.6) * 5.2);
          float n1 = fbm(d * 3.8 + vec3(1.2, -0.7, 2.3));
          float n2 = fbm(d * 7.5 + vec3(-2.1, 1.4, 0.8));

          vec3 base = vec3(0.008, 0.013, 0.026);
          vec3 coolNeb = vec3(0.028, 0.058, 0.115) * band * (0.45 + 0.9 * n1);
          vec3 warmDust = vec3(0.048, 0.036, 0.052) * band * smoothstep(0.45, 0.82, n2) * 0.55;
          vec3 subtleGlow = vec3(0.014, 0.028, 0.06) * smoothstep(0.48, 0.88, n1) * 0.5;

          vec3 col = base + coolNeb + warmDust + subtleGlow;
          gl_FragColor = vec4(col * uOpacity, 1.0);
        }
      `
    });
    this.skyDome = new THREE.Mesh(geom, mat);
    this.skyDome.frustumCulled = false;
    this.group.add(this.skyDome);
  }

  _buildStars(count) {
    const rng = createRng(42077);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    // Realistic stellar color tint palette (O/B blue-white -> G warm -> K/M amber)
    const palette = [
      new THREE.Color('#9ec4ff'),
      new THREE.Color('#c8dcff'),
      new THREE.Color('#f4f7ff'),
      new THREE.Color('#fff1da'),
      new THREE.Color('#ffd3a1')
    ];

    for (let i = 0; i < count; i++) {
      const u = rng();
      const v = rng();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = 720 + rng() * 520;

      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const pick = rng();
      const c =
        pick < 0.16 ? palette[0] :
        pick < 0.38 ? palette[1] :
        pick < 0.72 ? palette[2] :
        pick < 0.90 ? palette[3] : palette[4];

      const brightness = 0.42 + Math.pow(rng(), 2.2) * 0.58;
      colors[i * 3] = c.r * brightness;
      colors[i * 3 + 1] = c.g * brightness;
      colors[i * 3 + 2] = c.b * brightness;

      sizes[i] = 1.0 + Math.pow(rng(), 3.2) * 4.2;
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
      uniforms: {
        uTime: this.timeUniform,
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
      },
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aPhase;
        varying vec3 vColor;
        varying float vTwinkle;
        uniform float uTime;
        uniform float uPixelRatio;

        void main() {
          vColor = color;
          vTwinkle = 0.80 + 0.20 * sin(uTime * 1.15 + aPhase * 4.0);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.0, d);
          float alpha = pow(core, 2.2) * vTwinkle;
          gl_FragColor = vec4(vColor * (0.9 + core * 0.5), alpha);
        }
      `
    });

    this.starPoints = new THREE.Points(geom, mat);
    this.starPoints.frustumCulled = false;
    this.group.add(this.starPoints);
  }

  _buildDistantGalaxies() {
    // Paint a soft tilted oval sprite texture for faint distant background galaxies
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,244,225,0.55)');
    g.addColorStop(0.25, 'rgba(175,205,255,0.28)');
    g.addColorStop(0.65, 'rgba(100,135,210,0.06)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;

    const rng = createRng(8811);
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.2 + rng() * 0.22
      });
      const s = new THREE.Sprite(mat);
      const u = rng();
      const v = rng();
      const th = u * Math.PI * 2;
      const ph = Math.acos(2 * v - 1);
      const r = 980;
      s.position.set(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th));
      const scale = 18 + rng() * 34;
      s.scale.set(scale * (1.2 + rng() * 0.9), scale * (0.45 + rng() * 0.35), 1);
      this.group.add(s);
    }
  }

  update(elapsed) {
    this.timeUniform.value = elapsed;
    // Keep sky dome locked subtly to infinite horizon without rotating wildly
    this.group.rotation.y = elapsed * 0.0025;
  }

  rebuild(quality) {
    if (this.starPoints) {
      this.group.remove(this.starPoints);
      this.starPoints.geometry.dispose();
      this.starPoints.material.dispose();
    }
    this._buildStars(quality.skyStars || 5000);
  }
}
