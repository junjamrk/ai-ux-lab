import {
  WEATHER_HOURS,
  WEATHER_PALETTES,
  TIDE_HOURS,
  SERVER_HOURS,
  FOCUS_HOURS,
  renderWeatherScene,
  renderTideScene,
  renderServerScene,
  renderFocusScene,
  buildPixelGlyphSvg,
  buildThumbIconSvg,
  formatHourLabel,
  getVarBarColor,
  getVarMatColor,
  clamp,
} from './pixel-engine.js';

// ==================== Persistent Sliding Segmented Control Helper ====================
function syncSegThumb(containerEl, thumbEl, activeBtn) {
  if (!containerEl || !thumbEl || !activeBtn) return;
  const cRect = containerEl.getBoundingClientRect();
  const bRect = activeBtn.getBoundingClientRect();
  if (!bRect.width) return;
  const offset = bRect.left - cRect.left - 3;
  thumbEl.style.width = `${bRect.width}px`;
  thumbEl.style.transform = `translateX(${Math.max(0, offset)}px)`;
}

// ==================== Persistent Vertical Slot-Rolling Pixel Metric ====================
// Never wipes DOM on number change; translates mounted 0-9 reels with Apple spring curve!
class PixelSlotMetric {
  constructor(hostEl) {
    this.hostEl = hostEl;
    this.slots = [];
    this.unitEl = null;
    this.dotSlot = null;
    this.lastUnit = null;
    this.mount();
  }

  mount() {
    this.hostEl.innerHTML = '';
    // Up to 2 integer digits + optional decimal dot + optional decimal digit + static unit
    this.tens = this.createDigitSlot();
    this.ones = this.createDigitSlot();
    this.dotEl = document.createElement('div');
    this.dotEl.className = 'px-slot collapsed';
    this.dotEl.style.width = '16px';
    this.dotEl.innerHTML = `<div class="px-glyph-cell">${buildPixelGlyphSvg('.', 4)}</div>`;
    this.tenths = this.createDigitSlot();
    this.tenths.el.classList.add('collapsed');

    this.unitEl = document.createElement('div');
    this.unitEl.className = 'px-unit-static';

    this.hostEl.append(this.tens.el, this.ones.el, this.dotEl, this.tenths.el, this.unitEl);
  }

  createDigitSlot() {
    const el = document.createElement('div');
    el.className = 'px-slot';
    el.style.width = '36px';
    const reel = document.createElement('div');
    reel.className = 'px-reel';
    for (let d = 0; d <= 9; d++) {
      const cell = document.createElement('div');
      cell.className = 'px-glyph-cell';
      cell.innerHTML = buildPixelGlyphSvg(String(d), 5);
      reel.appendChild(cell);
    }
    el.appendChild(reel);
    return { el, reel };
  }

  setValue(num, { decimal = false, unit = '°' } = {}) {
    if (decimal) {
      const fixed = num.toFixed(1);
      const [intPart, decPart] = fixed.split('.');
      const iVal = Number(intPart);
      if (iVal >= 10) {
        this.tens.el.classList.remove('collapsed');
        this.tens.reel.style.transform = `translateY(${-Math.floor(iVal / 10) * 54}px)`;
      } else {
        this.tens.el.classList.add('collapsed');
      }
      this.ones.reel.style.transform = `translateY(${-(iVal % 10) * 54}px)`;
      this.dotEl.classList.remove('collapsed');
      this.tenths.el.classList.remove('collapsed');
      this.tenths.reel.style.transform = `translateY(${-Number(decPart) * 54}px)`;
    } else {
      const v = Math.max(0, Math.round(num));
      this.dotEl.classList.add('collapsed');
      this.tenths.el.classList.add('collapsed');
      if (v >= 10) {
        this.tens.el.classList.remove('collapsed');
        this.tens.reel.style.transform = `translateY(${-Math.floor(v / 10) * 54}px)`;
      } else {
        this.tens.el.classList.add('collapsed');
      }
      this.ones.reel.style.transform = `translateY(${-(v % 10) * 54}px)`;
    }

    if (unit !== this.lastUnit) {
      this.lastUnit = unit;
      if (!unit) {
        this.unitEl.innerHTML = '';
        this.unitEl.style.display = 'none';
      } else {
        this.unitEl.style.display = 'flex';
        this.unitEl.classList.toggle('unit-baseline', unit === 'm');
        this.unitEl.classList.toggle('unit-center', unit === '%');
        const scale = unit === '°' ? 4.4 : 4.2;
        this.unitEl.innerHTML = buildPixelGlyphSvg(unit, scale);
      }
    }
  }
}

