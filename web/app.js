import { TEARDOWN_DATA, DISTRIBUTION_PACK, LIVE_URLS } from './content.js';
import { createExtrapolationsController } from './extrapolations.js';

/* ==========================================================================
   AI UX Lab · Main Studio Engine
   - Case #001 1:1 Interactive Parallel Run Reproduction
   - Real-time Fitts's Law Stop Button Drift Telemetry (px)
   - Original vs Production-Fixed A/B Toggle + X-Ray FSM Overlay
   - Teardown, Extrapolations & Distribution Views
   ========================================================================== */

const ICONS = {
  check: `<svg width="10" height="10" viewBox="0 0 12 12" fill="none"><path d="M2.5 6.3 4.8 8.6 9.5 3.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  split: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M3 8h3.5m0 0L10 4.5h3m-6.5 3.5L10 11.5h3M11.5 3l1.5 1.5-1.5 1.5M11.5 10l1.5 1.5-1.5 1.5" stroke="#4f46e5" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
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
    sources: ['electrek.co/mid-drive-2026', 'ebikereview.com/hill-tests', 'bikeradar.com/torque-bench'],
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
    sources: ['reddit.com/r/ebikes/range-log', 'commuterbike.org/30km-test', 'velatrail.com/battery-spec'],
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
    sources: ['velatrail.com/pricing', 'rei.com/ebike-compare', 'velatrail.com/warranty-2yr'],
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

const KEYFRAMES = [0.0, 0.7, 1.4, 2.9, 4.4, 4.9, 6.9, 8.8, 11.9];

/* ==================== Toast Utility ==================== */
const toastEl = document.getElementById('toast');
let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

function copyText(text, label = '已复制到剪贴板') {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast(label)).catch(() => fallbackCopy(text, label));
  } else {
    fallbackCopy(text, label);
  }
}

function fallbackCopy(text, label) {
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
  showToast(label);
}

/* ==================== Lab Simulation State ==================== */
const lab = {
  mode: 'original', // 'original' | 'fixed'
  speed: 1,
  rateLimitEnabled: true,
  xrayEnabled: false,
  staggerMs: 90,
  collapseMs: 280,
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
  xrayHint: document.getElementById('xray-hint'),
  xrayNodes: Array.from(document.querySelectorAll('.fsm-node')),
  deckPhaseBadge: document.getElementById('deck-phase-badge'),
  ctrlPause: document.getElementById('ctrl-pause'),
};

function getTotalDuration() {
  return lab.rateLimitEnabled ? 11.9 : 9.6;
}

function getWriteStart() {
  return lab.rateLimitEnabled ? 7.2 : 5.4;
}

function getBranchFinish(spec) {
  if (spec.id === 'battery' && !lab.rateLimitEnabled) return spec.finishFastAt;
  return spec.finishAt;
}

function getBranchSteps(spec) {
  if (spec.id === 'battery') {
    return lab.rateLimitEnabled ? spec.stepsWithLimit : spec.stepsNoLimit;
  }
  return spec.steps;
}

function computeFsmPhase(t) {
  const total = getTotalDuration();
  const writeStart = getWriteStart();
  if (lab.aborted) return { id: 'done', name: 'ABORTED', hint: '用户手动中止运行，保留已采集的局部证据' };
  if (t < 1.1) return { id: 'planning', name: 'PLANNING', hint: '任务拆解中 · 顶栏单行微反馈建立 <100ms 响应感' };
  if (lab.rateLimitEnabled && t >= 2.8 && t < 4.1) {
    return { id: 'retry', name: 'SELF_HEALING (429)', hint: 'Branch 2 显性暴露限流并自动退避重试，提升系统可信度' };
  }
  if (t < 4.3) return { id: 'fanout', name: 'PARALLEL_FAN_OUT', hint: '3 条子 Agent 并发执行，tabular-nums 独立计时防抖' };
  if (t < writeStart) return { id: 'collapse', name: 'PROGRESSIVE_COLLAPSE', hint: '已完成分支立刻折叠为单行绿勾摘要，降低视觉熵' };
  if (t < total) return { id: 'writing', name: 'CONVERGING_STREAM', hint: '综合 15 份来源流式生成结构化 1/2/3 行动结论' };
  return { id: 'done', name: 'COMPLETED', hint: '指标锁定 · 支持点击任意 > 展开核验完整来源' };
}

function measureStopDrift() {
  const activeBtn = lab.mode === 'fixed' ? els.btnAnchored : els.btnFooter;
  if (!activeBtn || activeBtn.classList.contains('hidden')) return;

  const rect = activeBtn.getBoundingClientRect();
  const cardTop = els.outerCard.getBoundingClientRect().top;
  const relY = Math.round(rect.top - cardTop);

  if (lab.baselineStopTop === null) {
    lab.baselineStopTop = relY;
  }

  const delta = relY - lab.baselineStopTop;
  if (Math.abs(delta) > Math.abs(lab.maxDriftPx)) {
    lab.maxDriftPx = delta;
  }

  if (lab.mode === 'fixed') {
    els.driftValue.textContent = '0 px (Locked)';
    els.driftPill.classList.remove('drifting');
    els.driftPill.classList.add('locked');
    els.btnFooter.classList.remove('pulse-warn');
  } else {
    const sign = delta > 0 ? '+' : '';
    els.driftValue.textContent = `${sign}${delta} px (峰值 ${lab.maxDriftPx >= 0 ? '+' : ''}${lab.maxDriftPx} px)`;
    if (Math.abs(delta) > 8) {
      els.driftPill.classList.add('drifting');
      els.driftPill.classList.remove('locked');
      els.btnFooter.classList.add('pulse-warn');
    } else {
      els.driftPill.classList.remove('drifting', 'locked');
      els.btnFooter.classList.remove('pulse-warn');
    }
  }
}

function renderLab() {
  const t = lab.t;
  const total = getTotalDuration();
  const writeStart = getWriteStart();
  const isDone = t >= total || lab.aborted;

  // Apply mode classes
  els.outerCard.classList.toggle('fixed-mode', lab.mode === 'fixed');
  els.outerCard.classList.toggle('xray-active', lab.xrayEnabled);
  els.xrayBanner.classList.toggle('hidden', !lab.xrayEnabled);

  els.btnFooter.classList.toggle('hidden', lab.mode === 'fixed');
  els.btnAnchored.classList.toggle('hidden', lab.mode !== 'fixed');

  // Action button copy
  const actionText = isDone ? 'Reset' : 'Stop';
  els.btnFooter.textContent = actionText;
  els.btnAnchored.textContent = actionText;

  // Count working branches
  const workingCount = BRANCH_SPECS.filter((s) => t >= 1.1 && t < getBranchFinish(s)).length;

  // Header Status Pill
  if (isDone) {
    els.statusPill.classList.add('cleared');
  } else {
    els.statusPill.classList.remove('cleared');
    if (t < 1.1) els.statusText.textContent = 'Planning';
    else if (workingCount > 0) els.statusText.textContent = `${workingCount} working`;
    else els.statusText.textContent = 'Writing';
  }

  // Root step row
  if (t < 1.1) {
    els.rootIcon.innerHTML = `<span class="ring-spinner"></span>`;
    els.rootLabel.textContent = 'Planning tasks';
    els.branchesCollapse.classList.remove('open');
  } else {
    els.rootIcon.innerHTML = ICONS.split;
    els.rootLabel.textContent = 'Split into 3 parallel tasks';
    els.branchesCollapse.classList.add('open');
  }

  // Build structural key so DOM only re-renders branches when discrete state changes
  const branchDiscreteState = BRANCH_SPECS.map((spec, idx) => {
    const enterAt = 1.1 + (idx * lab.staggerMs) / 1000;
    const finishAt = getBranchFinish(spec);
    const entered = t >= enterAt;
    const finished = t >= finishAt;
    const steps = getBranchSteps(spec);
    const visibleStepCount = steps.filter((st) => t >= st.at).length;
    const manualOpen = lab.expandedBranches.has(spec.id);
    return `${entered}:${finished}:${visibleStepCount}:${manualOpen}`;
  }).join('|');

  const answerProgress = t < writeStart ? 0 : Math.min(4, Math.floor(((t - writeStart) / (total - writeStart)) * 4.4) + 1);
  const renderKey = `${branchDiscreteState}#${answerProgress}#${isDone}#${lab.rateLimitEnabled}`;

  if (renderKey !== lab.lastRenderKey) {
    lab.lastRenderKey = renderKey;
    els.branchTree.innerHTML = BRANCH_SPECS.map((spec, idx) => {
      const enterAt = 1.1 + (idx * lab.staggerMs) / 1000;
      const finishAt = getBranchFinish(spec);
      const entered = t >= enterAt;
      const finished = t >= finishAt;
      const manualOpen = lab.expandedBranches.has(spec.id);
      const steps = getBranchSteps(spec).filter((st) => t >= st.at);

      const statusIcon = finished
        ? `<span class="check-circle">${ICONS.check}</span>`
        : `<span class="ring-spinner"></span>`;

      const showSubsteps = (!finished && entered) || (finished && manualOpen);

      return `
        <div class="branch-item ${entered ? '' : 'entering'} ${finished ? 'done' : ''} ${manualOpen ? 'expanded' : ''}" data-branch-id="${spec.id}">
          <div class="branch-head">
            <div class="branch-title-wrap">
              <span class="step-icon-slot">${statusIcon}</span>
              <span class="branch-title">${spec.title}</span>
            </div>
            <div class="branch-right">
              <span class="branch-timer" data-timer-for="${spec.id}">0.0s</span>
              ${finished ? `<span class="branch-chevron" title="点击展开完整子步骤与来源">${ICONS.chevron}</span>` : ''}
            </div>
          </div>

          ${
            finished && !manualOpen
              ? `<div class="branch-summary">✓ ${spec.summary}</div>`
              : ''
          }

          <div class="collapse-grid ${showSubsteps ? 'open' : ''}">
            <div class="collapse-inner">
              <div class="branch-substeps">
                ${steps
                  .map(
                    (st) => `
                    <div class="substep-line ${st.tone || ''}">
                      ${ICONS[st.icon] || ''}
                      <span>${st.text}</span>
                    </div>
                  `
                  )
                  .join('')}
                ${!finished && entered ? `<div class="shimmer-bar"></div>` : ''}
                ${
                  finished && manualOpen
                    ? `
                      <div class="branch-summary" style="padding-left:0;padding-top:2px;">✓ ${spec.summary}</div>
                      <div class="branch-sources-drawer">
                        <span>Verified sources:</span>
                        ${spec.sources.map((src) => `<span class="source-tag">${src}</span>`).join('')}
                      </div>
                    `
                    : ''
                }
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Wire clickable branch expansion
    els.branchTree.querySelectorAll('.branch-item.done').forEach((item) => {
      item.addEventListener('click', () => {
        const id = item.dataset.branchId;
        if (lab.expandedBranches.has(id)) lab.expandedBranches.delete(id);
        else lab.expandedBranches.add(id);
        lab.lastRenderKey = '';
        renderLab();
      });
    });

    // Answer Section
    if (t >= writeStart) {
      els.answerCollapse.classList.add('open');
      els.answerIcon.innerHTML = isDone && !lab.aborted
        ? `<span class="check-circle">${ICONS.check}</span>`
        : `<span class="ring-spinner"></span>`;
      els.answerHeaderLabel.textContent = isDone && !lab.aborted ? 'Answer' : 'Writing answer';
      els.answerLead.textContent = answerProgress >= 1 ? 'The Vela Trail fits best:' : '';
      const ptsCount = Math.max(0, Math.min(3, answerProgress - 1));
      els.answerPoints.innerHTML = ANSWER_POINTS.slice(0, ptsCount)
        .map(
          (pt, idx) => `
          <li class="answer-point">
            <span class="point-num">${idx + 1}</span>
            <span>${pt}</span>
          </li>
        `
        )
        .join('');
    } else {
      els.answerCollapse.classList.remove('open');
    }
  }

  // Smooth per-frame timer updates (60fps tabular-nums without DOM thrashing)
  BRANCH_SPECS.forEach((spec) => {
    const timerEl = els.branchTree.querySelector(`[data-timer-for="${spec.id}"]`);
    if (!timerEl) return;
    const finishAt = getBranchFinish(spec);
    const branchT = Math.max(0, Math.min(t, finishAt));
    timerEl.textContent = `${branchT.toFixed(1)}s`;
  });

  // Footer telemetry counters
  const clampedT = Math.min(t, total);
  els.metricTime.textContent = `${clampedT.toFixed(1)}s`;
  const sourcesCount = t < 1.3 ? 0 : Math.min(15, Math.floor(((clampedT - 1.2) / (writeStart - 1.2)) * 15));
  els.metricSources.textContent = String(sourcesCount);
  const tokensK = t < 1.1 ? 0 : Math.min(17.6, ((clampedT - 1.0) / (total - 1.0)) * 17.6);
  els.metricTokens.textContent = tokensK < 0.1 ? '0' : `${tokensK.toFixed(1)}k`;

  // X-Ray FSM updates
  const fsm = computeFsmPhase(t);
  els.xrayStateName.textContent = fsm.name;
  els.xrayHint.textContent = fsm.hint;
  els.deckPhaseBadge.textContent = isDone ? (lab.aborted ? 'Aborted' : 'Completed') : lab.running ? 'Running' : 'Paused';

  const order = ['planning', 'fanout', 'retry', 'collapse', 'writing', 'done'];
  const activeIdx = order.indexOf(fsm.id);
  els.xrayNodes.forEach((node) => {
    const idx = order.indexOf(node.dataset.fsm);
    node.classList.toggle('active', idx === activeIdx);
    node.classList.toggle('passed', idx < activeIdx);
  });

  // Measure real Stop button vertical drift after layout paints
  requestAnimationFrame(measureStopDrift);
}

function tickFrame(ts) {
  if (lab.lastFrameTs === null) lab.lastFrameTs = ts;
  const dt = Math.min(0.1, (ts - lab.lastFrameTs) / 1000);
  lab.lastFrameTs = ts;

  if (lab.running && !lab.aborted) {
    const total = getTotalDuration();
    lab.t += dt * lab.speed;
    if (lab.t >= total) {
      lab.t = total;
      lab.running = false;
      els.ctrlPause.textContent = '▶ 继续';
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
  els.ctrlPause.textContent = autoPlay ? '⏸ 暂停' : '▶ 继续';
  renderLab();
}

/* ==================== Render Tab 2: 5-Layer Teardown ==================== */
function renderTeardownTab() {
  const container = document.getElementById('teardown-content');
  container.innerHTML = `
    <article class="layer-card">
      <div class="layer-head">
        <span class="layer-num">LAYER 1</span>
        <h2>表面视觉与微动效编排（0.0s → 11.9s 逐帧时序）</h2>
      </div>
      <table class="data-table">
        <thead>
          <tr><th style="width:120px;">时间段</th><th style="width:165px;">核心阶段</th><th>视觉与微动效细节</th><th>体验设计目的</th></tr>
        </thead>
        <tbody>
          ${TEARDOWN_DATA.timelineRows
            .map(
              (r) => `
              <tr>
                <td class="mono-val"><strong>${r.time}</strong></td>
                <td class="mono-val" style="color:#4f46e5;">${r.state}</td>
                <td>${formatInlineCode(r.visual)}</td>
                <td>${formatInlineCode(r.purpose)}</td>
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>
    </article>

    <article class="layer-card">
      <div class="layer-head">
        <span class="layer-num">LAYER 2 &amp; 3</span>
        <h2>6 态有限状态机（FSM）与认知心理学底层逻辑</h2>
      </div>
      <div class="teardown-grid-2" style="margin-bottom:14px;">
        <div class="insight-box">
          <h4>为什么收藏赞比高达 93%？（过程透明效应）</h4>
          <p>哈佛商学院研究（Operational Transparency）表明：当用户看到系统在“具体做什么”而非盯着转圈菊花时，感知等待时间显著缩短，对结果的信任度显著上升。</p>
        </div>
        <div class="insight-box">
          <h4>2.8s「限流自愈」为什么是全片点睛之笔？</h4>
          <p>把短暂 <code>! Rate limited, retrying</code> 优雅地消化为 <code>Retried after rate limit</code>，传递出“系统具备真实工程韧性”的信号，远远强过假装完美的纯顺风动画。</p>
        </div>
      </div>
      <table class="data-table">
        <thead>
          <tr><th>FSM 状态</th><th>触发条件</th><th>视觉表现</th><th>允许的用户交互</th></tr>
        </thead>
        <tbody>
          ${TEARDOWN_DATA.fsmStates
            .map(
              (s) => `
              <tr>
                <td class="mono-val"><strong>${s.name}</strong></td>
                <td>${s.trigger}</td>
                <td>${formatInlineCode(s.ui)}</td>
                <td>${formatInlineCode(s.userAction)}</td>
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>
    </article>

    <article class="layer-card">
      <div class="layer-head">
        <span class="layer-num">LAYER 4</span>
        <h2>生产工程排雷（为什么不能“直接抄作业”？）与可复制代码原语</h2>
      </div>
      <div class="teardown-grid-3" style="margin-bottom:16px;">
        ${TEARDOWN_DATA.productionBugs
          .map(
            (b) => `
            <div class="insight-box bug">
              <h4>${b.title}</h4>
              <p style="margin-bottom:6px;"><strong>真实证据：</strong>${b.evidence}</p>
              <p>${b.why}</p>
              <div class="fix-note">✅ 升级解法：${b.fix}</div>
            </div>
          `
          )
          .join('')}
      </div>

      <div class="teardown-grid-3">
        ${TEARDOWN_DATA.codeSnippets
          .map(
            (c, idx) => `
            <div class="code-block-wrap">
              <div class="code-block-bar">
                <span>${c.filename}</span>
                <button class="copy-mini-btn" data-copy-code="${idx}" type="button">Copy</button>
              </div>
              <pre><code>${escapeHtml(c.code)}</code></pre>
            </div>
          `
          )
          .join('')}
      </div>
    </article>

    <article class="layer-card">
      <div class="layer-head">
        <span class="layer-num">LAYER 5</span>
        <h2>抽象 UX 原语与跨场景举一反三公式</h2>
      </div>
      <div class="insight-box" style="background:#f8fbff;border-color:rgba(37,99,235,0.2);">
        <h4 style="color:#1d4ed8;">抽象公式：Parallel Fan-Out → Scannable Micro-Telemetry &amp; Self-Healing → Collapsible Convergence</h4>
        <p>只要一个 AI 任务同时满足「耗时 &gt; 5 秒」+「可拆为 2 个以上独立子步骤」+「需要让用户信任最终结论」，都可以直接套用该原语。点击顶部 <strong>03 · 举一反三（3 原型）</strong> 立即在线体验我们在 AI 代码审查、商业尽调冲突裁决、12-Agent 集群调度上的 3 个落地升级版。</p>
      </div>
    </article>
  `;

  container.querySelectorAll('[data-copy-code]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.copyCode);
      copyText(TEARDOWN_DATA.codeSnippets[idx].code, `已复制 ${TEARDOWN_DATA.codeSnippets[idx].filename}`);
    });
  });
}

/* ==================== Render Tab 4: Strategy & Distribution ==================== */
async function renderDistributionTab() {
  const container = document.getElementById('dist-content');
  let seeds = null;
  try {
    const res = await fetch('./data/seed-sources.json');
    if (res.ok) seeds = await res.json();
  } catch {
    seeds = null;
  }

  const primaryTweet = DISTRIBUTION_PACK.tweets[0].text;
  const quoteIntentUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(primaryTweet)}&url=${encodeURIComponent(LIVE_URLS.quotedTweet)}`;

  container.innerHTML = `
    <article class="layer-card">
      <div class="layer-head">
        <span class="layer-num">VS BENCHMARK</span>
        <h2>降维打击对比：@guanmo_ai 单句转发 vs 本实验室完整交付</h2>
      </div>
      <table class="data-table">
        <thead>
          <tr><th style="width:130px;">评估维度</th><th>@guanmo_ai 原版打法</th><th style="color:#047857;">AI UX Lab 升级版打法</th></tr>
        </thead>
        <tbody>
          ${DISTRIBUTION_PACK.comparisonRows
            .map(
              (r) => `
              <tr>
                <td><strong>${r.dim}</strong></td>
                <td style="color:#64748b;">${r.guanmo}</td>
                <td style="color:#0f172a;font-weight:500;">${r.ours}</td>
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>
    </article>

    <article class="layer-card">
      <div class="layer-head">
        <span class="layer-num">SAFE X LAUNCHPAD</span>
        <h2>防风控一键转发发射台（官方 Web Intent + 主推零外链 + 原生 MP4）</h2>
      </div>

      <div class="launchpad-banner">
        <div>
          <h3>🚀 零风控 1-Click 引用转发（@Gmine_Real 专用）</h3>
          <p>走 X 官方 <code>/intent/tweet</code> 入口唤起引用转发（不触碰 DOM 注入），主推零外链防限流，拖入已自动录制的 <code>${LIVE_URLS.demoVideoPath}</code> 即可点发布。</p>
        </div>
        <div class="launchpad-actions">
          <a class="launch-cta" href="${quoteIntentUrl}" target="_blank" rel="noreferrer">𝕏 打开官方引用转发框</a>
          <a class="launch-cta secondary" href="${LIVE_URLS.liveLab}" target="_blank" rel="noreferrer">🌐 公网实验室链接</a>
          <a class="launch-cta secondary" href="${LIVE_URLS.githubRepo}" target="_blank" rel="noreferrer">📦 GitHub 仓库</a>
        </div>
      </div>

      <div class="insight-box" style="margin-bottom:14px;background:#ecfdf5;border-color:rgba(16,185,129,0.25);">
        <h4 style="color:#047857;">🛡️ 2026 社区防风控发布铁律（已内置到本工作流）</h4>
        <ul class="extrap-bullet-list" style="margin-top:6px;">
          ${DISTRIBUTION_PACK.antiRiskRules.map((r) => `<li>${r}</li>`).join('')}
        </ul>
      </div>

      <div class="insight-box" style="margin-bottom:14px;background:#fffbeb;border-color:rgba(217,119,6,0.22);">
        <h4>🎬 已自动录制的 19 秒高清对比视频分镜（<code>${LIVE_URLS.demoVideoPath}</code>）</h4>
        <ul class="extrap-bullet-list" style="margin-top:6px;">
          ${DISTRIBUTION_PACK.shotList.map((s) => `<li>${s}</li>`).join('')}
        </ul>
      </div>

      ${DISTRIBUTION_PACK.tweets
        .map(
          (tw, idx) => `
          <div class="thread-box">
            <div class="thread-box-head">
              <span>${tw.label}</span>
              <button class="copy-dark-btn" data-copy-tweet="${idx}" type="button">复制本条推文</button>
            </div>
            <p class="thread-text">${escapeHtml(tw.text)}</p>
          </div>
        `
        )
        .join('')}
    </article>

    ${
      seeds
        ? `
      <article class="layer-card">
        <div class="layer-head">
          <span class="layer-num">SEED RADAR</span>
          <h2>高纯度种子信息源（Tier 1 创作者 &amp; Tier 3 X 高级搜索公式）</h2>
        </div>

        <div class="seed-grid" style="margin-bottom:16px;">
          ${seeds.tier1_creators
            .map(
              (c) => `
              <div class="seed-card">
                <div class="seed-card-top">
                  <a href="${c.profileUrl}" target="_blank" rel="noreferrer">${c.handle} · ${c.name}</a>
                  <span>${c.affiliation}</span>
                </div>
                <p>${c.whyFollow}</p>
              </div>
            `
            )
            .join('')}
        </div>

        <h3 style="font-size:13.5px;margin:0 0 10px;">每日 5 分钟 X 高级搜索雷达指令（点击复制直接粘贴到 X 搜索框）</h3>
        ${seeds.tier3_x_search_queries
          .map(
            (q, idx) => `
            <div class="thread-box" style="margin-bottom:8px;">
              <div class="thread-box-head">
                <span>${q.label}</span>
                <button class="copy-dark-btn" data-copy-query="${idx}" type="button">复制搜索公式</button>
              </div>
              <code style="font-size:12px;color:#0f172a;word-break:break-all;">${escapeHtml(q.query)}</code>
            </div>
          `
          )
          .join('')}
      </article>
    `
        : ''
    }
  `;

  container.querySelectorAll('[data-copy-tweet]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.copyTweet);
      copyText(DISTRIBUTION_PACK.tweets[idx].text, '已复制推文内容');
    });
  });

  if (seeds) {
    container.querySelectorAll('[data-copy-query]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.copyQuery);
        copyText(seeds.tier3_x_search_queries[idx].query, '已复制 X 高级搜索指令');
      });
    });
  }
}

function formatInlineCode(str) {
  return escapeHtml(str).replace(/`([^`]+)`/g, '<code style="background:#f1f5f9;color:#0f172a;padding:1px 5px;border-radius:4px;font-size:11.5px;">$1</code>');
}

function escapeHtml(str) {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/* ==================== Wire Controls & Navigation ==================== */
function wireEvents() {
  // Top Studio Tabs
  const extrapCtrl = createExtrapolationsController(
    document.getElementById('extrap-canvas'),
    document.getElementById('extrap-notes'),
    showToast
  );
  let extrapMounted = false;

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach((b) => {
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

  // Extrapolation switcher
  document.querySelectorAll('.extrap-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.extrap-tab').forEach((b) => b.classList.toggle('active', b === btn));
      extrapCtrl.activate(btn.dataset.extrap);
    });
  });

  // Original vs Production-Fixed toggle
  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.dataset.mode;
      lab.mode = nextMode;
      document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b === btn));
      resetLab(true);
      showToast(
        nextMode === 'fixed'
          ? '已切至生产修复版：Stop 锚定在固定顶栏，漂移恒为 0px'
          : '已切至原版复现：注意观察底部 Stop 按钮随高度上下跳动'
      );
    });
  });

  // Stop / Reset buttons (both original footer & fixed header)
  const onStopOrReset = () => {
    const isDone = lab.t >= getTotalDuration() || lab.aborted;
    if (isDone) {
      resetLab(true);
    } else {
      lab.aborted = true;
      lab.running = false;
      els.ctrlPause.textContent = '▶ 继续';
      lab.lastRenderKey = '';
      renderLab();
      showToast('已触发 Stop 中止运行');
    }
  };
  els.btnFooter.addEventListener('click', onStopOrReset);
  els.btnAnchored.addEventListener('click', onStopOrReset);

  // Playback buttons
  document.getElementById('ctrl-replay').addEventListener('click', () => resetLab(true));
  els.ctrlPause.addEventListener('click', () => {
    if (lab.t >= getTotalDuration() || lab.aborted) {
      resetLab(true);
      return;
    }
    lab.running = !lab.running;
    els.ctrlPause.textContent = lab.running ? '⏸ 暂停' : '▶ 继续';
    renderLab();
  });

  document.getElementById('ctrl-step').addEventListener('click', () => {
    lab.running = false;
    lab.aborted = false;
    els.ctrlPause.textContent = '▶ 继续';
    const nextKf = KEYFRAMES.find((k) => k > lab.t + 0.08);
    lab.t = nextKf !== undefined ? Math.min(nextKf, getTotalDuration()) : 0;
    if (lab.t === 0) {
      lab.baselineStopTop = null;
      lab.maxDriftPx = 0;
    }
    lab.lastRenderKey = '';
    renderLab();
  });

  // Speed pills
  document.querySelectorAll('#speed-pills .pill-choice').forEach((btn) => {
    btn.addEventListener('click', () => {
      lab.speed = Number(btn.dataset.speed);
      document.querySelectorAll('#speed-pills .pill-choice').forEach((b) => b.classList.toggle('active', b === btn));
      document.getElementById('speed-display').textContent = `${lab.speed.toFixed(1)}x`;
    });
  });

  // X-Ray & Rate-limit toggles
  document.getElementById('toggle-xray').addEventListener('change', (e) => {
    lab.xrayEnabled = e.target.checked;
    renderLab();
  });

  document.getElementById('toggle-ratelimit').addEventListener('change', (e) => {
    lab.rateLimitEnabled = e.target.checked;
    resetLab(true);
  });

  // Physics sliders
  document.getElementById('slider-stagger').addEventListener('input', (e) => {
    lab.staggerMs = Number(e.target.value);
    document.getElementById('val-stagger').textContent = `${lab.staggerMs} ms`;
    document.documentElement.style.setProperty('--stagger-ms', `${lab.staggerMs}ms`);
  });

  document.getElementById('slider-collapse').addEventListener('input', (e) => {
    lab.collapseMs = Number(e.target.value);
    document.getElementById('val-collapse').textContent = `${lab.collapseMs} ms`;
    document.documentElement.style.setProperty('--collapse-ms', `${lab.collapseMs}ms`);
  });
}

