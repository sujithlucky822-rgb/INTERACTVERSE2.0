/**
 * INTERACTVERSE — Main Application Entry Point (ES Module)
 * Connects the multi-scale 3D engine, verified astronomical catalog,
 * raycast picking, accessible fallback catalog, keyboard controls, and HUD.
 */

import * as THREE from '../vendor/three/three.module.min.js';
import {
  clearChildren,
  detectRecommendedQuality,
  el,
  isWebGLAvailable,
  safeStorageGet,
  safeStorageSet
} from './core/Utils.js';
import { SceneManager } from './core/SceneManager.js';
import { CameraManager } from './core/CameraManager.js';
import { NavigationManager } from './core/NavigationManager.js';
import { LEVELS } from './core/ScaleManager.js';
import { StarField } from './galaxy/StarField.js';
import { GalaxyGenerator } from './galaxy/GalaxyGenerator.js';
import { PlanetLOD } from './planets/PlanetLOD.js';
import { StarSystem } from './solar-system/StarSystem.js';
import { PlanetView } from './planets/Planet.js';
import { PlanetOverview } from './planets/PlanetOverview.js';
import { PlanetInformation } from './planets/PlanetInformation.js';
import { AudioEngine } from './audio/AudioEngine.js';
import { LoadingUI } from './ui/LoadingUI.js';
import { DistanceDisplay } from './ui/DistanceDisplay.js';
import { InformationPanel } from './ui/InformationPanel.js';
import { NavigationUI } from './ui/NavigationUI.js';
import { SettingsPanel } from './ui/SettingsPanel.js';
import { STAR_SYSTEMS, findBodyById, getCatalogCounts } from './data/AstronomyData.js';

function announce(msg) {
  const region = document.getElementById('sr-announcer');
  if (region) {
    region.textContent = '';
    window.setTimeout(() => { region.textContent = msg; }, 20);
  }
}

function buildAccessibleCatalog(onSelect) {
  const container = document.getElementById('catalog-content');
  if (!container) return;
  clearChildren(container);

  const counts = getCatalogCounts();
  container.appendChild(
    el('p', {
      className: 'catalog-summary',
      text: `Represented in this catalog: ${counts.systems} real star systems, ${counts.stars} stars, ${counts.planets} Solar System planets, ${counts.dwarfs} dwarf planets, ${counts.exoplanets} confirmed exoplanets, and ${counts.moons} major moons.`
    })
  );

  for (const sys of STAR_SYSTEMS) {
    const sec = el('section', { className: 'catalog-system' });
    sec.appendChild(el('h3', { text: `${sys.name} — ${sys.spectralClass}` }));
    sec.appendChild(el('p', { className: 'catalog-desc', text: sys.description }));

    const table = el('table', { className: 'catalog-table' });
    table.appendChild(
      el(
        'thead',
        null,
        el(
          'tr',
          null,
          el('th', { scope: 'col', text: 'Object' }),
          el('th', { scope: 'col', text: 'Type' }),
          el('th', { scope: 'col', text: 'Semi-Major Axis' }),
          el('th', { scope: 'col', text: 'Period (days)' }),
          el('th', { scope: 'col', text: 'Radius (km)' }),
          el('th', { scope: 'col', text: 'Action' })
        )
      )
    );
    const tbody = el('tbody');
    for (const b of sys.bodies) {
      tbody.appendChild(
        el(
          'tr',
          null,
          el('td', { text: b.name }),
          el('td', { text: b.type }),
          el('td', { text: b.semiMajorAxisAU ? `${b.semiMajorAxisAU} AU` : 'Data unavailable' }),
          el('td', { text: b.orbitalPeriodDays ? b.orbitalPeriodDays.toLocaleString('en-US') : 'Data unavailable' }),
          el('td', { text: b.meanRadiusKm ? b.meanRadiusKm.toLocaleString('en-US') : 'Data unavailable' }),
          el(
            'td',
            null,
            onSelect
              ? el('button', {
                  type: 'button',
                  className: 'btn btn-xs btn-primary',
                  text: 'Explore',
                  onclick: () => onSelect(b, sys)
                })
              : el('span', { text: '3D unavailable' })
          )
        )
      );
    }
    table.appendChild(tbody);
    sec.appendChild(table);
    container.appendChild(sec);
  }
}