// ==================== Persistent 24-Hour Histogram Scrubber ====================
class HistogramScrubber {
  constructor({ dockEl, barsEl, headEl, labelEl, thumbEl, onChange, onDragState }) {
    this.dockEl = dockEl;
    this.barsEl = barsEl;
    this.headEl = headEl;
    this.labelEl = labelEl;
    this.thumbEl = thumbEl;
    this.onChange = onChange;
    this.onDragState = onDragState;
    this.bars = [];
    this.lastIcon = null;
    this.dragging = false;
    this.mountBars();
    this.bindEvents();
  }

  mountBars() {
    this.barsEl.innerHTML = '';
    for (let h = 0; h < 24; h++) {
      const b = document.createElement('div');
      b.className = 'hist-bar';
      b.dataset.hour = String(h);
      this.barsEl.appendChild(b);
      this.bars.push(b);
    }
  }

  updateBars(values, minV, maxV, activeHour, colorFn, rainHours = new Set()) {
    const span = Math.max(1, maxV - minV);
    const activeIdx = Math.round(activeHour) % 24;
    for (let h = 0; h < 24; h++) {
      const b = this.bars[h];
      const norm = clamp((values[h] - minV) / span, 0, 1);
      const pxH = Math.round(8 + norm * 32);
      b.style.height = `${pxH}px`;
      b.style.setProperty('--bar-color', colorFn(h));
      b.classList.toggle('active', h === activeIdx);
      b.classList.toggle('past', h <= activeIdx);
      b.classList.toggle('rain-dither', rainHours.has(h));
    }
  }

  positionHead(hourFloat, iconName) {
    const rect = this.barsEl.getBoundingClientRect();
    const w = rect.width || 356;
    const clamped = clamp(hourFloat, 0, 23);
    const step = w / 24;
    const x = step * clamped + step * 0.5;
    // Clamp floating text label safely inside widget padding
    const safeX = clamp(x, 18, w - 18);
    this.headEl.style.transform = `translateX(${safeX}px)`;
    this.labelEl.textContent = formatHourLabel(clamped);
    this.dockEl.setAttribute('aria-valuenow', String(Math.round(clamped)));

    if (iconName !== this.lastIcon) {
      this.lastIcon = iconName;
      this.thumbEl.innerHTML = buildThumbIconSvg(iconName);
    }
  }

  hourFromClientX(clientX) {
    const rect = this.barsEl.getBoundingClientRect();
    const rel = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 0.999);
    return clamp(rel * 24 - 0.5, 0, 23);
  }

  bindEvents() {
    this.dockEl.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.dockEl.classList.add('dragging');
      this.dockEl.setPointerCapture(e.pointerId);
      this.onDragState?.(true);
      this.onChange(this.hourFromClientX(e.clientX), true);
    });

    this.dockEl.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      this.onChange(this.hourFromClientX(e.clientX), true);
    });

    const endDrag = (e) => {
      if (!this.dragging) return;
      this.dragging = false;
      this.dockEl.classList.remove('dragging');
      try { this.dockEl.releasePointerCapture(e.pointerId); } catch {}
      this.onDragState?.(false);
      // Snap softly to nearest whole hour when user lifts finger
      this.onChange(Math.round(this.hourFromClientX(e.clientX)), false);
    };

    this.dockEl.addEventListener('pointerup', endDrag);
    this.dockEl.addEventListener('pointercancel', endDrag);
  }
}

