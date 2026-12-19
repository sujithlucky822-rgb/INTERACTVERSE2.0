/**
 * INTERACTVERSE — Navigation Sidebar, Breadcrumbs, Control Dock & 3D Labels
 * Implements screen-space collision culling on projected 3D labels so names
 * remain clean, legible, and clickable at every zoom level.
 */

import { clearChildren, el, formatLatLon } from '../core/Utils.js';
import { STAR_SYSTEMS } from '../data/AstronomyData.js';
import { PlanetInformation } from '../planets/PlanetInformation.js';
import { LEVELS } from '../core/ScaleManager.js';

export class NavigationUI {
  constructor(callbacks) {
    this.cb = callbacks || {};
    this.sidebar = document.getElementById('explorer-sidebar');
    this.treeEl = document.getElementById('explorer-tree');
    this.historyEl = document.getElementById('explorer-history');
    this.searchInput = document.getElementById('explorer-search');
    this.searchResults = document.getElementById('explorer-search-results');
    this.breadcrumbEl = document.getElementById('breadcrumbs');
    this.labelsLayer = document.getElementById('labels-layer');
    this.overviewBar = document.getElementById('overview-toolbar');
    this.systemBar = document.getElementById('system-controls');
    this.planetBar = document.getElementById('planet-controls');
    this.cursorLatLonEl = document.getElementById('overview-cursor-coords');

    this.sidebarOpen = window.innerWidth >= 1024;
    this.labelsVisible = true;
    this.labelPool = new Map();
    this.lastLabelRender = 0;

    this._initSidebar();
    this._initSearch();
    this._initControlDock();
    this._initOverviewToolbar();
    this._applySidebarState();
  }

  _initSidebar() {
    const toggleBtn = document.getElementById('sidebar-toggle-btn');
    const closeBtn = document.getElementById('sidebar-close-btn');
    if (toggleBtn) toggleBtn.addEventListener('click', () => this.toggleSidebar());
    if (closeBtn) closeBtn.addEventListener('click', () => this.setSidebarOpen(false));
    this.renderTree(null);
  }

  setSidebarOpen(open) {
    this.sidebarOpen = !!open;
    this._applySidebarState();
  }

  toggleSidebar() {
    this.setSidebarOpen(!this.sidebarOpen);
  }

  _applySidebarState() {
    if (!this.sidebar) return;
    this.sidebar.classList.toggle('is-open', this.sidebarOpen);
    this.sidebar.setAttribute('aria-hidden', String(!this.sidebarOpen));
  }

  _initSearch() {
    if (!this.searchInput || !this.searchResults) return;
    this.searchInput.addEventListener('input', () => {
      const q = this.searchInput.value.trim();
      clearChildren(this.searchResults);
      if (!q) {
        this.searchResults.hidden = true;
        return;
      }
      const matches = PlanetInformation.search(q);
      this.searchResults.hidden = false;
      if (!matches.length) {
        this.searchResults.appendChild(el('div', { className: 'search-empty', text: 'No matching cosmic objects.' }));
        return;
      }
      for (const m of matches) {
        this.searchResults.appendChild(
          el(
            'button',
            {
              type: 'button',
              className: 'search-item',
              onclick: () => {
                this.searchResults.hidden = true;
                this.searchInput.value = '';
                this.cb.onSearchSelect?.(m);
                if (window.innerWidth < 900) this.setSidebarOpen(false);
              }
            },
            el('strong', { text: m.name }),
            el('span', { text: m.meta })
          )
        );
      }
    });
  }

