/* ==========================================================================
   3 Interactive Cross-Domain Extrapolation Prototypes (Apple Minimal Stage)
   ========================================================================== */

const CHECK_SVG = `<svg width="10" height="10" viewBox="0 0 12 12" fill="none"><path d="M2.5 6.3 4.8 8.6 9.5 3.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export function createExtrapolationsController(canvasEl, captionEl, taglineEl, showToast) {
  let activeKey = 'code-review';
  let activeCleanup = null;

  const META = {
    'code-review': {
      tagline: '解决单分支失败阻断：保留已通过的 3 路缓存，内联一键热修复仅重跑安全分支',
      caption: '在真实 AI Coding / CI 场景里，安全漏洞必须暂停等待确认，但不能让其他通过的检查白跑。点击分支里的 Apply AI Patch 体验局部热重跑。',
    },
    'due-diligence': {
      tagline: '解决多 Agent 结论打架：显性暴露证据冲突，让用户在收敛卡中直接切换权重',
      caption: '当官方文档（99.99% SLA）与社区实测（3 次宕机）正面冲突时，直接弹出证据对质卡，点击下方两个权重按钮观察结论与置信度实时重算。',
    },
    'swarm-12': {
      tagline: '解决高并发高度爆炸：12 格微热力矩阵总览 + 锁定最多 3 条焦点槽，总高度稳态定格',
      caption: '并发从 3 扩到 12 时不再无限拉长页面。点击上方矩阵里的任意编号（如 A05）可立即钉选到焦点槽查看细节，顶栏控制按钮全程 0px 零漂移。',
    },
  };

  function updateCopy(key) {
    taglineEl.textContent = META[key].tagline;
    captionEl.textContent = META[key].caption;
  }

  /* -------------------- VARIANT A: PR PARALLEL GUARD -------------------- */
  function mountCodeReview() {
    let timers = [];
    const clearAll = () => {
      timers.forEach((id) => clearTimeout(id));
      timers = [];
    };

    const state = {
      status: 'running',
      branches: [
        { id: 'ts', title: 'TypeScript strict typecheck', status: 'running', time: '0.4s', step: 'Checking 48 files across /src...', summary: '0 type errors (48 files)' },
        { id: 'sec', title: 'Security & SQLi audit', status: 'running', time: '0.4s', step: 'Scanning query builders & auth...', summary: 'Parameterized query patched · 0 vulns' },
        { id: 'perf', title: 'Bundle size & render perf', status: 'running', time: '0.4s', step: 'Analyzing diff chunk delta...', summary: '+1.4 KB gzipped (within budget)' },
        { id: 'test', title: 'Unit & integration suite', status: 'running', time: '0.4s', step: 'Running 126 affected specs...', summary: '126 / 126 specs passed' },
      ],
    };

    function render() {
      const pill = {
        running: { bg: '', text: '4 checks running', dot: '' },
        blocked: { bg: 'background:rgba(255,59,48,0.1);color:#c81e1e;', text: '1 critical block', dot: 'background:#ff3b30;' },
        rerunning: { bg: '', text: 'Re-running Security', dot: '' },
        merged: { bg: 'background:rgba(52,199,89,0.12);color:#15803d;', text: 'Ready to merge', dot: 'background:#34c759;animation:none;' },
      }[state.status];

      canvasEl.innerHTML = `
        <div class="run-outer-card">
          <div class="run-header">
            <div class="run-header-left">
              <div class="run-app-icon">
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                  <path d="M4.5 3.5v9M4.5 5.5c0 2 2 2.5 4 2.5h2a1.5 1.5 0 0 1 1.5 1.5v3" stroke="white" stroke-width="1.4" stroke-linecap="round"/>
                  <circle cx="4.5" cy="3.5" r="1.4" fill="white"/>
                  <circle cx="12" cy="12.5" r="1.4" fill="#60a5fa"/>
                </svg>
              </div>
              <div>
                <div class="run-title">PR #418 Parallel Guard</div>
                <div class="run-subtitle">4 checks · incremental retry</div>
              </div>
            </div>
            <div class="run-header-right">
              <div class="status-pill" style="${pill.bg}">
                <span class="status-dot" style="${pill.dot}"></span>
                <span>${pill.text}</span>
              </div>
              <button class="run-action-btn" id="va-replay" type="button">Replay</button>
            </div>
          </div>

          <div class="run-inner-card">
            <div class="query-row">
              <span class="query-bullet">•</span>
              <span>feat(orders): add batch export endpoint for enterprise CSV</span>
            </div>

            <div class="branch-tree" style="margin-top:4px;">
              ${state.branches
                .map((b) => {
                  const icon =
                    b.status === 'done'
                      ? `<span class="check-circle">${CHECK_SVG}</span>`
                      : b.status === 'blocked'
                      ? `<span class="check-circle" style="background:#ff3b30;font-weight:700;font-size:11px;">!</span>`
                      : `<span class="ring-spinner"></span>`;
                  return `
                    <div class="branch-item ${b.status === 'done' ? 'done' : ''}">
                      <div class="branch-head">
                        <div class="branch-title-wrap">
                          <span class="step-icon-slot">${icon}</span>
                          <span class="branch-title">${b.title}</span>
                        </div>
                        <span class="branch-timer">${b.time}</span>
                      </div>
                      ${
                        b.status === 'running'
                          ? `<div class="branch-substeps"><div class="substep-line">${b.step}</div><div class="shimmer-bar"></div></div>`
                          : b.status === 'done'
                          ? `<div class="branch-summary">✓ ${b.summary}</div>`
                          : `
                            <div class="inline-patch-box">
                              <div class="inline-patch-title">⚠ SQL injection risk in <code>/api/orders.ts:42</code></div>
                              <div class="inline-patch-diff">
                                <span class="diff-del">- db.query(\`SELECT * FROM orders WHERE org = '\${orgId}'\`)</span>
                                <span class="diff-add">+ db.query('SELECT * FROM orders WHERE org = $1', [orgId])</span>
                              </div>
                              <button class="inline-action-btn" id="va-apply-fix" type="button">Apply AI Patch &amp; Re-run Security Only</button>
                            </div>
                          `
                      }
                    </div>
                  `;
                })
                .join('')}
            </div>

            ${
              state.status === 'merged'
                ? `
                  <div class="answer-section">
                    <div class="answer-header-row">
                      <span class="check-circle">${CHECK_SVG}</span>
                      <span>Ready to Merge · 3/4 checks reused from cache</span>
                    </div>
                  </div>
                `
                : ''
            }
          </div>

          <div class="run-footer">
            <div class="footer-metrics">
              <span>Cached <strong>${state.status === 'merged' ? '3/4' : '0/4'}</strong></span>
              <span class="f-sep">·</span>
              <span>Stop Drift <strong>0 px</strong></span>
            </div>
          </div>
        </div>
      `;

      canvasEl.querySelector('#va-replay')?.addEventListener('click', startSequence);
      canvasEl.querySelector('#va-apply-fix')?.addEventListener('click', applyPatch);
    }

    function applyPatch() {
      clearAll();
      state.status = 'rerunning';
      state.branches[1].status = 'running';
      state.branches[1].step = 'Applying parameterized patch & re-scanning AST...';
      state.branches[1].time = '0.6s';
      render();
      showToast('仅热重跑 Security 单分支');

      timers.push(
        setTimeout(() => {
          state.branches[1].time = '1.6s';
          state.branches[1].status = 'done';
          state.status = 'merged';
          render();
        }, 1150)
      );
    }

    function startSequence() {
      clearAll();
      state.status = 'running';
      state.branches.forEach((b) => { b.status = 'running'; b.time = '0.4s'; });
      state.branches[1].step = 'Scanning query builders & auth...';
      render();

      timers.push(setTimeout(() => { state.branches[0].status = 'done'; state.branches[0].time = '1.8s'; render(); }, 600));
      timers.push(setTimeout(() => { state.branches[2].status = 'done'; state.branches[2].time = '2.1s'; render(); }, 950));
      timers.push(setTimeout(() => { state.branches[3].status = 'done'; state.branches[3].time = '2.9s'; render(); }, 1350));
      timers.push(setTimeout(() => { state.branches[1].status = 'blocked'; state.branches[1].time = '3.2s'; state.status = 'blocked'; render(); }, 1700));
    }

    startSequence();
    return clearAll;
  }

  /* -------------------- VARIANT B: CONFLICT-AWARE DUE DILIGENCE -------------------- */
  function mountDueDiligence() {
    let timers = [];
    const clearAll = () => {
      timers.forEach((id) => clearTimeout(id));
      timers = [];
    };

    const state = {
      phase: 'running',
      policy: 'conservative',
      branches: [
        { id: 'sla', title: 'Official Docs & SLA Terms', status: 'running', time: '0.4s', summary: 'Vendor claims 99.99% multi-region SLA' },
        { id: 'price', title: 'Pricing & Lock-in Audit', status: 'running', time: '0.4s', summary: '$4,200/mo · 12-month discount available' },
        { id: 'ops', title: 'Community Postmortems & Status', status: 'running', time: '0.4s', summary: '⚠ 3 multi-hour regional outages in 2026 H2' },
      ],
    };

    function render() {
      const verdict =
        state.policy === 'conservative'
          ? { confidence: '89%', headline: '暂缓全量迁移：先做双活灰度，合同追加宕机赔付条款' }
          : { confidence: '68%', headline: '有条件采用：锁定 12 个月折扣 + 自建跨区只读灾备' };

      canvasEl.innerHTML = `
        <div class="run-outer-card">
          <div class="run-header">
            <div class="run-header-left">
              <div class="run-app-icon">
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                  <path d="M8 2.5v11M3 6h10M4.5 6 3 10.5h3L4.5 6Zm7 0L10 10.5h3L11.5 6Z" stroke="white" stroke-width="1.25" stroke-linejoin="round"/>
                </svg>
              </div>
              <div>
                <div class="run-title">Due Diligence Run</div>
                <div class="run-subtitle">3 agents · conflict-aware</div>
              </div>
            </div>
            <div class="run-header-right">
              <div class="status-pill" style="${state.phase === 'conflict' ? 'background:rgba(255,159,10,0.14);color:#b45309;' : ''}">
                <span class="status-dot" style="${state.phase === 'conflict' ? 'background:#d97706;animation:none;' : ''}"></span>
                <span>${state.phase === 'conflict' ? '1 conflict' : '3 verifying'}</span>
              </div>
              <button class="run-action-btn" id="vb-replay" type="button">Replay</button>
            </div>
          </div>

          <div class="run-inner-card">
            <div class="query-row">
              <span class="query-bullet">•</span>
              <span>Should we adopt CloudDB Pro for our 2027 payments core?</span>
            </div>

            <div class="branch-tree" style="margin-top:4px;">
              ${state.branches
                .map((b) => {
                  const isWarn = b.id === 'ops' && b.status === 'done';
                  const icon =
                    b.status === 'done'
                      ? `<span class="check-circle" style="${isWarn ? 'background:#d97706;' : ''}">${isWarn ? '!' : CHECK_SVG}</span>`
                      : `<span class="ring-spinner"></span>`;
                  return `
                    <div class="branch-item ${b.status === 'done' ? 'done' : ''}">
                      <div class="branch-head">
                        <div class="branch-title-wrap">
                          <span class="step-icon-slot">${icon}</span>
                          <span class="branch-title">${b.title}</span>
                        </div>
                        <span class="branch-timer">${b.time}</span>
                      </div>
                      ${
                        b.status === 'running'
                          ? `<div class="branch-substeps"><div class="shimmer-bar"></div></div>`
                          : `<div class="branch-summary" style="${isWarn ? 'color:#b45309;' : ''}">${b.summary}</div>`
                      }
                    </div>
                  `;
                })
                .join('')}
            </div>

            ${
              state.phase === 'conflict'
                ? `
                  <div class="conflict-card">
                    <div class="conflict-head">
                      <span>⚠ 证据冲突（Branch 1 vs Branch 3）</span>
                      <span class="mono">Confidence ${verdict.confidence}</span>
                    </div>
                    <div class="conflict-cols">
                      <div class="conflict-side">
                        <strong>官方 SLA</strong>
                        宣称 99.99% 可用性与零停机切换
                      </div>
                      <div class="conflict-side">
                        <strong>社区故障记录</strong>
                        近半年 3 次跨区宕机（最长 2.4h）
                      </div>
                    </div>
                    <div class="weight-pills">
                      <button class="weight-btn ${state.policy === 'conservative' ? 'active' : ''}" data-policy="conservative" type="button">优先采信实测宕机</button>
                      <button class="weight-btn ${state.policy === 'balanced' ? 'active' : ''}" data-policy="balanced" type="button">平衡价格与赔付条款</button>
                    </div>
                  </div>
                  <div class="answer-section">
                    <div class="answer-header-row">
                      <span class="check-circle" style="background:#0071e3;">⚖</span>
                      <span>${verdict.headline}</span>
                    </div>
                  </div>
                `
                : ''
            }
          </div>

          <div class="run-footer">
            <div class="footer-metrics">
              <span>Conflicts <strong>${state.phase === 'conflict' ? '1' : '0'}</strong></span>
              <span class="f-sep">·</span>
              <span>Sources <strong>19</strong></span>
            </div>
          </div>
        </div>
      `;

      canvasEl.querySelector('#vb-replay')?.addEventListener('click', startSequence);
      canvasEl.querySelectorAll('[data-policy]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.policy = btn.dataset.policy;
          render();
          showToast('已按新权重重算置信度');
        });
      });
    }

    function startSequence() {
      clearAll();
      state.phase = 'running';
      state.branches.forEach((b) => { b.status = 'running'; b.time = '0.4s'; });
      render();

      timers.push(setTimeout(() => { state.branches[0].status = 'done'; state.branches[0].time = '2.4s'; render(); }, 600));
      timers.push(setTimeout(() => { state.branches[1].status = 'done'; state.branches[1].time = '3.1s'; render(); }, 1000));
      timers.push(setTimeout(() => { state.branches[2].status = 'done'; state.branches[2].time = '4.2s'; state.phase = 'conflict'; render(); }, 1450));
    }

    startSequence();
    return clearAll;
  }

  /* -------------------- VARIANT C: 12-AGENT SWARM RAIL -------------------- */
  function mountSwarm12() {
    let intervalId = null;
    const stopLoop = () => {
      if (intervalId) clearInterval(intervalId);
      intervalId = null;
    };

    const LABELS = [
      'US Pricing', 'EU GDPR', 'JP Reviews', 'KR Bench',
      'GitHub Issues', 'SEC Filings', 'Latency Probe', 'SDK Docs',
      'Changelog', 'Discord Pulse', 'SOC2 Audit', 'Competitors',
    ];

    let paused = false;
    let pinnedIndex = null;
    let tick = 0;
    let agents = [];

    function initAgents() {
      tick = 0;
      paused = false;
      pinnedIndex = null;
      agents = LABELS.map((name, i) => ({
        id: `A${String(i + 1).padStart(2, '0')}`,
        name,
        status: i < 4 ? 'running' : 'queued',
        progress: i < 4 ? 14 : 0,
        speed: 9 + ((i * 7) % 11),
        willRetry: i === 5,
        retried: false,
        step: i < 4 ? `Fetching ${name.toLowerCase()}...` : 'Queued for worker slot',
      }));
    }

    function render() {
      const doneCount = agents.filter((a) => a.status === 'done').length;
      const runCount = agents.filter((a) => a.status === 'running' || a.status === 'retrying').length;

      const spotlight = [];
      if (pinnedIndex !== null) spotlight.push(agents[pinnedIndex]);
      for (const a of agents) {
        if (spotlight.length >= 3) break;
        if (a !== agents[pinnedIndex] && (a.status === 'retrying' || a.status === 'running')) spotlight.push(a);
      }
      if (spotlight.length < 3) {
        for (const a of agents) {
          if (spotlight.length >= 3) break;
          if (!spotlight.includes(a) && a.status === 'done') spotlight.push(a);
        }
      }

      canvasEl.innerHTML = `
        <div class="run-outer-card">
          <div class="run-header">
            <div class="run-header-left">
              <div class="run-app-icon">
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                  <circle cx="4" cy="4" r="1.6" fill="white"/><circle cx="12" cy="4" r="1.6" fill="#60a5fa"/>
                  <circle cx="4" cy="12" r="1.6" fill="#34c759"/><circle cx="12" cy="12" r="1.6" fill="white"/>
                </svg>
              </div>
              <div>
                <div class="run-title">12-Agent Audit Swarm</div>
                <div class="run-subtitle">Bounded height · max 3 spotlight</div>
              </div>
            </div>
            <div class="run-header-right">
              <div class="status-pill" style="${doneCount === 12 ? 'background:rgba(52,199,89,0.12);color:#15803d;' : ''}">
                <span class="status-dot" style="${doneCount === 12 || paused ? 'animation:none;' : ''}"></span>
                <span>${doneCount === 12 ? '12/12 Done' : paused ? 'Paused' : `${runCount} active`}</span>
              </div>
              <button class="run-action-btn" id="vc-pause" type="button">${doneCount === 12 ? 'Reset' : paused ? 'Resume' : 'Pause'}</button>
            </div>
          </div>

          <div class="run-inner-card">
            <div class="swarm-label">
              <span>点击任意节点钉选</span>
              <span class="mono">${doneCount} / 12</span>
            </div>

            <div class="swarm-matrix">
              ${agents
                .map(
                  (a, idx) => `
                  <button class="swarm-cell ${a.status} ${pinnedIndex === idx ? 'pinned' : ''}" data-cell="${idx}" type="button" title="${a.id} · ${a.name}">${a.id}</button>
                `
                )
                .join('')}
            </div>

            <div class="swarm-label" style="margin-top:8px;">
              <span>Active Spotlight（最多 3 槽）</span>
              <span class="mono">${pinnedIndex !== null ? `Pinned ${agents[pinnedIndex].id}` : 'Auto'}</span>
            </div>

            <div class="branch-tree" style="margin-top:4px;padding-left:18px;">
              ${spotlight
                .map((a) => {
                  const icon =
                    a.status === 'done'
                      ? `<span class="check-circle">${CHECK_SVG}</span>`
                      : a.status === 'retrying'
                      ? `<span class="check-circle" style="background:#ff3b30;font-size:10px;">!</span>`
                      : `<span class="ring-spinner"></span>`;
                  return `
                    <div class="branch-item ${a.status === 'done' ? 'done' : ''}">
                      <div class="branch-head">
                        <div class="branch-title-wrap">
                          <span class="step-icon-slot">${icon}</span>
                          <span class="branch-title"><code style="font-size:11px;margin-right:6px;color:#0071e3;">${a.id}</code>${a.name}</span>
                        </div>
                        <span class="branch-timer">${Math.min(100, Math.round(a.progress))}%</span>
                      </div>
                      <div class="branch-substeps" style="padding-top:3px;">
                        <div class="substep-line ${a.status === 'retrying' ? 'error' : ''}">${a.step}</div>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>

          <div class="run-footer">
            <div class="footer-metrics">
              <span>Agents <strong>12</strong></span>
              <span class="f-sep">·</span>
              <span>Height <strong>Bounded</strong></span>
            </div>
          </div>
        </div>
      `;

      canvasEl.querySelector('#vc-pause')?.addEventListener('click', () => {
        if (doneCount === 12) startLoop();
        else { paused = !paused; render(); }
      });

      canvasEl.querySelectorAll('[data-cell]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.cell);
          pinnedIndex = pinnedIndex === idx ? null : idx;
          render();
        });
      });
    }

    function stepSwarm() {
      if (paused) return;
      tick += 1;
      const activeNow = agents.filter((a) => a.status === 'running' || a.status === 'retrying').length;
      if (activeNow < 4) {
        const nextQueued = agents.find((a) => a.status === 'queued');
        if (nextQueued) {
          nextQueued.status = 'running';
          nextQueued.step = `Scanning ${nextQueued.name.toLowerCase()}...`;
        }
      }

      for (const a of agents) {
        if (a.status === 'running') {
          a.progress += a.speed;
          if (a.willRetry && !a.retried && a.progress >= 45) {
            a.status = 'retrying';
            a.retried = true;
            a.step = '! Rate limited (429), retrying...';
          } else if (a.progress >= 100) {
            a.progress = 100;
            a.status = 'done';
            a.step = `✓ Verified ${a.name} & archived`;
          }
        } else if (a.status === 'retrying' && tick % 3 === 0) {
          a.status = 'running';
          a.step = 'Retried after 429 · resuming...';
        }
      }

      render();
      if (agents.every((a) => a.status === 'done')) stopLoop();
    }

    function startLoop() {
      stopLoop();
      initAgents();
      render();
      intervalId = setInterval(stepSwarm, 420);
    }

    startLoop();
    return stopLoop;
  }

  function activate(key) {
    if (activeCleanup) activeCleanup();
    activeKey = key;
    updateCopy(key);
    if (key === 'code-review') activeCleanup = mountCodeReview();
    else if (key === 'due-diligence') activeCleanup = mountDueDiligence();
    else if (key === 'swarm-12') activeCleanup = mountSwarm12();
  }

  return { activate, getActive: () => activeKey };
}