function initModalsAndChrome(onJumpToBody) {
  const modalMap = [
    ['nav-catalog-btn', 'catalog-modal', 'catalog-close-btn'],
    ['nav-about-btn', 'about-modal', 'about-close-btn'],
    ['nav-contact-btn', 'contact-modal', 'contact-close-btn']
  ];

  const closeAll = () => {
    for (const [, modalId] of modalMap) {
      const m = document.getElementById(modalId);
      if (m) {
        m.classList.remove('is-open');
        m.hidden = true;
      }
    }
    const sm = document.getElementById('settings-modal');
    if (sm) {
      sm.classList.remove('is-open');
      sm.hidden = true;
    }
  };

  for (const [btnId, modalId, closeId] of modalMap) {
    const btn = document.getElementById(btnId);
    const modal = document.getElementById(modalId);
    const close = document.getElementById(closeId);
    if (btn && modal) {
      btn.addEventListener('click', () => {
        closeAll();
        modal.hidden = false;
        modal.classList.add('is-open');
        close?.focus();
      });
    }
    if (close && modal) {
      close.addEventListener('click', () => {
        modal.classList.remove('is-open');
        modal.hidden = true;
      });
    }
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.remove('is-open');
          modal.hidden = true;
        }
      });
    }
  }

  // Contact form validation (static site — honest client-side notice, zero fake sending!)
  const form = document.getElementById('contact-form');
  const formStatus = document.getElementById('contact-status');
  if (form && formStatus) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = (form.elements.name.value || '').trim();
      const email = (form.elements.email.value || '').trim();
      const msg = (form.elements.message.value || '').trim();
      if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || msg.length < 10) {
        formStatus.textContent = 'Please enter your name, a valid email address, and a message of at least 10 characters.';
        formStatus.className = 'form-status is-error';
        return;
      }
      formStatus.textContent = 'Validation passed. Note: connect this static form to your own HTTPS backend or email service before publishing live.';
      formStatus.className = 'form-status is-ok';
    });
  }

  // Minimal local privacy preference bar
  const cookieBar = document.getElementById('privacy-banner');
  const cookieAck = document.getElementById('privacy-accept-btn');
  if (cookieBar && !safeStorageGet('iv_privacy_ack', false)) {
    cookieBar.hidden = false;
  }
  if (cookieAck && cookieBar) {
    cookieAck.addEventListener('click', () => {
      safeStorageSet('iv_privacy_ack', true);
      cookieBar.hidden = true;
    });
  }

  // Populate live real count inside About modal
  const counts = getCatalogCounts();
  const countEl = document.getElementById('about-catalog-counts');
  if (countEl) {
    countEl.textContent = `${counts.systems} star systems · ${counts.stars} stars · ${counts.planets} Solar System planets · ${counts.dwarfs} dwarf planets · ${counts.exoplanets} exoplanets · ${counts.moons} major moons`;
  }

  buildAccessibleCatalog((b, sys) => {
    closeAll();
    if (onJumpToBody) onJumpToBody(b, sys);
  });

  return closeAll;
}