  _initControlDock() {
    const bind = (id, fn) => {
      const node = document.getElementById(id);
      if (node) node.addEventListener('click', fn);
      return node;
    };

    bind('btn-zoom-in', () => this.cb.onZoomStep?.(1));
    bind('btn-zoom-out', () => this.cb.onZoomStep?.(-1));
    bind('btn-reset-view', () => this.cb.onReset?.());
    bind('btn-step-back', () => this.cb.onStepBack?.());
    bind('btn-toggle-labels', (e) => {
      this.labelsVisible = !this.labelsVisible;
      if (this.labelsLayer) this.labelsLayer.hidden = !this.labelsVisible;
      e.currentTarget.setAttribute('aria-pressed', String(this.labelsVisible));
      e.currentTarget.classList.toggle('is-active', this.labelsVisible);
      this.cb.onLabelsToggle?.(this.labelsVisible);
    });

    const playBtn = document.getElementById('btn-play-pause');
    if (playBtn) {
      playBtn.addEventListener('click', () => {
        const paused = this.cb.onTogglePlay?.();
        playBtn.setAttribute('aria-pressed', String(!paused));
        playBtn.textContent = paused ? 'Play' : 'Pause';
      });
    }

    const speedSel = document.getElementById('sim-speed-select');
    if (speedSel) {
      speedSel.addEventListener('change', () => {
        this.cb.onSpeedChange?.(Number(speedSel.value) || 1);
      });
    }

    const orbitSel = document.getElementById('orbit-visibility-select');
    if (orbitSel) {
      orbitSel.addEventListener('change', () => {
        this.cb.onOrbitModeChange?.(orbitSel.value);
      });
    }

    const hzBtn = document.getElementById('btn-hz-toggle');
    if (hzBtn) {
      hzBtn.addEventListener('click', () => {
        const active = hzBtn.getAttribute('aria-pressed') !== 'true';
        hzBtn.setAttribute('aria-pressed', String(active));
        hzBtn.classList.toggle('is-active', active);
        this.cb.onHabitableZoneToggle?.(active);
      });
    }

    const spinBtn = document.getElementById('btn-planet-spin');
    if (spinBtn) {
      spinBtn.addEventListener('click', () => {
        const active = this.cb.onTogglePlanetSpin?.();
        spinBtn.setAttribute('aria-pressed', String(active));
        spinBtn.textContent = active ? 'Spin On' : 'Spin Off';
      });
    }

    const enterOverviewBtn = document.getElementById('btn-enter-overview');
    if (enterOverviewBtn) {
      enterOverviewBtn.addEventListener('click', () => this.cb.onEnterOverview?.());
    }
  }

  _initOverviewToolbar() {
    const toggle = (id, cb) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener('click', () => {
        const on = btn.getAttribute('aria-pressed') !== 'true';
        btn.setAttribute('aria-pressed', String(on));
        btn.classList.toggle('is-active', on);
        cb(on);
      });
    };

    toggle('ov-graticule-btn', (v) => this.cb.onOverviewToggle?.('graticule', v));
    toggle('ov-axis-btn', (v) => this.cb.onOverviewToggle?.('axis', v));
    toggle('ov-pins-btn', (v) => this.cb.onOverviewToggle?.('pins', v));
    toggle('ov-clouds-btn', (v) => this.cb.onOverviewToggle?.('clouds', v));
    toggle('ov-atmo-btn', (v) => this.cb.onOverviewToggle?.('atmo', v));

    const sunSlider = document.getElementById('ov-sun-slider');
    if (sunSlider) {
      sunSlider.addEventListener('input', () => {
        this.cb.onSunAngleChange?.(Number(sunSlider.value));
      });
    }

