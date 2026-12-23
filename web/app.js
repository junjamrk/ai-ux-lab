import { TEARDOWN_DATA } from './content.js';
import { createExtrapolationsController } from './extrapolations.js';

const ICONS = {
  check: `<svg width="10" height="10" viewBox="0 0 12 12" fill="none"><path d="M2.5 6.3 4.8 8.6 9.5 3.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  split: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M3 8h3.5m0 0L10 4.5h3m-6.5 3.5L10 11.5h3M11.5 3l1.5 1.5-1.5 1.5M11.5 10l1.5 1.5-1.5 1.5" stroke="#0071e3" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  search: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none"><circle cx="7" cy="7" r="4.5" stroke="currentColor" stroke-width="1.4"/><path d="m10.5 10.5 3 3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`,
  doc: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M4 2.5h5.5L12.5 5.5v8H4v-11Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M6 8h4M6 10.5h3" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`,
  chart: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M3 12.5h10M4.5 10V7.5M8 10V4.5M11.5 10V6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`,
  tag: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M2.5 8.5V3.5h5l6 6-5 5-6-6Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><circle cx="5.5" cy="6" r="0.9" fill="currentColor"/></svg>`,
  retry: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M13 8a5 5 0 1 1-1.4-3.5M13 2.8v2.7h-2.7" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  alert: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.4"/><path d="M8 5v3.5M8 11v.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  chevron: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="m6 4 4 4-4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

const BRANCH_SPECS = [
  {
    id: 'torque',
    title: 'Compare motor torque on climbs',
    finishAt: 4.7,
    summary: '3 bikes over 80 Nm',
    sources: ['electrek.co/mid-drive-2026', 'ebikereview.com/hill-tests', 'bikeradar.com/torque'],
    steps: [
      { at: 1.2, icon: 'search', text: 'Searching mid-drive torque tests' },
      { at: 2.3, icon: 'doc', text: 'Reading 6 reviews' },
      { at: 3.4, icon: 'chart', text: 'Extracting torque figures' },
    ],
  },
  {
    id: 'battery',
    title: 'Check real-world battery range',
    finishAt: 6.8,
    finishFastAt: 5.0,
    summary: 'All 3 cover 30 km on one charge',
    sources: ['reddit.com/r/ebikes/range', 'commuterbike.org/30km', 'velatrail.com/battery'],
    stepsWithLimit: [
      { at: 1.25, icon: 'search', text: 'Sca#nning ow^er r@nge...', tone: 'scramble' },
      { at: 1.8, icon: 'search', text: 'Searching owner range reports' },
      { at: 2.8, icon: 'alert', text: 'Rate limited, retrying', tone: 'error' },
      { at: 4.0, icon: 'retry', text: 'Retried after rate limit', tone: 'recovered' },
      { at: 4.9, icon: 'doc', text: 'Reading 4 long-term tests' },
      { at: 5.8, icon: 'chart', text: 'Estimating range for 30 km a day' },
    ],
    stepsNoLimit: [
      { at: 1.25, icon: 'search', text: 'Searching owner range reports' },
      { at: 2.6, icon: 'doc', text: 'Reading 4 long-term tests' },
      { at: 3.8, icon: 'chart', text: 'Estimating range for 30 km a day' },
    ],
  },
  {
    id: 'pricing',
    title: 'Find prices and warranty terms',
    finishAt: 4.3,
    summary: 'Best price $1,849',
    sources: ['velatrail.com/pricing', 'rei.com/ebike-compare', 'velatrail.com/warranty'],
    steps: [
      { at: 1.25, icon: 'search', text: 'Searching 5 retailers' },
      { at: 2.2, icon: 'tag', text: 'Comparing prices' },
      { at: 3.2, icon: 'doc', text: 'Reading warranty terms' },
    ],
  },
];

const ANSWER_POINTS = [
  'Its 85 Nm mid-drive handles the climbs',
  'The battery covers the 30 km round trip with charge to spare',
  'It costs $1,849 with a 2-year warranty',
];

const toastEl = document.getElementById('toast');
let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2000);
}

function copyText(text, label = '已复制') {
  navigator.clipboard?.writeText(text).then(() => showToast(label)).catch(() => showToast(label));
}

