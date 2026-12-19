/**
 * INTERACTVERSE — Settings, Quality, Audio & Accessibility Modal Controller
 */

import { QUALITY_PRESETS } from '../data/DataSources.js';
import { clearChildren, el } from '../core/Utils.js';

export class SettingsPanel {
  constructor({ recommendedQuality, currentQuality, audioEngine, callbacks }) {
    this.recommendedQuality = recommendedQuality;
    this.currentQuality = currentQuality;
    this.audio = audioEngine;
    this.cb = callbacks || {};

    this.modal = document.getElementById('settings-modal');
    this.openBtn = document.getElementById('settings-open-btn');
    this.closeBtn = document.getElementById('settings-close-btn');
    this.qualityWrap = document.getElementById('quality-selector');
    this.bloomToggle = document.getElementById('set-bloom');
    this.motionToggle = document.getElementById('set-reduced-motion');
    this.perfToggle = document.getElementById('set-perf');
    this.muteToggle = document.getElementById('set-audio-mute');
    this.volSlider = document.getElementById('set-audio-vol');
    this.topAudioBtn = document.getElementById('audio-toggle-btn');

    this._init();
  }

  _init() {
    if (this.openBtn) this.openBtn.addEventListener('click', () => this.open());
    if (this.closeBtn) this.closeBtn.addEventListener('click', () => this.close());
    if (this.modal) {
      this.modal.addEventListener('click', (e) => {
        if (e.target === this.modal) this.close();
      });
    }

    this._renderQualityButtons();

    if (this.bloomToggle) {
      this.bloomToggle.checked = QUALITY_PRESETS[this.currentQuality].bloom;
      this.bloomToggle.addEventListener('change', () => {
        this.cb.onBloomChange?.(this.bloomToggle.checked);
      });
    }
    if (this.motionToggle) {
      const sysReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.motionToggle.checked = sysReduced;
      this.motionToggle.addEventListener('change', () => {
        this.cb.onReducedMotionChange?.(this.motionToggle.checked);
      });
    }
    if (this.perfToggle) {
      this.perfToggle.addEventListener('change', () => {
        this.cb.onPerfToggle?.(this.perfToggle.checked);
      });
    }

    const syncAudioUI = () => {
      if (this.muteToggle) this.muteToggle.checked = this.audio.muted;
      if (this.volSlider) this.volSlider.value = String(Math.round(this.audio.volume * 100));
      if (this.topAudioBtn) {
        this.topAudioBtn.setAttribute('aria-pressed', String(!this.audio.muted));
        this.topAudioBtn.setAttribute('aria-label', this.audio.muted ? 'Enable cosmic audio' : 'Mute cosmic audio');
        this.topAudioBtn.textContent = this.audio.muted ? 'Audio Off' : 'Audio On';
      }
    };
    syncAudioUI();

    if (this.topAudioBtn) {
      this.topAudioBtn.addEventListener('click', () => {
        this.audio.setMuted(!this.audio.muted);
        syncAudioUI();
      });
    }
    if (this.muteToggle) {
      this.muteToggle.addEventListener('change', () => {
        this.audio.setMuted(this.muteToggle.checked);
        syncAudioUI();
      });
    }
    if (this.volSlider) {
      this.volSlider.addEventListener('input', () => {
        this.audio.setVolume(Number(this.volSlider.value) / 100);
        if (this.audio.muted && Number(this.volSlider.value) > 0) {
          this.audio.setMuted(false);
        }
        syncAudioUI();
      });
    }
  }

  _renderQualityButtons() {
    if (!this.qualityWrap) return;
    clearChildren(this.qualityWrap);
    for (const qId of ['LOW', 'MEDIUM', 'HIGH', 'ULTRA']) {
      const q = QUALITY_PRESETS[qId];
      const btn = el(
        'button',
        {
          type: 'button',
          className: `quality-btn${this.currentQuality === qId ? ' is-active' : ''}`,
          'aria-pressed': String(this.currentQuality === qId),
          onclick: () => {
            this.currentQuality = qId;
            if (this.bloomToggle) this.bloomToggle.checked = q.bloom;
            this._renderQualityButtons();
            this.cb.onQualityChange?.(qId);
          }
        },
        el('strong', { text: q.label }),
        qId === this.recommendedQuality ? el('span', { className: 'rec-tag', text: 'Auto' }) : null
      );
      this.qualityWrap.appendChild(btn);
    }
  }

  open() {
    if (!this.modal) return;
    this.modal.hidden = false;
    this.modal.classList.add('is-open');
    this.closeBtn?.focus();
  }

  close() {
    if (!this.modal) return;
    this.modal.classList.remove('is-open');
    this.modal.hidden = true;
  }
}
