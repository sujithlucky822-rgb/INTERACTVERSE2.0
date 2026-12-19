/**
 * INTERACTVERSE — Real-Time Distance, Scale & Telemetry Display
 * Throttles DOM updates (~18 Hz) for zero layout thrash while maintaining smooth
 * real-time tabular numeral readouts from live Three.js camera/target coordinates.
 */

export class DistanceDisplay {
  constructor() {
    this.targetEl = document.getElementById('hud-target');
    this.distEl = document.getElementById('hud-distance');
    this.unitEl = document.getElementById('hud-unit');
    this.scaleEl = document.getElementById('hud-scale');
    this.levelEl = document.getElementById('hud-level');
    this.altWrap = document.getElementById('hud-alt-wrap');
    this.altEl = document.getElementById('hud-alt');
    this.modeBadgeEl = document.getElementById('hud-scale-mode');
    this.camModeEl = document.getElementById('hud-cam-mode');
    this.fpsEl = document.getElementById('hud-fps');
    this.perfPanel = document.getElementById('perf-monitor');
    this.lastUpdate = 0;
  }

  update(readout, cameraMode) {
    const now = performance.now();
    if (now - this.lastUpdate < 55) return;
    this.lastUpdate = now;

    if (this.targetEl) this.targetEl.textContent = readout.targetName;
    if (this.distEl) this.distEl.textContent = readout.distanceFormatted;
    if (this.unitEl) this.unitEl.textContent = readout.distanceUnit;
    if (this.scaleEl) this.scaleEl.textContent = readout.scaleLabel;
    if (this.levelEl) this.levelEl.textContent = readout.levelLabel;
    if (this.modeBadgeEl) {
      this.modeBadgeEl.textContent = readout.modeBadge;
      this.modeBadgeEl.classList.toggle('is-simulated', !!readout.isSimulated);
    }
    if (this.camModeEl) this.camModeEl.textContent = cameraMode;

    if (this.altWrap && this.altEl) {
      if (readout.altitudeFormatted !== null && readout.altitudeUnit !== null) {
        this.altWrap.hidden = false;
        this.altEl.textContent = `${readout.altitudeFormatted} ${readout.altitudeUnit}`;
      } else {
        this.altWrap.hidden = true;
      }
    }
  }

  updateStats(stats) {
    if (!this.fpsEl) return;
    this.fpsEl.textContent = `${stats.fps} FPS · ${stats.frameMs.toFixed(1)} ms · ${stats.drawCalls} calls · ${stats.textures} tex`;
  }

  setPerfVisible(visible) {
    if (this.perfPanel) this.perfPanel.hidden = !visible;
  }
}
