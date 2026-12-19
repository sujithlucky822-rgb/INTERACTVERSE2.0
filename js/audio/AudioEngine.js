/**
 * INTERACTVERSE — Procedural Web Audio Synthesizer
 * Zero external audio files required. Muted by default to respect
 * browser autoplay restrictions and user comfort.
 */

import { safeStorageGet, safeStorageSet } from '../core/Utils.js';

export class AudioEngine {
  constructor() {
    const saved = safeStorageGet('iv_audio', { muted: true, volume: 0.35 });
    this.muted = saved.muted !== false;
    this.volume = typeof saved.volume === 'number' ? saved.volume : 0.35;
    this.ctx = null;
    this.masterGain = null;
    this.ambientGain = null;
    this.ambientStarted = false;
  }

  _ensureContext() {
    if (this.muted) return false;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.ambientStarted) {
      this._startAmbientDrone();
    }
    return true;
  }

  _startAmbientDrone() {
    if (!this.ctx || this.ambientStarted) return;
    this.ambientStarted = true;

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0.0;
    this.ambientGain.connect(this.masterGain);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    filter.connect(this.ambientGain);

    // Subtle deep-space harmonic chord (A1 + E2 + B2)
    for (const freq of [55, 82.41, 123.47]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.value = freq === 55 ? 0.14 : 0.06;
      osc.connect(g);
      g.connect(filter);
      osc.start();
    }

    // Gentle fade-in
    this.ambientGain.gain.setTargetAtTime(0.45, this.ctx.currentTime, 1.4);
  }

  setMuted(muted) {
    this.muted = !!muted;
    safeStorageSet('iv_audio', { muted: this.muted, volume: this.volume });
    if (!this.muted) {
      this._ensureContext();
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.25);
      }
      if (this.ambientGain) {
        this.ambientGain.gain.setTargetAtTime(0.45, this.ctx.currentTime, 0.5);
      }
    } else if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.18);
    }
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    safeStorageSet('iv_audio', { muted: this.muted, volume: this.volume });
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.1);
    }
  }

  playClick() {
    if (!this._ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.06);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playSelect() {
    if (!this._ensureContext()) return;
    const now = this.ctx.currentTime;
    for (const [f, delay] of [[440, 0], [659.25, 0.055]]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + delay);
      g.gain.setValueAtTime(0.0001, now + delay);
      g.gain.linearRampToValueAtTime(0.06, now + delay + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.28);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + delay);
      osc.stop(now + delay + 0.3);
    }
  }

  playTransition() {
    if (!this._ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.45);
    osc.frequency.exponentialRampToValueAtTime(65, now + 1.0);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(180, now);
    filter.frequency.exponentialRampToValueAtTime(620, now + 0.42);
    filter.frequency.exponentialRampToValueAtTime(140, now + 1.0);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.02);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.05);
  }
}