// ==================== Main Application Controller ====================
const state = {
  activeTab: 'lab',
  // Reproduction state
  reproMode: 'original',
  reproTargetHour: 7,
  reproCurrentHour: 7,
  reproCyclePlaying: false,
  reproLightningTimer: 0,
  reproLastStormTrigger: -10,
  // Variation state
  activeVar: 'tide',
  varTargetHour: 8,
  varCurrentHour: 8,
  varCyclePlaying: false,
};

// Elements
const navSeg = document.querySelector('.nav-segmented');
const navThumb = document.getElementById('nav-seg-thumb');
const navPills = Array.from(document.querySelectorAll('.nav-pill'));
const panelLab = document.getElementById('panel-lab');
const panelVar = document.getElementById('panel-variations');

const reproMat = document.getElementById('repro-mat');
const reproWidget = document.getElementById('repro-widget');
const reproCanvas = document.getElementById('repro-canvas');
const reproCtx = reproCanvas.getContext('2d');
const reproCond = document.getElementById('repro-cond');
const reproProStrip = document.getElementById('repro-pro-strip');
const reproProText = document.getElementById('repro-pro-text');
const reproModeSeg = document.getElementById('repro-mode-seg');
const reproModeThumb = document.getElementById('repro-mode-thumb');
const btnCycle = document.getElementById('btn-cycle');
const btnReset = document.getElementById('btn-reset');

const varSeg = document.getElementById('var-seg');
const varSegThumb = document.getElementById('var-seg-thumb');
const varPills = Array.from(document.querySelectorAll('.var-pill'));
const varMat = document.getElementById('var-mat');
const varWidget = document.getElementById('var-widget');
const varCanvas = document.getElementById('var-canvas');
const varCtx = varCanvas.getContext('2d');
const varPlace = document.getElementById('var-place');
const varCond = document.getElementById('var-cond');
const varSubText = document.getElementById('var-sub-text');
const btnVarCycle = document.getElementById('btn-var-cycle');
const btnVarPeak = document.getElementById('btn-var-peak');

const reproMetric = new PixelSlotMetric(document.getElementById('repro-metric'));
const varMetric = new PixelSlotMetric(document.getElementById('var-metric'));

const RAIN_SET = new Set([15, 16]);
const WEATHER_TEMPS = WEATHER_HOURS.map((x) => x.temp);

const reproScrubber = new HistogramScrubber({
  dockEl: document.getElementById('repro-scrubber'),
  barsEl: document.getElementById('repro-bars'),
  headEl: document.getElementById('repro-head'),
  labelEl: document.getElementById('repro-time-label'),
  thumbEl: document.getElementById('repro-thumb'),
  onDragState: (dragging) => {
    if (dragging) setReproCycle(false);
  },
  onChange: (hr) => {
    setReproHour(hr);
  },
});

const varScrubber = new HistogramScrubber({
  dockEl: document.getElementById('var-scrubber'),
  barsEl: document.getElementById('var-bars'),
  headEl: document.getElementById('var-head'),
  labelEl: document.getElementById('var-time-label'),
  thumbEl: document.getElementById('var-thumb'),
  onDragState: (dragging) => {
    if (dragging) setVarCycle(false);
  },
  onChange: (hr) => {
    setVarHour(hr);
  },
});

