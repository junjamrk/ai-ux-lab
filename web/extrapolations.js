/* ==========================================================================
   3 Interactive Cross-Domain Extrapolation Prototypes
   Each solves one concrete production failure mode of the original design.
   ========================================================================== */

const CHECK_SVG = `<svg width="10" height="10" viewBox="0 0 12 12" fill="none"><path d="M2.5 6.3 4.8 8.6 9.5 3.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export function createExtrapolationsController(canvasEl, notesEl, showToast) {
  let activeKey = 'code-review';
  let activeCleanup = null;

  const NOTES = {
    'code-review': {
      title: '变体 A · AI 代码审查与内联热修复（PR Parallel Guard）',
      solves: '攻克原版盲区：单分支失败阻断 + Human-in-the-Loop（人工介入局部重跑）',
      desc: '原版假设所有异常都能自动重试成功。在真实 AI Coding / CI 流程里，安全漏洞必须暂停等待开发者确认，但不能让已经通过的另外 3 个分支白跑。',
      bullets: [
        '<strong>固定顶栏安全区</strong>：沿用 0px 零漂移修复，关键状态与操作始终在顶栏对齐。',
        '<strong>精准局部阻断</strong>：Typecheck / Perf / Tests 完成后自动折叠绿勾并缓存，仅 Security 分支保持展开并高亮风险代码 Diff。',
        '<strong>内联热修复（Inline HITL）</strong>：点击分支内的 <code>Apply AI Patch &amp; Re-run</code> 后，<strong>仅重跑 Security 单分支</strong>，2 秒内收敛为 <code>Ready to Merge</code>。',
      ],
    },
    'due-diligence': {
      title: '变体 B · 商业尽调与多源冲突裁决（Conflict-Aware Research）',
      solves: '攻克原版盲区：多 Agent 结论互相矛盾时的“静默幻觉”',
      desc: '原版 3 个 Agent 完美指向同一款电动车。现实调研中，官方宣传文档与社区真实反馈经常打架——强行合成一段流畅回答反而最危险。',
      bullets: [
        '<strong>显性冲突检测</strong>：当 Branch 1（官网 SLA）与 Branch 3（故障记录）结论相悖时，收敛阶段自动弹出琥珀色 <code>⚠ Conflict Detected</code> 对质卡。',
        '<strong>人机协同权重裁决</strong>：用户无需重新发 Prompt，直接在卡片里切换采信偏好（保守采信实测宕机 vs 接受厂商赔付条款），结论与置信度实时重算。',
        '<strong>可审计证据链</strong>：所有分支保留原版最强的自动折叠降噪优势，同时支持点击核验原始口径。',
      ],
    },
    'swarm-12': {
      title: '变体 C · 12-Agent 集群调度视图（Clustered Swarm Rail）',
      solves: '攻克原版盲区：并发数从 3 扩到 12+ 时的“垂直高度爆炸”',
      desc: '当并行任务扩到 12 个时，直接套用原版竖排树会把页面撑到 2,000px 以上，彻底失去扫视感。这里升级为三层定高架构。',
      bullets: [
        '<strong>12 格实时微热力矩阵</strong>：顶部一眼总览全部 12 个 Agent 状态（排队/运行/限流重试/完成），点击任意编号可立刻锁定查看详情。',
        '<strong>活跃焦点槽（Bounded Max-3）</strong>：下方明细区最多只同时展开 3 条活跃或被钉选的 Agent，总卡片高度稳稳锁死在 ~420px。',
        '<strong>零漂移全局控制</strong>：<code>Pause All / Reset</code> 固定在顶栏右上角，即使 12 个 Agent 高速切换状态，按钮丝毫不动。',
      ],
    },
  };

  function renderNotes(key) {
    const n = NOTES[key];
    notesEl.innerHTML = `
      <span class="extrap-badge" style="display:inline-block;margin-bottom:6px;">${n.solves}</span>
      <h3>${n.title}</h3>
      <p>${n.desc}</p>
      <ul class="extrap-bullet-list">
        ${n.bullets.map((b) => `<li>${b}</li>`).join('')}
      </ul>
    `;
  }

  /* -------------------- VARIANT A: PR PARALLEL GUARD -------------------- */
  function mountCodeReview() {
    let timers = [];
    const clearAll = () => {
      timers.forEach((id) => clearTimeout(id));
      timers = [];
    };

    const state = {
      status: 'running', // running | blocked | rerunning | merged
      branches: [
        { id: 'ts', title: 'TypeScript strict typecheck', status: 'running', time: '0.0s', step: 'Checking 48 files across /src...', summary: '0 type errors (48 files)' },
        { id: 'sec', title: 'Security & SQLi audit', status: 'running', time: '0.0s', step: 'Scanning query builders & auth middleware...', summary: 'Patched parameterized query · 0 vulns' },
        { id: 'perf', title: 'Bundle size & render perf', status: 'running', time: '0.0s', step: 'Analyzing diff chunk delta...', summary: '+1.4 KB gzipped (within budget)' },
        { id: 'test', title: 'Unit & integration suite', status: 'running', time: '0.0s', step: 'Running 126 affected specs...', summary: '126 / 126 specs passed' },
      ],
    };

    function render() {
      const pillMap = {
        running: { cls: '', text: '4 checks running' },
        blocked: { cls: 'style="background:#fef2f2;color:#b91c1c;"', text: '1 critical block' },
        rerunning: { cls: '', text: 'Re-running Security' },
        merged: { cls: 'style="background:#ecfdf5;color:#047857;"', text: 'Ready to merge' },
      };
      const pill = pillMap[state.status];

      canvasEl.innerHTML = `
        <div class="run-outer-card fixed-mode">
          <div class="run-header">
            <div class="run-header-left">
              <div class="run-app-icon" style="background:#1e293b;">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M4.5 3.5v9M4.5 5.5c0 2 2 2.5 4 2.5h2a1.5 1.5 0 0 1 1.5 1.5v3" stroke="white" stroke-width="1.4" stroke-linecap="round"/>
                  <circle cx="4.5" cy="3.5" r="1.4" fill="white"/>
                  <circle cx="12" cy="12.5" r="1.4" fill="#38bdf8"/>
                </svg>
              </div>
              <div>
                <div class="run-title">PR #418 Parallel Guard</div>
                <div class="run-subtitle">4 checks · cached incremental retry</div>
              </div>
            </div>
            <div class="run-header-right">
              <div class="status-pill" ${pill.cls}>
                <span class="status-dot" style="${state.status === 'blocked' ? 'background:#dc2626;' : state.status === 'merged' ? 'background:#10b981;animation:none;' : ''}"></span>
                <span>${pill.text}</span>
              </div>
              <button class="run-action-btn anchored-btn" id="va-replay" type="button">Replay</button>
            </div>
          </div>

          <div class="run-inner-card">
            <div class="query-row">
              <span class="query-bullet">•</span>
              <span class="query-text">feat(orders): add batch export endpoint for enterprise CSV</span>
            </div>

            <div class="branch-tree" style="margin-top:4px;">
              ${state.branches
                .map((b) => {
                  const icon =
                    b.status === 'done'
                      ? `<span class="check-circle">${CHECK_SVG}</span>`
                      : b.status === 'blocked'
                      ? `<span class="check-circle" style="background:#dc2626;font-weight:700;font-size:11px;">!</span>`
                      : `<span class="ring-spinner"></span>`;
                  return `
                    <div class="branch-item ${b.status === 'done' ? 'done' : ''}">
                      <div class="branch-head">
                        <div class="branch-title-wrap">
                          <span class="step-icon-slot">${icon}</span>
                          <span class="branch-title">${b.title}</span>
                        </div>
                        <div class="branch-right">
                          <span class="branch-timer">${b.time}</span>
                        </div>
                      </div>
                      ${
                        b.status === 'running'
                          ? `<div class="branch-substeps"><div class="substep-line">${b.step}</div><div class="shimmer-bar"></div></div>`
                          : b.status === 'done'
                          ? `<div class="branch-summary">✓ ${b.summary}</div>`
                          : `
                            <div class="inline-patch-box">
                              <div class="inline-patch-title">⚠ Unsanitized string interpolation in <code>/api/orders.ts:42</code></div>
                              <div class="inline-patch-diff">
                                <span class="diff-del">- db.query(\`SELECT * FROM orders WHERE org = '\${orgId}'\`)</span>
                                <span class="diff-add">+ db.query('SELECT * FROM orders WHERE org = $1', [orgId])</span>
                              </div>
                              <button class="inline-action-btn" id="va-apply-fix" type="button">✨ Apply AI Patch &amp; Re-run Security Only</button>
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
                      <span class="answer-header-label">Ready to Merge · 3 branches reused from cache</span>
                    </div>
                    <div class="answer-body">
                      <div class="answer-point"><span class="point-num">✓</span><span>仅重跑了 Security 单分支（耗时 1.6s），节省了另外 3 条已通过检查的 9.4s 算力。</span></div>
                    </div>
                  </div>
                `
                : ''
            }
          </div>

          <div class="run-footer">
            <div class="footer-metrics">
              <span class="f-metric">Cached <strong>${state.status === 'merged' ? '3/4' : '0/4'}</strong></span>
              <span class="f-sep">|</span>
              <span class="f-metric">Mode <strong>Anchored Header (0px drift)</strong></span>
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
      showToast('已应用 AI 修复补丁，仅热重跑 Security 单分支');

      timers.push(
        setTimeout(() => {
          state.branches[1].time = '1.6s';
          state.branches[1].status = 'done';
          state.status = 'merged';
          render();
        }, 1250)
      );
    }

    function startSequence() {
      clearAll();
      state.status = 'running';
      state.branches[0] = { ...state.branches[0], status: 'running', time: '0.4s' };
      state.branches[1] = { ...state.branches[1], status: 'running', time: '0.4s', step: 'Scanning query builders & auth middleware...' };
      state.branches[2] = { ...state.branches[2], status: 'running', time: '0.4s' };
      state.branches[3] = { ...state.branches[3], status: 'running', time: '0.4s' };
      render();

      timers.push(setTimeout(() => { state.branches[0].status = 'done'; state.branches[0].time = '1.8s'; render(); }, 650));
      timers.push(setTimeout(() => { state.branches[2].status = 'done'; state.branches[2].time = '2.1s'; render(); }, 1050));
      timers.push(setTimeout(() => { state.branches[3].status = 'done'; state.branches[3].time = '2.9s'; render(); }, 1450));
      timers.push(setTimeout(() => { state.branches[1].status = 'blocked'; state.branches[1].time = '3.2s'; state.status = 'blocked'; render(); }, 1800));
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
      phase: 'running', // running | conflict
      policy: 'conservative', // conservative | balanced
      branches: [
        { id: 'sla', title: 'Official Docs & SLA Terms', status: 'running', time: '0.5s', summary: 'Vendor guarantees 99.99% multi-region SLA' },
        { id: 'price', title: 'Pricing & Lock-in Audit', status: 'running', time: '0.5s', summary: '$4,200/mo · 12-month egress discount available' },
        { id: 'ops', title: 'Community Postmortems & Status', status: 'running', time: '0.5s', summary: '⚠ 3 multi-hour regional outages in Q3–Q4 2026' },
      ],
    };

    function render() {
      const verdict =
        state.policy === 'conservative'
          ? {
              confidence: '89%',
              headline: '建议暂缓全量迁移：先做双活灰度，要求合同追加高额宕机违约金',
              detail: '优先采信真实运维事故记录（权重 75%），将“近期 3 次区域宕机”视为核心阻断项，避免只看宣传 SLA 踩坑。',
            }
          : {
              confidence: '68%',
              headline: '可有条件采用：锁定 12 个月价格折扣 + 启用自动跨区只读降级',
              detail: '在成本收益与 SLA 赔付条款间取折中（权重 50/50），但需自建本地灾备兜底。',
            };

      canvasEl.innerHTML = `
        <div class="run-outer-card fixed-mode">
          <div class="run-header">
            <div class="run-header-left">
              <div class="run-app-icon" style="background:#0f172a;">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M8 2.5v11M3 6h10M4.5 6 3 10.5h3L4.5 6Zm7 0L10 10.5h3L11.5 6Z" stroke="white" stroke-width="1.25" stroke-linejoin="round"/>
                </svg>
              </div>
              <div>
                <div class="run-title">Due Diligence Run</div>
                <div class="run-subtitle">3 agents · conflict-aware synthesis</div>
              </div>
            </div>
            <div class="run-header-right">
              <div class="status-pill" style="${state.phase === 'conflict' ? 'background:#fffbeb;color:#b45309;' : ''}">
                <span class="status-dot" style="${state.phase === 'conflict' ? 'background:#d97706;animation:none;' : ''}"></span>
                <span>${state.phase === 'conflict' ? '1 conflict flagged' : '3 verifying'}</span>
              </div>
              <button class="run-action-btn anchored-btn" id="vb-replay" type="button">Replay</button>
            </div>
          </div>

          <div class="run-inner-card">
            <div class="query-row">
              <span class="query-bullet">•</span>
              <span class="query-text">Should we adopt CloudDB Pro for our 2027 payments core?</span>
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
                      <span class="conflict-tag">⚠ Evidence Conflict Detected（Branch 1 vs Branch 3）</span>
                      <span class="mono-val" style="font-size:11.5px;color:#92400e;">Confidence ${verdict.confidence}</span>
                    </div>
                    <div class="conflict-cols">
                      <div class="conflict-side">
                        <strong>Claim A · Official SLA</strong>
                        宣称 99.99% 可用性与零停机自动切换（Marketing &amp; Docs）
                      </div>
                      <div class="conflict-side">
                        <strong>Evidence B · Status &amp; HN</strong>
                        2026 H2 实测 3 次跨区宕机（最长 2.4h，影响写入）
                      </div>
                    </div>
                    <div class="weight-pills">
                      <button class="weight-btn ${state.policy === 'conservative' ? 'active' : ''}" data-policy="conservative" type="button">
                        优先采信真实宕机记录（保守）
                      </button>
                      <button class="weight-btn ${state.policy === 'balanced' ? 'active' : ''}" data-policy="balanced" type="button">
                        平衡价格折扣与 SLA 赔付（折中）
                      </button>
                    </div>
                  </div>

                  <div class="answer-section">
                    <div class="answer-header-row">
                      <span class="check-circle" style="background:#2563eb;">⚖</span>
                      <span class="answer-header-label">Reconciled Recommendation</span>
                    </div>
                    <div class="answer-body">
                      <p class="answer-lead">${verdict.headline}</p>
                      <div class="answer-point"><span class="point-num">i</span><span>${verdict.detail}</span></div>
                    </div>
                  </div>
                `
                : ''
            }
          </div>

          <div class="run-footer">
            <div class="footer-metrics">
              <span class="f-metric">Conflicts <strong>${state.phase === 'conflict' ? '1 surfaced' : '0'}</strong></span>
              <span class="f-sep">|</span>
              <span class="f-metric">Sources <strong>19</strong></span>
            </div>
          </div>
        </div>
      `;

      canvasEl.querySelector('#vb-replay')?.addEventListener('click', startSequence);
      canvasEl.querySelectorAll('[data-policy]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.policy = btn.dataset.policy;
          render();
          showToast('已根据你的证据权重实时重算结论与置信度');
        });
      });
    }

    function startSequence() {
      clearAll();
      state.phase = 'running';
      state.branches.forEach((b) => { b.status = 'running'; b.time = '0.4s'; });
      render();

      timers.push(setTimeout(() => { state.branches[0].status = 'done'; state.branches[0].time = '2.4s'; render(); }, 650));
      timers.push(setTimeout(() => { state.branches[1].status = 'done'; state.branches[1].time = '3.1s'; render(); }, 1050));
      timers.push(setTimeout(() => { state.branches[2].status = 'done'; state.branches[2].time = '4.2s'; state.phase = 'conflict'; render(); }, 1550));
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
      'US Pricing', 'EU GDPR', 'JP Reviews', 'KR Benchmarks',
      'GitHub Issues', 'SEC Filings', 'Latency Probe', 'SDK Docs',
      'Changelog Diff', 'Discord Pulse', 'SOC2 Audit', 'Competitor Matrix',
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
        progress: i < 4 ? 12 : 0,
        speed: 8 + ((i * 7) % 11),
        willRetry: i === 5,
        retried: false,
        step: i < 4 ? `Fetching ${name.toLowerCase()} telemetry...` : 'Waiting for worker slot...',
      }));
    }

    function render() {
      const doneCount = agents.filter((a) => a.status === 'done').length;
      const runCount = agents.filter((a) => a.status === 'running' || a.status === 'retrying').length;

      // Pick max 3 spotlight lanes: pinned first, then retrying/running
      const spotlight = [];
      if (pinnedIndex !== null) spotlight.push(agents[pinnedIndex]);
      for (const a of agents) {
        if (spotlight.length >= 3) break;
        if (a !== agents[pinnedIndex] && (a.status === 'retrying' || a.status === 'running')) {
          spotlight.push(a);
        }
      }
      if (spotlight.length < 3) {
        for (const a of agents) {
          if (spotlight.length >= 3) break;
          if (!spotlight.includes(a) && a.status === 'done') spotlight.push(a);
        }
      }

      canvasEl.innerHTML = `
        <div class="run-outer-card fixed-mode">
          <div class="run-header">
            <div class="run-header-left">
              <div class="run-app-icon" style="background:#111827;">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <circle cx="4" cy="4" r="1.6" fill="white"/><circle cx="12" cy="4" r="1.6" fill="#38bdf8"/>
                  <circle cx="4" cy="12" r="1.6" fill="#10b981"/><circle cx="12" cy="12" r="1.6" fill="white"/>
                  <path d="M5.6 4h4.8M4 5.6v4.8M12 5.6v4.8M5.6 12h4.8" stroke="rgba(255,255,255,0.45)" stroke-width="1"/>
                </svg>
              </div>
              <div>
                <div class="run-title">12-Agent Global Audit Swarm</div>
                <div class="run-subtitle">Bounded height · max 3 spotlight lanes</div>
              </div>
            </div>
            <div class="run-header-right">
              <div class="status-pill" style="${doneCount === 12 ? 'background:#ecfdf5;color:#047857;' : ''}">
                <span class="status-dot" style="${doneCount === 12 || paused ? 'animation:none;' : ''}"></span>
                <span>${doneCount === 12 ? '12/12 Done' : paused ? 'Paused' : `${runCount} active · ${doneCount}/12`}</span>
              </div>
              <button class="run-action-btn anchored-btn" id="vc-pause" type="button">${doneCount === 12 ? 'Reset' : paused ? 'Resume' : 'Pause'}</button>
            </div>
          </div>

          <div class="run-inner-card">
            <div class="swarm-spotlight-label">
              <span>12-Cell Swarm Matrix（点击任意编号钉选查看）</span>
              <span class="mono-val">${doneCount}/12 Completed</span>
            </div>

            <div class="swarm-matrix">
              ${agents
                .map(
                  (a, idx) => `
                  <button class="swarm-cell ${a.status} ${pinnedIndex === idx ? 'pinned' : ''}" data-cell="${idx}" type="button" title="${a.id} · ${a.name}">
                    ${a.id}
                  </button>
                `
                )
                .join('')}
            </div>

            <div class="swarm-spotlight-label" style="margin-top:10px;">
              <span>Active Spotlight（锁定最多展开 3 槽，永不爆高度）</span>
              <span class="mono-val">${pinnedIndex !== null ? `Pinned ${agents[pinnedIndex].id}` : 'Auto-focus'}</span>
            </div>

            <div class="branch-tree" style="margin-top:4px;padding-left:18px;">
              ${spotlight
                .map((a) => {
                  const icon =
                    a.status === 'done'
                      ? `<span class="check-circle">${CHECK_SVG}</span>`
                      : a.status === 'retrying'
                      ? `<span class="check-circle" style="background:#dc2626;font-size:10px;">!</span>`
                      : `<span class="ring-spinner"></span>`;
                  return `
                    <div class="branch-item ${a.status === 'done' ? 'done' : ''}">
                      <div class="branch-head">
                        <div class="branch-title-wrap">
                          <span class="step-icon-slot">${icon}</span>
                          <span class="branch-title"><code style="font-size:11px;margin-right:5px;color:#4f46e5;">${a.id}</code>${a.name}</span>
                        </div>
                        <span class="branch-timer">${Math.min(100, Math.round(a.progress))}%</span>
                      </div>
                      <div class="branch-substeps" style="padding-top:4px;">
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
              <span class="f-metric">Concurrency <strong>12 Agents</strong></span>
              <span class="f-sep">|</span>
              <span class="f-metric">Card Height <strong>Bounded (~410px)</strong></span>
            </div>
          </div>
        </div>
      `;

      canvasEl.querySelector('#vc-pause')?.addEventListener('click', () => {
        if (doneCount === 12) {
          startLoop();
        } else {
          paused = !paused;
          render();
        }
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
            a.step = '! Rate limited (429), exponential backoff 1.2s...';
          } else if (a.progress >= 100) {
            a.progress = 100;
            a.status = 'done';
            a.step = `✓ Verified ${a.name} findings & archived`;
          }
        } else if (a.status === 'retrying') {
          if (tick % 3 === 0) {
            a.status = 'running';
            a.step = 'Retried after 429 · resuming extraction...';
          }
        }
      }

      render();
      if (agents.every((a) => a.status === 'done')) {
        stopLoop();
      }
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
    renderNotes(key);
    if (key === 'code-review') activeCleanup = mountCodeReview();
    else if (key === 'due-diligence') activeCleanup = mountDueDiligence();
    else if (key === 'swarm-12') activeCleanup = mountSwarm12();
  }

  return { activate, getActive: () => activeKey };
}