function escapeHtml(str) {
  return str.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

const lab = {
  mode: 'original',
  speed: 1,
  rateLimitEnabled: true,
  xrayEnabled: false,
  staggerMs: 80,
  t: 0,
  running: true,
  aborted: false,
  lastFrameTs: null,
  expandedBranches: new Set(),
  baselineStopTop: null,
  maxDriftPx: 0,
  lastRenderKey: '',
};

const els = {
  outerCard: document.getElementById('run-outer-card'),
  statusPill: document.getElementById('run-status-pill'),
  statusText: document.getElementById('run-status-text'),
  rootIcon: document.getElementById('root-step-icon'),
  rootLabel: document.getElementById('root-step-label'),
  branchesCollapse: document.getElementById('branches-collapse'),
  branchTree: document.getElementById('branch-tree'),
  answerCollapse: document.getElementById('answer-collapse'),
  answerIcon: document.getElementById('answer-icon-slot'),
  answerHeaderLabel: document.getElementById('answer-header-label'),
  answerLead: document.getElementById('answer-lead'),
  answerPoints: document.getElementById('answer-points'),
  metricTime: document.getElementById('metric-time'),
  metricSources: document.getElementById('metric-sources'),
  metricTokens: document.getElementById('metric-tokens'),
  btnFooter: document.getElementById('run-btn-footer'),
  btnAnchored: document.getElementById('run-btn-anchored'),
  driftPill: document.getElementById('drift-pill'),
  driftValue: document.getElementById('drift-value'),
  xrayBanner: document.getElementById('xray-banner'),
  xrayStateName: document.getElementById('xray-state-name'),
  xraySteps: Array.from(document.querySelectorAll('.fsm-step')),
  ctrlPause: document.getElementById('ctrl-pause'),
  ctrlSpeed: document.getElementById('ctrl-speed'),
  btnXray: document.getElementById('btn-xray'),
  btnRateLimit: document.getElementById('btn-ratelimit'),
};

const getTotalDuration = () => (lab.rateLimitEnabled ? 11.9 : 9.6);
const getWriteStart = () => (lab.rateLimitEnabled ? 7.2 : 5.4);
const getBranchFinish = (spec) => (spec.id === 'battery' && !lab.rateLimitEnabled ? spec.finishFastAt : spec.finishAt);
const getBranchSteps = (spec) => (spec.id === 'battery' ? (lab.rateLimitEnabled ? spec.stepsWithLimit : spec.stepsNoLimit) : spec.steps);

function computeFsm(t) {
  if (lab.aborted) return { id: 'done', name: 'ABORTED' };
  if (t < 1.1) return { id: 'planning', name: 'PLANNING' };
  if (lab.rateLimitEnabled && t >= 2.8 && t < 4.1) return { id: 'retry', name: 'SELF-HEAL' };
  if (t < 4.3) return { id: 'fanout', name: 'FAN-OUT' };
  if (t < getWriteStart()) return { id: 'collapse', name: 'COLLAPSE' };
  if (t < getTotalDuration()) return { id: 'writing', name: 'STREAM' };
  return { id: 'done', name: 'COMPLETED' };
}

function measureStopDrift() {
  const activeBtn = lab.mode === 'fixed' ? els.btnAnchored : els.btnFooter;
  if (!activeBtn || activeBtn.classList.contains('hidden')) return;
  const relY = Math.round(activeBtn.getBoundingClientRect().top - els.outerCard.getBoundingClientRect().top);
  if (lab.baselineStopTop === null) lab.baselineStopTop = relY;

  const delta = relY - lab.baselineStopTop;
  if (Math.abs(delta) > Math.abs(lab.maxDriftPx)) lab.maxDriftPx = delta;

  if (lab.mode === 'fixed') {
    els.driftValue.textContent = 'Stop 锚定 0 px';
    els.driftPill.classList.remove('drifting');
    els.driftPill.classList.add('locked');
    els.btnFooter.classList.remove('pulse-warn');
  } else {
    const sign = delta > 0 ? '+' : '';
    els.driftValue.textContent = `Stop 位移 ${sign}${delta} px（峰值 +${Math.abs(lab.maxDriftPx)} px）`;
    const isDrifting = Math.abs(delta) > 8;
    els.driftPill.classList.toggle('drifting', isDrifting);
    els.driftPill.classList.remove('locked');
    els.btnFooter.classList.toggle('pulse-warn', isDrifting);
  }
}

function renderLab() {
  const t = lab.t;
  const total = getTotalDuration();
  const writeStart = getWriteStart();
  const isDone = t >= total || lab.aborted;

  els.xrayBanner.classList.toggle('hidden', !lab.xrayEnabled);
  els.btnFooter.classList.toggle('hidden', lab.mode === 'fixed');
  els.btnAnchored.classList.toggle('hidden', lab.mode !== 'fixed');

  const actionText = isDone ? 'Reset' : 'Stop';
  els.btnFooter.textContent = actionText;
  els.btnAnchored.textContent = actionText;

  const workingCount = BRANCH_SPECS.filter((s) => t >= 1.1 && t < getBranchFinish(s)).length;
  if (isDone) {
    els.statusPill.classList.add('cleared');
  } else {
    els.statusPill.classList.remove('cleared');
    els.statusText.textContent = t < 1.1 ? 'Planning' : workingCount > 0 ? `${workingCount} working` : 'Writing';
  }

  if (t < 1.1) {
    els.rootIcon.innerHTML = `<span class="ring-spinner"></span>`;
    els.rootLabel.textContent = 'Planning tasks';
    els.branchesCollapse.classList.remove('open');
  } else {
    els.rootIcon.innerHTML = ICONS.split;
    els.rootLabel.textContent = 'Split into 3 parallel tasks';
    els.branchesCollapse.classList.add('open');
  }

  const branchKey = BRANCH_SPECS.map((spec, idx) => {
    const enterAt = 1.1 + (idx * lab.staggerMs) / 1000;
    const finishAt = getBranchFinish(spec);
    return `${t >= enterAt}:${t >= finishAt}:${getBranchSteps(spec).filter((st) => t >= st.at).length}:${lab.expandedBranches.has(spec.id)}`;
  }).join('|');

  const answerProgress = t < writeStart ? 0 : Math.min(4, Math.floor(((t - writeStart) / (total - writeStart)) * 4.4) + 1);
  const renderKey = `${branchKey}#${answerProgress}#${isDone}#${lab.rateLimitEnabled}`;

  if (renderKey !== lab.lastRenderKey) {
    lab.lastRenderKey = renderKey;
    els.branchTree.innerHTML = BRANCH_SPECS.map((spec, idx) => {
      const enterAt = 1.1 + (idx * lab.staggerMs) / 1000;
      const finishAt = getBranchFinish(spec);
      const entered = t >= enterAt;
      const finished = t >= finishAt;
      const manualOpen = lab.expandedBranches.has(spec.id);
      const steps = getBranchSteps(spec).filter((st) => t >= st.at);
      const showSubsteps = (!finished && entered) || (finished && manualOpen);

      return `
        <div class="branch-item ${entered ? '' : 'entering'} ${finished ? 'done' : ''} ${manualOpen ? 'expanded' : ''}" data-branch-id="${spec.id}">
          <div class="branch-head">
            <div class="branch-title-wrap">
              <span class="step-icon-slot">${finished ? `<span class="check-circle">${ICONS.check}</span>` : `<span class="ring-spinner"></span>`}</span>
              <span class="branch-title">${spec.title}</span>
            </div>
            <div class="branch-right">
              <span class="branch-timer" data-timer-for="${spec.id}">0.0s</span>
              ${finished ? `<span class="branch-chevron">${ICONS.chevron}</span>` : ''}
            </div>
          </div>

          ${finished && !manualOpen ? `<div class="branch-summary">✓ ${spec.summary}</div>` : ''}

          <div class="collapse-grid ${showSubsteps ? 'open' : ''}">
            <div class="collapse-inner">
              <div class="branch-substeps">
                ${steps.map((st) => `<div class="substep-line ${st.tone || ''}">${ICONS[st.icon] || ''}<span>${st.text}</span></div>`).join('')}
                ${!finished && entered ? `<div class="shimmer-bar"></div>` : ''}
                ${
                  finished && manualOpen
                    ? `<div class="branch-summary" style="padding:2px 0 0;">✓ ${spec.summary}</div>
                       <div class="branch-sources-drawer">
                         ${spec.sources.map((src) => `<span class="source-tag">${src}</span>`).join('')}
                       </div>`
                    : ''
                }
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    els.branchTree.querySelectorAll('.branch-item.done').forEach((item) => {
      item.addEventListener('click', () => {
        const id = item.dataset.branchId;
        if (lab.expandedBranches.has(id)) lab.expandedBranches.delete(id);
        else lab.expandedBranches.add(id);
        lab.lastRenderKey = '';
        renderLab();
      });
    });

    if (t >= writeStart) {
      els.answerCollapse.classList.add('open');
      els.answerIcon.innerHTML = isDone && !lab.aborted ? `<span class="check-circle">${ICONS.check}</span>` : `<span class="ring-spinner"></span>`;
      els.answerHeaderLabel.textContent = isDone && !lab.aborted ? 'Answer' : 'Writing answer';
      els.answerLead.textContent = answerProgress >= 1 ? 'The Vela Trail fits best:' : '';
      els.answerPoints.innerHTML = ANSWER_POINTS.slice(0, Math.max(0, Math.min(3, answerProgress - 1)))
        .map((pt, i) => `<li class="answer-point"><span class="point-num">${i + 1}</span><span>${pt}</span></li>`)
        .join('');
    } else {
      els.answerCollapse.classList.remove('open');
    }
  }

  BRANCH_SPECS.forEach((spec) => {
    const el = els.branchTree.querySelector(`[data-timer-for="${spec.id}"]`);
    if (el) el.textContent = `${Math.max(0, Math.min(t, getBranchFinish(spec))).toFixed(1)}s`;
  });

  const clampedT = Math.min(t, total);
  els.metricTime.textContent = `${clampedT.toFixed(1)}s`;
  els.metricSources.textContent = String(t < 1.3 ? 0 : Math.min(15, Math.floor(((clampedT - 1.2) / (writeStart - 1.2)) * 15)));
  const tokensK = t < 1.1 ? 0 : Math.min(17.6, ((clampedT - 1.0) / (total - 1.0)) * 17.6);
  els.metricTokens.textContent = tokensK < 0.1 ? '0' : `${tokensK.toFixed(1)}k`;

  const fsm = computeFsm(t);
  els.xrayStateName.textContent = fsm.name;
  const order = ['planning', 'fanout', 'retry', 'collapse', 'writing', 'done'];
  const activeIdx = order.indexOf(fsm.id);
  els.xraySteps.forEach((n) => {
    const idx = order.indexOf(n.dataset.fsm);
    n.classList.toggle('active', idx === activeIdx);
    n.classList.toggle('passed', idx < activeIdx);
  });

  requestAnimationFrame(measureStopDrift);
}

function tickFrame(ts) {
  if (lab.lastFrameTs === null) lab.lastFrameTs = ts;
  const dt = Math.min(0.1, (ts - lab.lastFrameTs) / 1000);
  lab.lastFrameTs = ts;

  if (lab.running && !lab.aborted) {
    lab.t += dt * lab.speed;
    if (lab.t >= getTotalDuration()) {
      lab.t = getTotalDuration();
      lab.running = false;
      els.ctrlPause.textContent = '继续';
    }
    renderLab();
  }
  requestAnimationFrame(tickFrame);
}

function resetLab(autoPlay = true) {
  lab.t = 0;
  lab.running = autoPlay;
  lab.aborted = false;
  lab.expandedBranches.clear();
  lab.baselineStopTop = null;
  lab.maxDriftPx = 0;
  lab.lastRenderKey = '';
  els.ctrlPause.textContent = autoPlay ? '暂停' : '继续';
  renderLab();
}

/* ==================== Tab 2: Minimal Editorial Teardown ==================== */
function renderTeardown() {
  const container = document.getElementById('teardown-content');
  let activeCode = 0;

  const paint = () => {
    const curCode = TEARDOWN_DATA.codeSnippets[activeCode];
    container.innerHTML = `
      <div class="hero-copy compact">
        <h1>为什么它值得拆，但不能直接照抄</h1>
        <p>${TEARDOWN_DATA.primitive}</p>
      </div>

      <section class="editorial-section">
        <div class="eyebrow">Production Gotchas</div>
        <h2>落进真实产品前，必须修掉的 3 个坑</h2>
        <div class="bento-3">
          ${TEARDOWN_DATA.productionFlaws
            .map(
              (f) => `
              <div class="bento-tile">
                <h3>${f.title}</h3>
                <p>${f.problem}</p>
                <div class="bento-fix">修复：${f.fix}</div>
              </div>
            `
            )
            .join('')}
        </div>
      </section>

      <section class="editorial-section">
        <div class="eyebrow">Choreography</div>
        <h2>11.9 秒微动效编排</h2>
        <div class="minimal-list">
          ${TEARDOWN_DATA.timeline
            .map(
              (r) => `
              <div class="minimal-row">
                <div class="minimal-time">${r.time}</div>
                <div class="minimal-desc">
                  <strong>${r.title}</strong>
                  <span>${r.detail}</span>
                </div>
              </div>
            `
            )
            .join('')}
        </div>
      </section>

      <section class="editorial-section">
        <div class="eyebrow">Primitives</div>
        <h2>可直接带走的 3 段生产代码原语</h2>
        <div class="code-tabs">
          ${TEARDOWN_DATA.codeSnippets
            .map((c, idx) => `<button class="code-tab ${idx === activeCode ? 'active' : ''}" data-cidx="${idx}" type="button">${c.label}</button>`)
            .join('')}
        </div>
        <div class="mac-code">
          <div class="mac-code-bar">
            <span>${curCode.filename}</span>
            <button class="copy-pill" id="copy-cur-code" type="button">Copy</button>
          </div>
          <pre><code>${escapeHtml(curCode.code)}</code></pre>
        </div>
      </section>
    `;

    container.querySelectorAll('[data-cidx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCode = Number(btn.dataset.cidx);
        paint();
      });
    });

    container.querySelector('#copy-cur-code')?.addEventListener('click', () => {
      copyText(curCode.code, `已复制 ${curCode.filename}`);
    });
  };

  paint();
}

/* ==================== Navigation & Controls ==================== */
function wireEvents() {
  const extrapCtrl = createExtrapolationsController(
    document.getElementById('extrap-canvas'),
    document.getElementById('extrap-caption'),
    document.getElementById('extrap-tagline'),
    showToast
  );
  let extrapMounted = false;

  document.querySelectorAll('.nav-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      document.querySelectorAll('.nav-pill').forEach((b) => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', String(b === btn));
      });
      document.querySelectorAll('.tab-panel').forEach((p) => {
        p.classList.toggle('active', p.id === `panel-${target}`);
      });
      if (target === 'extrapolations' && !extrapMounted) {
        extrapMounted = true;
        extrapCtrl.activate('code-review');
      }
    });
  });

  document.querySelectorAll('[data-extrap]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-extrap]').forEach((b) => b.classList.toggle('active', b === btn));
      extrapCtrl.activate(btn.dataset.extrap);
    });
  });

  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      lab.mode = btn.dataset.mode;
      document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b === btn));
      resetLab(true);
    });
  });

  const onStopOrReset = () => {
    if (lab.t >= getTotalDuration() || lab.aborted) {
      resetLab(true);
    } else {
      lab.aborted = true;
      lab.running = false;
      els.ctrlPause.textContent = '继续';
      lab.lastRenderKey = '';
      renderLab();
    }
  };
  els.btnFooter.addEventListener('click', onStopOrReset);
  els.btnAnchored.addEventListener('click', onStopOrReset);

  document.getElementById('ctrl-replay').addEventListener('click', () => resetLab(true));
  els.ctrlPause.addEventListener('click', () => {
    if (lab.t >= getTotalDuration() || lab.aborted) { resetLab(true); return; }
    lab.running = !lab.running;
    els.ctrlPause.textContent = lab.running ? '暂停' : '继续';
  });

  const SPEEDS = [1, 1.5, 2, 0.5];
  els.ctrlSpeed.addEventListener('click', () => {
    const next = SPEEDS[(SPEEDS.indexOf(lab.speed) + 1) % SPEEDS.length];
    lab.speed = next;
    els.ctrlSpeed.textContent = `${next.toFixed(1)}x`;
  });

  els.btnXray.addEventListener('click', () => {
    lab.xrayEnabled = !lab.xrayEnabled;
    els.btnXray.classList.toggle('active', lab.xrayEnabled);
    renderLab();
  });

  els.btnRateLimit.addEventListener('click', () => {
    lab.rateLimitEnabled = !lab.rateLimitEnabled;
    els.btnRateLimit.classList.toggle('active', lab.rateLimitEnabled);
    resetLab(true);
  });
}

/* ==================== Auto-Director Studio Recording Mode (?demo=1) ==================== */
function initDemoDirector() {
  if (new URLSearchParams(location.search).get('demo') !== '1') return;
  document.body.classList.add('demo-mode');

  const cursor = document.createElement('div');
  cursor.className = 'demo-cursor';
  document.body.appendChild(cursor);

  const subBar = document.createElement('div');
  subBar.className = 'demo-subtitle-bar';
  document.body.appendChild(subBar);

  const setCaption = (pill, text) => {
    subBar.innerHTML = `<span class="sub-pill">${pill}</span><span>${text}</span>`;
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  const moveCursorTo = async (el, holdMs = 380) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.round(rect.left + rect.width / 2 - 12);
    const y = Math.round(rect.top + rect.height / 2 - 12);
    cursor.style.setProperty('--cx', `${x}px`);
    cursor.style.setProperty('--cy', `${y}px`);
    cursor.style.transform = `translate(${x}px, ${y}px)`;
    await wait(holdMs);
  };

  const clickWithCursor = async (el, postMs = 240) => {
    if (!el) return;
    await moveCursorTo(el, 360);
    cursor.classList.add('clicking');
    await wait(100);
    el.click();
    cursor.classList.remove('clicking');
    await wait(postMs);
  };

  window.__playDemoDirector = async () => {
    lab.mode = 'original';
    lab.speed = 2.0;
    lab.xrayEnabled = false;
    lab.rateLimitEnabled = true;
    els.ctrlSpeed.textContent = '2.0x';
    els.btnXray.classList.remove('active');
    els.btnRateLimit.classList.add('active');
    document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === 'original'));
    document.querySelector('[data-tab="lab"]').click();
    resetLab(true);

    setCaption('01 · 原版暗坑', '底部 Stop 按钮随高度上下乱跳（实测漂移超 380px）');
    await wait(600);
    await moveCursorTo(els.btnFooter, 550);
    await wait(700);
    await moveCursorTo(els.btnFooter, 500);
    await wait(850);
    await moveCursorTo(els.btnFooter, 550);
    await wait(700);

    setCaption('02 · 生产修复版', 'Stop 锚定顶栏 0px 零漂移 · 状态透视 · 点击分支查溯源');
    await clickWithCursor(document.getElementById('btn-mode-fixed'), 220);
    await clickWithCursor(els.btnXray, 220);
    await moveCursorTo(els.btnAnchored, 550);
    await wait(4400);
    const doneBranch = document.querySelector('.branch-item.done');
    if (doneBranch) await clickWithCursor(doneBranch, 1050);

    setCaption('03 · 举一反三 A', 'AI 代码审查局部阻断 → 一键热修复仅重跑安全单分支');
    await clickWithCursor(document.querySelector('[data-tab="extrapolations"]'), 1850);
    const patchBtn = document.getElementById('va-apply-fix');
    if (patchBtn) await clickWithCursor(patchBtn, 1500);

    setCaption('04 · 举一反三 B', '官方 SLA vs 实测宕机冲突 → 证据对质实时切换裁决权重');
    await clickWithCursor(document.querySelector('[data-extrap="due-diligence"]'), 1650);
    const b1 = document.querySelector('[data-policy="balanced"]');
    if (b1) await clickWithCursor(b1, 700);
    const b2 = document.querySelector('[data-policy="conservative"]');
    if (b2) await clickWithCursor(b2, 700);

    setCaption('05 · 举一反三 C', '12-Agent 集群调度 → 点阵矩阵 + 最多 3 槽定高防爆炸');
    await clickWithCursor(document.querySelector('[data-extrap="swarm-12"]'), 1000);
    const cellA05 = document.querySelector('[data-cell="4"]');
    if (cellA05) await clickWithCursor(cellA05, 1200);

    return 'DEMO_DIRECTOR_FINISHED';
  };
}

wireEvents();
renderTeardown();
resetLab(true);
initDemoDirector();
requestAnimationFrame(tickFrame);
