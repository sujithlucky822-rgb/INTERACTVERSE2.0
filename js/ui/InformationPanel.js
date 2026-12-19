/**
 * INTERACTVERSE — Right Scientific Information Panel & Quick Selection Card
 * Uses safe DOM construction (el / textContent) — zero innerHTML XSS exposure.
 */

import { clearChildren, el, formatLatLon } from '../core/Utils.js';
import { PlanetInformation } from '../planets/PlanetInformation.js';
import { LEVELS } from '../core/ScaleManager.js';

const PLANET_TABS = [
  ['overview', 'Overview'],
  ['physical', 'Physical'],
  ['orbital', 'Orbital'],
  ['atmosphere', 'Atmosphere'],
  ['surface', 'Surface'],
  ['missions', 'Science'],
  ['sources', 'Sources']
];

export class InformationPanel {
  constructor(callbacks) {
    this.callbacks = callbacks || {};
    this.panel = document.getElementById('info-panel');
    this.bodyEl = document.getElementById('info-panel-body');
    this.titleEl = document.getElementById('info-panel-title');
    this.subtitleEl = document.getElementById('info-panel-subtitle');
    this.badgeEl = document.getElementById('info-panel-badge');
    this.tabsEl = document.getElementById('info-panel-tabs');
    this.actionsEl = document.getElementById('info-panel-actions');
    this.closeBtn = document.getElementById('info-close-btn');
    this.miniCard = document.getElementById('mini-select-card');
    this.featureCard = document.getElementById('feature-popover');

    this.activeTab = 'overview';
    this.currentDossier = null;
    this.currentLevel = LEVELS.GALAXY;
    this.isOpen = window.innerWidth >= 1120;

    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.setOpen(false));
    }
    this._applyOpenState();
  }

  setOpen(open) {
    this.isOpen = !!open;
    this._applyOpenState();
  }

  toggleOpen() {
    this.setOpen(!this.isOpen);
  }

  _applyOpenState() {
    if (!this.panel) return;
    this.panel.classList.toggle('is-open', this.isOpen);
    this.panel.setAttribute('aria-hidden', String(!this.isOpen));
  }

  renderDossier(id, level, opts = {}) {
    this.currentLevel = level;
    const dossier = PlanetInformation.getById(id);
    if (!dossier) return;
    const sameObj = this.currentDossier && this.currentDossier.id === dossier.id;
    this.currentDossier = dossier;
    if (!sameObj) this.activeTab = 'overview';

    if (this.titleEl) this.titleEl.textContent = dossier.title;
    if (this.subtitleEl) this.subtitleEl.textContent = dossier.subtitle;
    if (this.badgeEl) this.badgeEl.textContent = dossier.badge;

    this._renderActions(dossier, level);
    this._renderTabs(dossier);
    this._renderTabContent(dossier);

    if (opts.open) this.setOpen(true);
    this._renderMiniCard(dossier, level, opts.showMini);
  }

  _renderActions(dossier, level) {
    if (!this.actionsEl) return;
    clearChildren(this.actionsEl);

    if (dossier.kind === 'system') {
      if (level !== LEVELS.SYSTEM || this.callbacks.getActiveSystemId?.() !== dossier.id) {
        this.actionsEl.appendChild(
          el('button', {
            type: 'button',
            className: 'btn btn-primary btn-sm',
            text: `Enter ${dossier.title}`,
            onclick: () => this.callbacks.onEnterSystem?.(dossier.id)
          })
        );
      }
    } else if (dossier.kind === 'planet' || dossier.kind === 'moon') {
      if (level !== LEVELS.PLANET && level !== LEVELS.OVERVIEW) {
        this.actionsEl.appendChild(
          el('button', {
            type: 'button',
            className: 'btn btn-primary btn-sm',
            text: `Explore ${dossier.title}`,
            onclick: () => this.callbacks.onEnterPlanet?.(dossier.body, dossier.system)
          })
        );
      }
      if (level !== LEVELS.OVERVIEW) {
        this.actionsEl.appendChild(
          el('button', {
            type: 'button',
            className: 'btn btn-ghost btn-sm',
            text: 'Planetary Overview',
            onclick: () => this.callbacks.onEnterOverview?.(dossier.body, dossier.system)
          })
        );
      } else {
        this.actionsEl.appendChild(
          el('button', {
            type: 'button',
            className: 'btn btn-ghost btn-sm',
            text: 'Return to System',
            onclick: () => this.callbacks.onEnterSystem?.(dossier.system.id, true)
          })
        );
      }
    }
  }

  _renderTabs(dossier) {
    if (!this.tabsEl) return;
    clearChildren(this.tabsEl);

    const tabs = dossier.kind === 'planet' || dossier.kind === 'moon'
      ? PLANET_TABS
      : [['overview', 'Overview'], ['sources', 'Sources']];

    if (!tabs.some(([k]) => k === this.activeTab)) {
      this.activeTab = 'overview';
    }

    for (const [key, label] of tabs) {
      const btn = el('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(this.activeTab === key),
        className: `dossier-tab${this.activeTab === key ? ' is-active' : ''}`,
        text: label,
        onclick: () => {
          this.activeTab = key;
          this._renderTabs(dossier);
          this._renderTabContent(dossier);
        }
      });
      this.tabsEl.appendChild(btn);
    }
  }

  _renderTabContent(dossier) {
    if (!this.bodyEl) return;
    clearChildren(this.bodyEl);

    if (this.activeTab === 'sources') {
      if (dossier.lastUpdated) {
        this.bodyEl.appendChild(
          el('p', { className: 'dossier-meta', text: `Catalog reviewed: ${dossier.lastUpdated}` })
        );
      }
      if (dossier.notice) {
        this.bodyEl.appendChild(el('p', { className: 'dossier-notice', text: dossier.notice }));
      }
      const list = el('div', { className: 'sources-list' });
      for (const s of dossier.tabs.sources || []) {
        list.appendChild(
          el(
            'div',
            { className: 'source-item' },
            s.url
              ? el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', text: s.name })
              : el('strong', { text: s.name }),
            el('p', { text: s.note })
          )
        );
      }
      this.bodyEl.appendChild(list);
      return;
    }

    if (this.activeTab === 'overview') {
      if (dossier.colorPreview) {
        this.bodyEl.appendChild(
          el(
            'div',
            { className: 'planet-swatch-row' },
            el('span', { className: 'planet-swatch', style: { background: `radial-gradient(circle at 32% 32%, #ffffffaa, ${dossier.colorPreview} 45%, #070b14 95%)` } }),
            el('p', { className: 'dossier-desc', text: dossier.description })
          )
        );
      } else {
        this.bodyEl.appendChild(el('p', { className: 'dossier-desc', text: dossier.description }));
      }
    }

    const rows = dossier.tabs[this.activeTab] || [];
    if (rows.length) {
      const dl = el('dl', { className: 'spec-list' });
      for (const [k, v] of rows) {
        dl.appendChild(
          el(
            'div',
            { className: 'spec-row' },
            el('dt', { text: k }),
            el('dd', { className: v === 'Data unavailable' ? 'is-muted' : '', text: v })
          )
        );
      }
      this.bodyEl.appendChild(dl);
    }

    // Verified surface features quick-jump list (in Overview / Surface tabs)
    if (
      (this.activeTab === 'overview' || this.activeTab === 'surface') &&
      dossier.tabs.features &&
      dossier.tabs.features.length
    ) {
      this.bodyEl.appendChild(el('h3', { className: 'dossier-subheading', text: 'Notable Surface Regions' }));
      const fList = el('div', { className: 'feature-list' });
      for (const feat of dossier.tabs.features) {
        fList.appendChild(
          el(
            'button',
            {
              type: 'button',
              className: 'feature-chip',
              onclick: () => {
                if (this.currentLevel !== LEVELS.OVERVIEW) {
                  this.callbacks.onEnterOverview?.(dossier.body, dossier.system);
                  window.setTimeout(() => this.callbacks.onFocusFeature?.(feat), 850);
                } else {
                  this.callbacks.onFocusFeature?.(feat);
                }
              }
            },
            el('span', { className: 'feature-chip-name', text: feat.name }),
            el('span', { className: 'feature-chip-coord', text: formatLatLon(feat.lat, feat.lon) })
          )
        );
      }
      this.bodyEl.appendChild(fList);
    } else if (this.activeTab === 'surface' && dossier.kind === 'planet') {
      this.bodyEl.appendChild(
        el('p', {
          className: 'dossier-notice',
          text: 'Verified landmark coordinates: Data unavailable for this world.'
        })
      );
    }

    // Moons list in Overview
    if (this.activeTab === 'overview' && dossier.body && dossier.body.moons && dossier.body.moons.length) {
      this.bodyEl.appendChild(el('h3', { className: 'dossier-subheading', text: `Represented Moons (${dossier.body.moons.length})` }));
      const mRow = el('div', { className: 'moon-chips' });
      for (const m of dossier.body.moons) {
        mRow.appendChild(
          el('button', {
            type: 'button',
            className: 'btn btn-xs btn-ghost',
            text: m.name,
            onclick: () => this.callbacks.onEnterPlanet?.(m, dossier.system)
          })
        );
      }
      this.bodyEl.appendChild(mRow);
    }

    if (this.activeTab === 'overview' && dossier.notice) {
      this.bodyEl.appendChild(el('p', { className: 'dossier-notice', text: dossier.notice }));
    }
  }

  _renderMiniCard(dossier, level, showMini) {
    if (!this.miniCard) return;
    clearChildren(this.miniCard);
    const shouldShow = showMini && !this.isOpen && (level === LEVELS.SYSTEM || level === LEVELS.GALAXY) &&
      (dossier.kind === 'planet' || dossier.kind === 'moon' || dossier.kind === 'system');
    this.miniCard.hidden = !shouldShow;
    if (!shouldShow) return;

    this.miniCard.appendChild(
      el(
        'div',
        { className: 'mini-card-head' },
        dossier.colorPreview
          ? el('span', { className: 'mini-dot', style: { background: dossier.colorPreview } })
          : null,
        el(
          'div',
          null,
          el('strong', { text: dossier.title }),
          el('span', { className: 'mini-sub', text: dossier.subtitle })
        )
      )
    );
    const actions = el('div', { className: 'mini-card-actions' });
    if (dossier.kind === 'system') {
      actions.appendChild(
        el('button', {
          type: 'button',
          className: 'btn btn-primary btn-xs',
          text: 'Enter System',
          onclick: () => this.callbacks.onEnterSystem?.(dossier.id)
        })
      );
    } else {
      actions.appendChild(
        el('button', {
          type: 'button',
          className: 'btn btn-primary btn-xs',
          text: 'Explore',
          onclick: () => this.callbacks.onEnterPlanet?.(dossier.body, dossier.system)
        })
      );
    }
    actions.appendChild(
      el('button', {
        type: 'button',
        className: 'btn btn-ghost btn-xs',
        text: 'Details',
        onclick: () => {
          this.miniCard.hidden = true;
          this.setOpen(true);
        }
      })
    );
    this.miniCard.appendChild(actions);
  }

  showFeaturePopover(feature) {
    if (!this.featureCard) return;
    clearChildren(this.featureCard);
    if (!feature) {
      this.featureCard.hidden = true;
      return;
    }
    this.featureCard.hidden = false;
    this.featureCard.appendChild(
      el(
        'div',
        { className: 'feature-pop-head' },
        el('strong', { text: feature.name }),
        el('button', {
          type: 'button',
          className: 'icon-btn icon-btn-xs',
          'aria-label': 'Close region details',
          text: '×',
          onclick: () => { this.featureCard.hidden = true; }
        })
      )
    );
    this.featureCard.appendChild(el('div', { className: 'feature-pop-meta', text: `${feature.terrain} · ${formatLatLon(feature.lat, feature.lon)}` }));
    this.featureCard.appendChild(el('p', { className: 'feature-pop-desc', text: feature.desc || 'Data unavailable' }));
  }
}