// ==================== State Updaters ====================
let lastReproRounded = -1;
function setReproHour(hr) {
  state.reproTargetHour = clamp(hr, 0, 23);
  const idx = Math.round(state.reproTargetHour) % 24;
  if (idx !== lastReproRounded) {
    lastReproRounded = idx;
    const item = WEATHER_HOURS[idx];
    const pal = WEATHER_PALETTES[item.pal];
    reproCond.textContent = item.cond;
    reproProText.textContent = `Hum ${item.hum}% · Wind ${item.wind} km/h · UV ${item.uv}`;
    reproMetric.setValue(item.temp, { decimal: false, unit: '°' });
    reproMat.style.setProperty('--mat-bg', pal.mat);

    // Trigger signature lightning flash immediately when arriving at Heavy Rain (3 pm)!
    if (idx === 15) {
      state.reproLightningTimer = 0.28;
    }
  }
  const activeItem = WEATHER_HOURS[Math.round(state.reproTargetHour) % 24];
  const barCol = WEATHER_PALETTES[activeItem.pal].bar;
  reproScrubber.updateBars(WEATHER_TEMPS, 4, 18, state.reproTargetHour, () => barCol, RAIN_SET);
  reproScrubber.positionHead(state.reproTargetHour, activeItem.icon);
}

function setReproMode(mode) {
  state.reproMode = mode;
  reproModeSeg.querySelectorAll('.mini-seg-btn').forEach((btn) => {
    const active = btn.dataset.mode === mode;
    btn.classList.toggle('active', active);
    if (active) syncSegThumb(reproModeSeg, reproModeThumb, btn);
  });
  reproProStrip.classList.toggle('visible', mode === 'pro');
  if (mode === 'pro') {
    reproWidget.classList.remove('lightning-invert');
  }
}

function setReproCycle(playing) {
  state.reproCyclePlaying = playing;
  btnCycle.classList.toggle('playing', playing);
  btnCycle.textContent = playing ? 'Pause Cycle' : 'Play Cycle';
}

const VAR_META = {
  tide:   { place: 'Big Sur',     hours: TIDE_HOURS,   min: 0.3, max: 2.2, decimal: true,  unit: 'm', peak: 7 },
  server: { place: 'us-east-1',   hours: SERVER_HOURS, min: 10,  max: 100, decimal: false, unit: '%', peak: 14 },
  focus:  { place: 'Studio Flow', hours: FOCUS_HOURS,  min: 10,  max: 100, decimal: false, unit: '',  peak: 9 },
};

let lastVarKey = '';
function setVarHour(hr, force = false) {
  state.varTargetHour = clamp(hr, 0, 23);
  const cfg = VAR_META[state.activeVar];
  const idx = Math.round(state.varTargetHour) % 24;
  const item = cfg.hours[idx];
  const key = `${state.activeVar}:${idx}`;
  if (force || key !== lastVarKey) {
    lastVarKey = key;
    varPlace.textContent = cfg.place;
    varCond.textContent = item.cond;
    varSubText.textContent = item.sub;
    varMetric.setValue(item.val, { decimal: cfg.decimal, unit: cfg.unit });
    varMat.style.setProperty('--mat-bg', getVarMatColor(state.activeVar, idx));
  }
  const vals = cfg.hours.map((x) => x.val);
  const barCol = getVarBarColor(state.activeVar, idx);
  varScrubber.updateBars(vals, cfg.min, cfg.max, state.varTargetHour, () => barCol);
  varScrubber.positionHead(state.varTargetHour, item.icon);
}

function setActiveVar(name) {
  state.activeVar = name;
  varPills.forEach((btn) => {
    const active = btn.dataset.var === name;
    btn.classList.toggle('active', active);
    if (active) syncSegThumb(varSeg, varSegThumb, btn);
  });
  const defaultHours = { tide: 7, server: 14, focus: 9 };
  state.varCurrentHour = defaultHours[name] ?? 8;
  setVarHour(state.varCurrentHour, true);
}

function setVarCycle(playing) {
  state.varCyclePlaying = playing;
  btnVarCycle.classList.toggle('playing', playing);
  btnVarCycle.textContent = playing ? 'Pause Cycle' : 'Play Cycle';
}

