/**
 * INTERACTVERSE — Initial & Progressive Detail Loading UI
 */

export class LoadingUI {
  constructor() {
    this.overlay = document.getElementById('loading-overlay');
    this.statusEl = document.getElementById('loading-status');
    this.barEl = document.getElementById('loading-bar-fill');
    this.streamPill = document.getElementById('stream-pill');
    this.streamText = document.getElementById('stream-pill-text');
    this.streamBar = document.getElementById('stream-pill-fill');
  }

  setProgress(pct, label) {
    if (this.barEl) this.barEl.style.width = `${Math.round(Math.max(0, Math.min(1, pct)) * 100)}%`;
    if (this.statusEl && label) this.statusEl.textContent = label;
  }

  hideInitial() {
    if (!this.overlay) return;
    this.overlay.classList.add('is-hidden');
    window.setTimeout(() => {
      if (this.overlay) this.overlay.hidden = true;
    }, 650);
  }

  setStreamingProgress(progress, label = 'Refining surface detail') {
    if (!this.streamPill) return;
    if (progress <= 0 || progress >= 1) {
      this.streamPill.classList.remove('is-visible');
      return;
    }
    this.streamPill.classList.add('is-visible');
    if (this.streamText) this.streamText.textContent = `${label} · ${Math.round(progress * 100)}%`;
    if (this.streamBar) this.streamBar.style.width = `${Math.round(progress * 100)}%`;
  }
}