    document.querySelectorAll('[data-ov-layer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const layer = btn.getAttribute('data-ov-layer');
        document.querySelectorAll('[data-ov-layer]').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        this.cb.onLayerModeChange?.(layer);
      });
    });
  }

  renderTree(snapshot) {
    if (!this.treeEl) return;
    clearChildren(this.treeEl);

    const activeLvl = snapshot ? snapshot.level : LEVELS.GALAXY;
    const activeSysId = snapshot ? snapshot.selectedSystemId : 'solar';
    const activeBodyId = snapshot && snapshot.body ? snapshot.body.id : null;

    // Galaxy Root
    this.treeEl.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: `tree-item tree-galaxy${activeLvl === LEVELS.GALAXY ? ' is-active' : ''}`,
          onclick: () => {
            this.cb.onGoGalaxy?.();
            if (window.innerWidth < 900) this.setSidebarOpen(false);
          }
        },
        el('span', { className: 'tree-dot tree-dot-galaxy' }),
        el('span', { text: 'Milky Way Galaxy' }),
        el('span', { className: 'tree-tag', text: 'L1' })
      )
    );

    const sysHeader = el('div', { className: 'tree-section-label', text: `Star Systems (${STAR_SYSTEMS.length})` });
    this.treeEl.appendChild(sysHeader);

    for (const sys of STAR_SYSTEMS) {
      const isActiveSys = sys.id === activeSysId && activeLvl !== LEVELS.GALAXY;
      const sysRow = el(
        'button',
        {
          type: 'button',
          className: `tree-item tree-system${isActiveSys && !activeBodyId ? ' is-active' : ''}`,
          onclick: () => {
            this.cb.onEnterSystem?.(sys.id);
            if (window.innerWidth < 900) this.setSidebarOpen(false);
          }
        },
        el('span', { className: 'tree-dot', style: { background: sys.starColor } }),
        el('span', { text: sys.name }),
        el('span', { className: 'tree-tag', text: sys.distanceFromEarthLy === 0 ? '0 ly' : `${sys.distanceFromEarthLy} ly` })
      );
      this.treeEl.appendChild(sysRow);

      // Expand planets for the active system (or Solar System initially)
      if (sys.id === activeSysId) {
        const sub = el('div', { className: 'tree-children' });
        for (const b of sys.bodies) {
          const isB = b.id === activeBodyId;
          sub.appendChild(
            el(
              'button',
              {
                type: 'button',
                className: `tree-item tree-body${isB ? ' is-active' : ''}`,
                onclick: () => {
                  this.cb.onTreeSelectBody?.(b, sys);
                  if (window.innerWidth < 900) this.setSidebarOpen(false);
                }
              },
              el('span', { className: 'tree-dot', style: { background: b.colorPreview || '#89c2ff' } }),
              el('span', { text: b.name }),
              el('span', { className: 'tree-tag', text: b.category === 'dwarf' ? 'Dwarf' : b.moons?.length ? `${b.moons.length}m` : '' })
            )
          );
        }
        this.treeEl.appendChild(sub);
      }
    }
  }

  renderHistory(history) {
    if (!this.historyEl) return;
    clearChildren(this.historyEl);
    for (const h of history.slice(0, 6)) {
      this.historyEl.appendChild(
        el(
          'button',
          {
            type: 'button',
            className: 'history-chip',
            onclick: () => this.cb.onHistorySelect?.(h)
          },
          el('span', { text: h.label }),
          el('span', { className: 'history-lvl', text: h.level === LEVELS.GALAXY ? 'L1' : h.level === LEVELS.SYSTEM ? 'L2' : h.level === LEVELS.PLANET ? 'L3' : 'L4' })
        )
      );
    }
  }

  updateBreadcrumbs(snapshot) {
    if (!this.breadcrumbEl) return;
    clearChildren(this.breadcrumbEl);

    const push = (label, active, onclick) => {
      if (this.breadcrumbEl.childNodes.length) {
        this.breadcrumbEl.appendChild(el('span', { className: 'crumb-sep', 'aria-hidden': 'true', text: '›' }));
      }
      this.breadcrumbEl.appendChild(
        active
          ? el('span', { className: 'crumb-current', 'aria-current': 'page', text: label })
          : el('button', { type: 'button', className: 'crumb-link', text: label, onclick })
      );
    };

    push('Milky Way', snapshot.level === LEVELS.GALAXY, () => this.cb.onGoGalaxy?.());
    if (snapshot.level !== LEVELS.GALAXY && snapshot.system) {
      push(snapshot.system.name, snapshot.level === LEVELS.SYSTEM, () => this.cb.onEnterSystem?.(snapshot.system.id));
    }
    if ((snapshot.level === LEVELS.PLANET || snapshot.level === LEVELS.OVERVIEW) && snapshot.body) {
      push(snapshot.body.name, snapshot.level === LEVELS.PLANET, () => this.cb.onEnterPlanet?.(snapshot.body, snapshot.system));
    }
    if (snapshot.level === LEVELS.OVERVIEW) {
      push('Overview', true, null);
    }
  }

  updateLevelControls(snapshot) {
    const lvl = snapshot.level;
    if (this.systemBar) this.systemBar.hidden = lvl !== LEVELS.SYSTEM;
    if (this.planetBar) this.planetBar.hidden = lvl !== LEVELS.PLANET;
    if (this.overviewBar) this.overviewBar.hidden = lvl !== LEVELS.OVERVIEW;
    const stepBack = document.getElementById('btn-step-back');
    if (stepBack) stepBack.disabled = lvl === LEVELS.GALAXY;
    this.renderTree(snapshot);
    this.renderHistory(snapshot.history || []);
    this.updateBreadcrumbs(snapshot);
  }

  setOverviewCursorCoords(coords) {
    if (!this.cursorLatLonEl) return;
    this.cursorLatLonEl.textContent = coords ? formatLatLon(coords.lat, coords.lon) : 'Hover globe for lat/lon';
  }

  setLabelsVisible(visible) {
    this.labelsVisible = !!visible;
    if (this.labelsLayer) this.labelsLayer.hidden = !this.labelsVisible;
  }

  /**
   * Projects & renders 3D HTML labels with smart priority-based collision culling.
   */
  renderLabels(anchors, width, height) {
    if (!this.labelsLayer || !this.labelsVisible) return;
    const now = performance.now();
    if (now - this.lastLabelRender < 32) return;
    this.lastLabelRender = now;

    // Sort highest priority first so selected/major bodies win overlap checks
    anchors.sort((a, b) => (b.priority || 0) - (a.priority || 0));
    const placedBoxes = [];
    const seenIds = new Set();

    for (const a of anchors) {
      if (a.x < 40 || a.x > width - 40 || a.y < 52 || a.y > height - 92) continue;

      const boxW = Math.max(76, a.label.length * 7.2 + 20);
      const boxH = a.sublabel ? 30 : 20;
      const box = { l: a.x - boxW * 0.5, r: a.x + boxW * 0.5, t: a.y - boxH, b: a.y };

      const overlaps = !a.selected && !a.hovered && placedBoxes.some(
        (p) => box.l < p.r && box.r > p.l && box.t < p.b && box.b > p.t
      );
      if (overlaps) continue;
      placedBoxes.push(box);
      seenIds.add(a.id);

      let btn = this.labelPool.get(a.id);
      if (!btn) {
        btn = el(
          'button',
          {
            type: 'button',
            className: `world-label kind-${a.kind}`,
            onclick: () => this.cb.onLabelClick?.(a),
            ondblclick: () => this.cb.onLabelDblClick?.(a)
          },
          el('span', { className: 'wl-name' }),
          a.sublabel ? el('span', { className: 'wl-sub' }) : null
        );
        this.labelPool.set(a.id, btn);
        this.labelsLayer.appendChild(btn);
      }

      btn.querySelector('.wl-name').textContent = a.label;
      const subEl = btn.querySelector('.wl-sub');
      if (subEl && a.sublabel) subEl.textContent = a.sublabel;

      btn.classList.toggle('is-selected', !!a.selected);
      btn.classList.toggle('is-hovered', !!a.hovered);
      btn.style.transform = `translate3d(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      btn.style.display = 'flex';
    }

    for (const [id, btn] of this.labelPool.entries()) {
      if (!seenIds.has(id)) {
        btn.style.display = 'none';
      }
    }
  }

  clearLabels() {
    if (this.labelsLayer) clearChildren(this.labelsLayer);
    this.labelPool.clear();
  }
}