function switchTab(tab) {
  state.activeTab = tab;
  navPills.forEach((p) => {
    const active = p.dataset.tab === tab;
    p.classList.toggle('active', active);
    p.setAttribute('aria-selected', String(active));
    if (active) syncSegThumb(navSeg, navThumb, p);
  });
  panelLab.classList.toggle('active', tab === 'lab');
  panelVar.classList.toggle('active', tab === 'variations');
  requestAnimationFrame(() => {
    if (tab === 'lab') {
      syncSegThumb(reproModeSeg, reproModeThumb, reproModeSeg.querySelector('.active'));
      setReproHour(state.reproTargetHour);
    } else {
      syncSegThumb(varSeg, varSegThumb, varSeg.querySelector('.active'));
      setVarHour(state.varTargetHour, true);
    }
  });
}

// ==================== Bind Controls & Keyboard Scrubbing ====================
navPills.forEach((p) => p.addEventListener('click', () => switchTab(p.dataset.tab)));

reproModeSeg.querySelectorAll('.mini-seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => setReproMode(btn.dataset.mode));
});

btnCycle.addEventListener('click', () => setReproCycle(!state.reproCyclePlaying));
btnReset.addEventListener('click', () => {
  setReproCycle(false);
  setReproMode('original');
  setReproHour(7);
});

varPills.forEach((btn) => btn.addEventListener('click', () => setActiveVar(btn.dataset.var)));
btnVarCycle.addEventListener('click', () => setVarCycle(!state.varCyclePlaying));
btnVarPeak.addEventListener('click', () => {
  setVarCycle(false);
  setVarHour(VAR_META[state.activeVar].peak, true);
});

reproWidget.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') { setReproCycle(false); setReproHour(state.reproTargetHour + 1); }
  if (e.key === 'ArrowLeft')  { setReproCycle(false); setReproHour(state.reproTargetHour - 1); }
});

varWidget.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') { setVarCycle(false); setVarHour(state.varTargetHour + 1); }
  if (e.key === 'ArrowLeft')  { setVarCycle(false); setVarHour(state.varTargetHour - 1); }
});

window.addEventListener('resize', () => {
  syncSegThumb(navSeg, navThumb, navSeg.querySelector('.active'));
  syncSegThumb(reproModeSeg, reproModeThumb, reproModeSeg.querySelector('.active'));
  syncSegThumb(varSeg, varSegThumb, varSeg.querySelector('.active'));
  setReproHour(state.reproTargetHour);
  setVarHour(state.varTargetHour, true);
});

// ==================== 60fps Unified Animation Loop ====================
let lastTs = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;
  const timeSec = now / 1000;

  // Auto-cycle advance
  if (state.reproCyclePlaying && state.activeTab === 'lab') {
    const next = (state.reproTargetHour + dt * 2.1) % 23.5;
    setReproHour(next);
  }
  if (state.varCyclePlaying && state.activeTab === 'variations') {
    const next = (state.varTargetHour + dt * 2.1) % 23.5;
    setVarHour(next);
  }

  // Smooth interpolation of hour state (crisp snap feel in Original vs ultra-fluid glide in Pro)
  const smoothRate = state.reproMode === 'pro' ? 9.5 : 14;
  state.reproCurrentHour += (state.reproTargetHour - state.reproCurrentHour) * Math.min(1, dt * smoothRate);
  state.varCurrentHour += (state.varTargetHour - state.varCurrentHour) * Math.min(1, dt * 10);

  // Lightning flash timer during Heavy Rain (3 pm)
  if (state.reproLightningTimer > 0) {
    state.reproLightningTimer = Math.max(0, state.reproLightningTimer - dt);
  } else if (Math.round(state.reproCurrentHour) === 15 && timeSec - state.reproLastStormTrigger > 3.6) {
    state.reproLastStormTrigger = timeSec;
    state.reproLightningTimer = 0.24;
  }

  const isFlashing = state.reproLightningTimer > 0;
  const invertActive = isFlashing && state.reproMode === 'original' && state.reproLightningTimer > 0.08;
  reproWidget.classList.toggle('lightning-invert', invertActive && state.activeTab === 'lab');

  if (state.activeTab === 'lab') {
    renderWeatherScene(reproCtx, state.reproCurrentHour, timeSec, {
      lightningBolt: isFlashing ? 1 : 0,
      invertFlash: invertActive,
      skyFlash: isFlashing && state.reproMode === 'pro' ? state.reproLightningTimer * 3.2 : 0,
    });
  } else {
    if (state.activeVar === 'tide') {
      renderTideScene(varCtx, state.varCurrentHour, timeSec);
    } else if (state.activeVar === 'server') {
      renderServerScene(varCtx, state.varCurrentHour, timeSec);
    } else {
      renderFocusScene(varCtx, state.varCurrentHour, timeSec);
    }
  }

  requestAnimationFrame(tick);
}