/* ==================== Auto-Director Studio Demo Mode (?demo=1) ==================== */
function initDemoDirector() {
  const params = new URLSearchParams(location.search);
  if (params.get('demo') !== '1') return;

  document.body.classList.add('demo-mode');

  const cursor = document.createElement('div');
  cursor.className = 'demo-cursor';
  document.body.appendChild(cursor);

  const subBar = document.createElement('div');
  subBar.className = 'demo-subtitle-bar';
  subBar.innerHTML = `<span class="sub-pill">01 / 05</span><span class="sub-text">原版复现：注意底部 Stop 按钮随高度上下乱跳</span>`;
  document.body.appendChild(subBar);

  const setCaption = (pill, text) => {
    subBar.innerHTML = `<span class="sub-pill">${pill}</span><span class="sub-text">${text}</span>`;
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

  const clickWithCursor = async (el, postMs = 260) => {
    if (!el) return;
    await moveCursorTo(el, 380);
    cursor.classList.add('clicking');
    await wait(110);
    el.click();
    cursor.classList.remove('clicking');
    await wait(postMs);
  };

  window.__playDemoDirector = async () => {
    // Ensure clean start in Original Mode at 2.0x
    lab.mode = 'original';
    lab.speed = 2.0;
    lab.xrayEnabled = false;
    lab.rateLimitEnabled = true;
    document.querySelectorAll('#speed-pills .pill-choice').forEach((b) => {
      b.classList.toggle('active', b.dataset.speed === '2');
    });
    document.getElementById('speed-display').textContent = '2.0x';
    document.getElementById('toggle-xray').checked = false;
    document.querySelectorAll('[data-mode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === 'original');
    });
    document.querySelector('[data-tab="lab"]').click();
    resetLab(true);

    // Scene 1 (0s - 4.8s): Original mode - cursor chases the jumping Stop button!
    setCaption('01 / 05 · 踩坑实测', '原版复现：注意底部 Stop 按钮随高度剧烈跳动（峰值漂移 +380px+）');
    await wait(650);
    await moveCursorTo(els.btnFooter, 550);
    await wait(700);
    await moveCursorTo(els.btnFooter, 500);
    await wait(900);
    await moveCursorTo(els.btnFooter, 550);
    await wait(850);

    // Scene 2 (4.8s - 10.2s): Production Fix + X-Ray + Click to expand sources
    setCaption('02 / 05 · 生产修复版', 'Stop 锚定顶栏 0px 零漂移 · 开启 X-Ray 透视 · 点击分支展开真实溯源');
    await clickWithCursor(document.getElementById('btn-mode-fixed'), 260);
    await clickWithCursor(document.getElementById('toggle-xray'), 260);
    await moveCursorTo(els.btnAnchored, 550);
    // Wait until completion (at 2.0x, 11.9s takes ~5.95s; wait ~4.6s more)
    await wait(4400);
    const doneBranch = document.querySelector('.branch-item.done');
    if (doneBranch) {
      await clickWithCursor(doneBranch, 1100);
    }

    // Scene 3 (10.2s - 14.2s): Extrapolation A - PR Parallel Guard inline patch
    setCaption('03 / 05 · 举一反三 A', 'AI 代码审查局部阻断 → 内联一键 Apply Patch 仅热重跑安全单分支');
    await clickWithCursor(document.querySelector('[data-tab="extrapolations"]'), 1950);
    const patchBtn = document.getElementById('va-apply-fix');
    if (patchBtn) {
      await clickWithCursor(patchBtn, 1650);
    }

    // Scene 4 (14.2s - 17.5s): Extrapolation B - Conflict-Aware Due Diligence
    setCaption('04 / 05 · 举一反三 B', '多源结论打架（99.99% SLA vs 3 次宕机）→ 证据对质实时切换裁决权重');
    await clickWithCursor(document.querySelector('[data-extrap="due-diligence"]'), 1750);
    const balancedBtn = document.querySelector('[data-policy="balanced"]');
    if (balancedBtn) await clickWithCursor(balancedBtn, 750);
    const conservBtn = document.querySelector('[data-policy="conservative"]');
    if (conservBtn) await clickWithCursor(conservBtn, 800);

    // Scene 5 (17.5s - 20.5s): Extrapolation C - 12-Agent Bounded Swarm Rail
    setCaption('05 / 05 · 举一反三 C', '12-Agent 高并发调度 → 12 格点阵矩阵 + 锁定 3 焦点槽，永不爆高度');
    await clickWithCursor(document.querySelector('[data-extrap="swarm-12"]'), 1100);
    const cellA05 = document.querySelector('[data-cell="4"]');
    if (cellA05) await clickWithCursor(cellA05, 1300);

    return 'DEMO_DIRECTOR_FINISHED';
  };
}

/* ==================== Boot ==================== */
wireEvents();
renderTeardownTab();
renderDistributionTab();
resetLab(true);
initDemoDirector();
requestAnimationFrame(tickFrame);