function bootstrap() {
  const loadingUI = new LoadingUI();
  loadingUI.setProgress(0.1, 'Checking WebGL capabilities…');

  // Graceful non-WebGL fallback!
  if (!isWebGLAvailable()) {
    loadingUI.hideInitial();
    const fallback = document.getElementById('webgl-fallback');
    if (fallback) fallback.hidden = false;
    initModalsAndChrome(null);
    document.getElementById('fallback-catalog-btn')?.addEventListener('click', () => {
      document.getElementById('nav-catalog-btn')?.click();
    });
    return;
  }

  const canvasHost = document.getElementById('canvas-host');
  const warpOverlay = document.getElementById('warp-overlay');
  const entryOverlay = document.getElementById('entry-overlay');
  const contextBanner = document.getElementById('context-lost-banner');

  const recommendedQ = detectRecommendedQuality();
  const savedQ = safeStorageGet('iv_quality', null);
  const initialQ = savedQ || recommendedQ;

  loadingUI.setProgress(0.28, 'Initializing WebGL renderer…');
  const sceneManager = new SceneManager(canvasHost, initialQ);
  const cameraManager = new CameraManager(sceneManager.camera, sceneManager.renderer.domElement);
  const audioEngine = new AudioEngine();
  const distanceDisplay = new DistanceDisplay();

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  cameraManager.setReducedMotion(prefersReduced);

  loadingUI.setProgress(0.48, 'Synthesizing Milky Way galaxy & nebulae…');
  const starField = new StarField(sceneManager.quality);
  sceneManager.scene.add(starField.group);

  const galaxy = new GalaxyGenerator(sceneManager.quality);
  const planetLOD = new PlanetLOD(18);
  const starSystem = new StarSystem(planetLOD);
  const planetView = new PlanetView(planetLOD);
  const planetOverview = new PlanetOverview(planetView);

  let nav = null;
  let infoPanel = null;
  let navUI = null;

  const syncPanels = (snapshot) => {
    navUI.updateLevelControls(snapshot);
    navUI.clearLabels();

    if (snapshot.level === LEVELS.GALAXY) {
      infoPanel.renderDossier('milky-way', snapshot.level, { showMini: false });
      announce('Entered Milky Way Galaxy View.');
    } else if (snapshot.level === LEVELS.SYSTEM) {
      if (snapshot.focusedStar) {
        infoPanel.renderDossier(snapshot.focusedStar.id, snapshot.level, { open: true });
      } else if (snapshot.body) {
        infoPanel.renderDossier(snapshot.body.id, snapshot.level, { showMini: true });
      } else {
        infoPanel.renderDossier(snapshot.system.id, snapshot.level, { showMini: false });
      }
      announce(`Viewing ${snapshot.body ? snapshot.body.name : snapshot.system.name}.`);
    } else if (snapshot.level === LEVELS.PLANET && snapshot.body) {
      infoPanel.renderDossier(snapshot.body.id, snapshot.level, { open: window.innerWidth >= 1024 });
      infoPanel.showFeaturePopover(null);
      announce(`Exploring ${snapshot.body.name}.`);
    } else if (snapshot.level === LEVELS.OVERVIEW && snapshot.body) {
      infoPanel.renderDossier(snapshot.body.id, snapshot.level, { open: window.innerWidth >= 1120 });
      if (snapshot.selectedFeature) {
        infoPanel.showFeaturePopover(snapshot.selectedFeature);
      } else {
        infoPanel.showFeaturePopover(null);
      }
      announce(`Planetary Overview mode for ${snapshot.body.name}.`);
    }
  };

  infoPanel = new InformationPanel({
    getActiveSystemId: () => (nav ? nav.activeSystem.id : 'solar'),
    onEnterSystem: (sysId, fromPlanet) => nav.enterSystem(sysId, fromPlanet),
    onEnterPlanet: (body, sys) => nav.enterPlanet(body, sys),
    onEnterOverview: (body, sys) => nav.enterOverview(body, sys),
    onFocusFeature: (feat) => nav.focusOverviewFeature(feat)
  });

  navUI = new NavigationUI({
    onGoGalaxy: () => nav.goToGalaxy(),
    onEnterSystem: (sysId) => nav.enterSystem(sysId),
    onEnterPlanet: (body, sys) => nav.enterPlanet(body, sys),
    onEnterOverview: () => nav.enterOverview(nav.selectedBody, nav.activeSystem),
    onTreeSelectBody: (body, sys) => {
      if (nav.level === LEVELS.SYSTEM && nav.activeSystem.id === sys.id) {
        nav.selectBodyInSystem(body.id);
      } else {
        nav.enterPlanet(body, sys);
      }
    },
    onSearchSelect: (match) => {
      if (match.kind === 'galaxy') nav.goToGalaxy();
      else if (match.kind === 'system') nav.enterSystem(match.id);
      else if (match.kind === 'star') {
        nav.enterSystem(match.systemId);
        window.setTimeout(() => nav.selectBodyInSystem(match.id), 1200);
      } else if (match.kind === 'feature') {
        const found = findBodyById(match.id);
        if (found) {
          nav.enterOverview(found.body, found.system);
          const feat = found.body.features.find((f) => f.name === match.featureName);
          if (feat) window.setTimeout(() => nav.focusOverviewFeature(feat), 700);
        }
      } else {
        const found = findBodyById(match.id);
        if (found) nav.enterPlanet(found.body, found.system);
      }
    },
    onHistorySelect: (h) => {
      if (h.level === LEVELS.GALAXY) nav.goToGalaxy();
      else if (h.level === LEVELS.SYSTEM) nav.enterSystem(h.id);
      else {
        const found = findBodyById(h.id);
        if (found && found.kind !== 'star') {
          if (h.level === LEVELS.OVERVIEW) nav.enterOverview(found.body, found.system);
          else nav.enterPlanet(found.body, found.system);
        }
      }
    },
    onZoomStep: (dir) => cameraManager.stepZoom(dir),
    onReset: () => nav.resetCamera(),
    onStepBack: () => nav.stepBack(),
    onTogglePlay: () => {
      starSystem.orbits.paused = !starSystem.orbits.paused;
      return starSystem.orbits.paused;
    },
    onSpeedChange: (val) => {
      starSystem.orbits.speedMultiplier = val;
    },
    onOrbitModeChange: (mode) => {
      starSystem.setOrbitVisibilityMode(mode);
    },
    onHabitableZoneToggle: (flag) => {
      starSystem.setHabitableZoneVisible(flag);
    },
    onTogglePlanetSpin: () => {
      planetView.autoRotate = !planetView.autoRotate;
      return planetView.autoRotate;
    },
    onOverviewToggle: (what, val) => {
      if (what === 'graticule') planetOverview.setGraticuleVisible(val);
      else if (what === 'axis') planetOverview.setAxisVisible(val);
      else if (what === 'pins') planetOverview.setPinsVisible(val);
      else if (what === 'clouds') planetView.setCloudsVisible(val);
      else if (what === 'atmo') planetView.setAtmosphereVisible(val);
    },
    onSunAngleChange: (deg) => planetView.setSunAzimuth(deg),
    onLayerModeChange: (layer) => planetView.setLayerMode(layer),
    onLabelClick: (anchor) => {
      if (anchor.kind === 'system') {
        nav.focusSystemBeacon(anchor.id);
        infoPanel.renderDossier(anchor.id, LEVELS.GALAXY, { showMini: true });
      } else if (anchor.kind === 'star' || anchor.kind === 'planet') {
        nav.selectBodyInSystem(anchor.id);
      } else if (anchor.kind === 'feature' && anchor.feature) {
        nav.focusOverviewFeature(anchor.feature);
      }
    },
    onLabelDblClick: (anchor) => {
      if (anchor.kind === 'system') nav.enterSystem(anchor.id);
      else if (anchor.kind === 'planet') {
        const found = findBodyById(anchor.id);
        if (found) nav.enterPlanet(found.body, found.system);
      }
    }
  });

  nav = new NavigationManager({
    sceneManager,
    cameraManager,
    galaxy,
    starSystem,
    planetView,
    planetOverview,
    audioEngine,
    onStateChange: syncPanels,
    onTextureProgress: (p) => loadingUI.setStreamingProgress(p),
    onWarpEffect: (intensity) => {
      if (!warpOverlay || cameraManager.reducedMotion) return;
      warpOverlay.style.opacity = String(intensity);
    }
  });

  // Top nav & quick actions
  const closeModals = initModalsAndChrome((body, sys) => nav.enterPlanet(body, sys));

  document.getElementById('nav-home-btn')?.addEventListener('click', () => {
    closeModals();
    nav.goToGalaxy();
    if (entryOverlay) {
      entryOverlay.hidden = false;
      entryOverlay.classList.remove('is-dismissed');
    }
  });
  document.getElementById('nav-explore-btn')?.addEventListener('click', () => {
    closeModals();
    dismissEntry();
    nav.goToGalaxy();
  });
  document.getElementById('nav-systems-btn')?.addEventListener('click', () => {
    closeModals();
    dismissEntry();
    nav.enterSystem('solar');
  });
  document.getElementById('nav-planets-btn')?.addEventListener('click', () => {
    closeModals();
    dismissEntry();
    const earth = findBodyById('earth');
    if (earth) nav.enterPlanet(earth.body, earth.system);
  });
  document.getElementById('info-toggle-btn')?.addEventListener('click', () => infoPanel.toggleOpen());

  const immersiveBtn = document.getElementById('immersive-toggle-btn');
  const toggleImmersive = () => {
    const on = document.body.classList.toggle('is-immersive');
    if (immersiveBtn) {
      immersiveBtn.setAttribute('aria-pressed', String(on));
      immersiveBtn.textContent = on ? 'Show UI' : 'Immersive';
    }
    announce(on ? 'Immersive mode enabled. Press H to restore interface.' : 'Interface restored.');
  };
  immersiveBtn?.addEventListener('click', toggleImmersive);

  const dismissEntry = () => {
    if (!entryOverlay || entryOverlay.hidden) return;
    entryOverlay.classList.add('is-dismissed');
    window.setTimeout(() => { entryOverlay.hidden = true; }, 450);
  };
  document.getElementById('entry-launch-btn')?.addEventListener('click', () => {
    dismissEntry();
    audioEngine.playClick();
  });
  document.getElementById('entry-solar-btn')?.addEventListener('click', () => {
    dismissEntry();
    nav.enterSystem('solar');
  });
  document.getElementById('entry-earth-btn')?.addEventListener('click', () => {
    dismissEntry();
    const earth = findBodyById('earth');
    if (earth) nav.enterOverview(earth.body, earth.system);
  });

  // Settings Panel
  new SettingsPanel({
    recommendedQuality: recommendedQ,
    currentQuality: initialQ,
    audioEngine,
    callbacks: {
      onQualityChange: (qId) => {
        safeStorageSet('iv_quality', qId);
        sceneManager.setQuality(qId);
        galaxy.rebuild(sceneManager.quality);
        starField.rebuild(sceneManager.quality);
        if (nav.level === LEVELS.SYSTEM) {
          starSystem.loadSystem(nav.activeSystem, sceneManager.quality);
        } else if ((nav.level === LEVELS.PLANET || nav.level === LEVELS.OVERVIEW) && nav.selectedBody) {
          planetView.loadBody(nav.selectedBody, sceneManager.quality, nav.level, (p) => loadingUI.setStreamingProgress(p));
        }
        announce(`Graphics quality changed to ${qId}.`);
      },
      onBloomChange: (on) => sceneManager.setBloomEnabled(on),
      onReducedMotionChange: (on) => {
        cameraManager.setReducedMotion(on);
        document.body.classList.toggle('is-reduced-motion', on);
      },
      onPerfToggle: (on) => distanceDisplay.setPerfVisible(on)
    }
  });

  sceneManager.onStats((stats) => distanceDisplay.updateStats(stats));
  sceneManager.onContextEvents({
    lost: () => { if (contextBanner) contextBanner.hidden = false; },
    restored: () => { if (contextBanner) contextBanner.hidden = true; }
  });

  // Raycaster pointer picking + Level 4 lat/lon readout
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const canvas = sceneManager.renderer.domElement;
  let downPos = { x: 0, y: 0 };

  const setPointerNDC = (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  };

  canvas.addEventListener('pointerdown', (e) => {
    downPos = { x: e.clientX, y: e.clientY };
  });

  canvas.addEventListener('pointermove', (e) => {
    if (nav.isTransitioning) return;
    setPointerNDC(e);
    raycaster.setFromCamera(pointer, sceneManager.camera);

    if (nav.level === LEVELS.GALAXY) {
      const hits = raycaster.intersectObjects(galaxy.hitTargets, false);
      const id = hits.length ? hits[0].object.userData.systemId : null;
      galaxy.setHoveredSystem(id);
      canvas.style.cursor = id ? 'pointer' : 'grab';
    } else if (nav.level === LEVELS.SYSTEM) {
      const hits = raycaster.intersectObjects(starSystem.hitTargets, false);
      const id = hits.length ? hits[0].object.userData.id : null;
      starSystem.setHoveredBody(id);
      canvas.style.cursor = id ? 'pointer' : 'grab';
    } else if (nav.level === LEVELS.OVERVIEW) {
      const pinHits = raycaster.intersectObjects(planetOverview.pinHitTargets, false);
      if (pinHits.length) {
        planetOverview.setHoveredFeature(pinHits[0].object.userData.feature);
        canvas.style.cursor = 'pointer';
      } else {
        planetOverview.setHoveredFeature(null);
        canvas.style.cursor = 'grab';
      }
      if (planetView.surfaceMesh) {
        const surfHits = raycaster.intersectObject(planetView.surfaceMesh, false);
        if (surfHits.length) {
          const coords = planetOverview.worldPointToLatLon(surfHits[0].point);
          navUI.setOverviewCursorCoords(coords);
        } else {
          navUI.setOverviewCursorCoords(null);
        }
      }
    } else {
      canvas.style.cursor = 'grab';
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    if (moved > 6 || nav.isTransitioning) return;
    setPointerNDC(e);
    raycaster.setFromCamera(pointer, sceneManager.camera);

    if (nav.level === LEVELS.GALAXY) {
      const hits = raycaster.intersectObjects(galaxy.hitTargets, false);
      if (hits.length) {
        const sysId = hits[0].object.userData.systemId;
        nav.focusSystemBeacon(sysId);
        infoPanel.renderDossier(sysId, LEVELS.GALAXY, { showMini: true });
      }
    } else if (nav.level === LEVELS.SYSTEM) {
      const hits = raycaster.intersectObjects(starSystem.hitTargets, false);
      if (hits.length) {
        nav.selectBodyInSystem(hits[0].object.userData.id);
      }
    } else if (nav.level === LEVELS.OVERVIEW) {
      const hits = raycaster.intersectObjects(planetOverview.pinHitTargets, false);
      if (hits.length) {
        nav.focusOverviewFeature(hits[0].object.userData.feature);
      }
    }
  });

  canvas.addEventListener('dblclick', (e) => {
    if (nav.isTransitioning) return;
    setPointerNDC(e);
    raycaster.setFromCamera(pointer, sceneManager.camera);

    if (nav.level === LEVELS.GALAXY) {
      const hits = raycaster.intersectObjects(galaxy.hitTargets, false);
      if (hits.length) {
        dismissEntry();
        nav.enterSystem(hits[0].object.userData.systemId);
      }
    } else if (nav.level === LEVELS.SYSTEM) {
      const hits = raycaster.intersectObjects(starSystem.hitTargets, false);
      if (hits.length && hits[0].object.userData.kind !== 'star') {
        nav.enterPlanet(hits[0].object.userData.body, nav.activeSystem);
      }
    } else if (nav.level === LEVELS.PLANET && nav.selectedBody) {
      nav.enterOverview(nav.selectedBody, nav.activeSystem);
    }
  });

  // Keyboard shortcuts (accessible navigation without mouse!)
  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      if (e.key === 'Escape') document.activeElement.blur();
      return;
    }

    if (e.key === 'h' || e.key === 'H') {
      toggleImmersive();
    } else if (e.key === 'r' || e.key === 'R') {
      nav.resetCamera();
    } else if (e.key === 'Escape') {
      closeModals();
      if (nav.level !== LEVELS.GALAXY) nav.stepBack();
    } else if (e.key === ' ') {
      e.preventDefault();
      const btn = document.getElementById('btn-play-pause');
      if (nav.level === LEVELS.SYSTEM) btn?.click();
      else if (nav.level === LEVELS.PLANET || nav.level === LEVELS.OVERVIEW) {
        document.getElementById('btn-planet-spin')?.click();
      }
    } else if (e.key === 'l' || e.key === 'L') {
      document.getElementById('btn-toggle-labels')?.click();
    } else if (e.key === '/') {
      e.preventDefault();
      navUI.setSidebarOpen(true);
      document.getElementById('explorer-search')?.focus();
    } else if (e.key === '1') {
      dismissEntry(); nav.goToGalaxy();
    } else if (e.key === '2') {
      dismissEntry(); nav.enterSystem(nav.selectedSystemId || 'solar');
    } else if (e.key === '3') {
      dismissEntry();
      const target = nav.selectedBody || findBodyById('earth')?.body;
      if (target) nav.enterPlanet(target, nav.activeSystem);
    } else if (e.key === '4') {
      dismissEntry();
      const target = nav.selectedBody || findBodyById('earth')?.body;
      if (target) nav.enterOverview(target, nav.activeSystem);
    } else if (e.key === '+' || e.key === '=') {
      cameraManager.stepZoom(1);
    } else if (e.key === '-') {
      cameraManager.stepZoom(-1);
    }
  });

  // Main render loop updates
  sceneManager.addUpdater((dt, elapsed) => {
    cameraManager.update(dt);
    starField.update(elapsed);

    const w = canvasHost.clientWidth || window.innerWidth;
    const h = canvasHost.clientHeight || window.innerHeight;

    if (nav.level === LEVELS.GALAXY) {
      galaxy.update(dt, elapsed, sceneManager.camera, starSystem.orbits.paused);
      navUI.renderLabels(galaxy.getLabelAnchors(sceneManager.camera, w, h), w, h);
    } else if (nav.level === LEVELS.SYSTEM) {
      starSystem.update(dt, elapsed, sceneManager.camera);
      navUI.renderLabels(starSystem.getLabelAnchors(sceneManager.camera, w, h), w, h);
    } else if (nav.level === LEVELS.PLANET) {
      planetView.update(dt, false);
    } else if (nav.level === LEVELS.OVERVIEW) {
      planetView.update(dt, true);
      planetOverview.update(elapsed);
      navUI.renderLabels(planetOverview.getLabelAnchors(sceneManager.camera, w, h), w, h);
    }

    const readout = nav.scaleManager.computeReadout(
      sceneManager.camera.position,
      cameraManager.controls.target,
      starSystem.maxOrbitAU,
      starSystem.maxOrbitScene
    );
    distanceDisplay.update(readout, cameraManager.mode);
  });

  // Initial state & deep link support
  syncPanels(nav.getSnapshot());
  const usedDeepLink = nav.applyInitialHashIfPresent();
  if (usedDeepLink) dismissEntry();

  // Start rendering!
  loadingUI.setProgress(1.0, 'Ready');
  sceneManager.start();
  window.requestAnimationFrame(() => loadingUI.hideInitial());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