// Initial mount
setReproHour(7);
setReproMode('original');
setActiveVar('tide');
requestAnimationFrame(() => {
  syncSegThumb(navSeg, navThumb, navSeg.querySelector('.active'));
  syncSegThumb(reproModeSeg, reproModeThumb, reproModeSeg.querySelector('.active'));
  syncSegThumb(varSeg, varSegThumb, varSeg.querySelector('.active'));
  setReproHour(7);
});
requestAnimationFrame(tick);

// ==================== Auto-Director for 1080p X MP4 Recording (?demo=1) ====================
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function glideHour(setter, fromH, toH, durationMs) {
  const steps = Math.max(8, Math.round(durationMs / 35));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    setter(fromH + (toH - fromH) * ease);
    await sleep(durationMs / steps);
  }
  setter(toH);
}

window.__playDemoDirector = async function playDemoDirector() {
  switchTab('lab');
  setReproCycle(false);
  setReproMode('original');
  state.reproCurrentHour = 7;
  setReproHour(7);
  await sleep(1100);

  // 1. Morning mist -> Sunny Noon (17°)
  await glideHour(setReproHour, 7, 12, 1400);
  await sleep(900);

  // 2. Noon -> Heavy rain 3 pm (triggers iconic lightning inversion flash!)
  await glideHour(setReproHour, 12, 15, 1100);
  await sleep(1400);

  // 3. Heavy rain -> Golden Sunset 7 pm (11°)
  await glideHour(setReproHour, 15, 19, 1300);
  await sleep(950);

  // 4. Sunset -> Clear Night 10 pm (9°, moon + stars)
  await glideHour(setReproHour, 19, 22, 1100);
  await sleep(950);

  // 5. Toggle Studio Pro mode (shows live ambient telemetry strip + safe rain lighting)
  setReproMode('pro');
  await sleep(600);
  await glideHour(setReproHour, 22, 15, 1100);
  await sleep(1100);

  // 6. Switch to Variations Tab
  switchTab('variations');
  setActiveVar('tide');
  state.varCurrentHour = 3;
  setVarHour(3, true);
  await sleep(600);
  await glideHour((h) => setVarHour(h), 3, 10, 1400);
  await sleep(700);
  await glideHour((h) => setVarHour(h), 10, 21, 1300);
  await sleep(800);

  // 7. Variation 2: Server Pulse (cool idle -> thermal burst 94%)
  setActiveVar('server');
  state.varCurrentHour = 4;
  setVarHour(4, true);
  await sleep(550);
  await glideHour((h) => setVarHour(h), 4, 14, 1500);
  await sleep(1000);

  // 8. Variation 3: Focus Orbit (morning flow -> cozy night desk lamp)
  setActiveVar('focus');
  state.varCurrentHour = 9;
  setVarHour(9, true);
  await sleep(700);
  await glideHour((h) => setVarHour(h), 9, 21, 1500);
  await sleep(1000);

  return 'CASE_003_DIRECTOR_DONE';
};
