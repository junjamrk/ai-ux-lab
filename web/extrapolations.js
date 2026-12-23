/* ==========================================================================
   Case #002 — 3 Non-Conversational UI Variations (100% Pure English)
   Primitive: Sentence-as-Control -> Inline Token Swap -> Morph Confirmation
   ========================================================================== */

const ORB_SVG = `
<svg width="16" height="16" viewBox="0 0 16 16" fill="none">
  <circle cx="8" cy="8" r="7.5" fill="#1d1d1f"/>
  <circle cx="8" cy="4.6" r="0.9" fill="#ffffff"/>
  <circle cx="8" cy="8" r="0.9" fill="#ffffff"/>
  <circle cx="8" cy="11.4" r="0.9" fill="#ffffff"/>
  <circle cx="4.8" cy="6.3" r="0.85" fill="#ffffff" fill-opacity="0.72"/>
  <circle cx="11.2" cy="6.3" r="0.85" fill="#ffffff" fill-opacity="0.72"/>
  <circle cx="4.8" cy="9.7" r="0.85" fill="#ffffff" fill-opacity="0.72"/>
  <circle cx="11.2" cy="9.7" r="0.85" fill="#ffffff" fill-opacity="0.72"/>
</svg>`;

const CHECK_SVG = `<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M3.5 8.5 6.5 11.5 12.8 4.8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const QUIET_COMPOSER = `
<div class="quiet-composer" aria-hidden="true">
  <span class="qc-plus">+</span>
  <span class="qc-placeholder">Ask your agent</span>
  <span class="qc-mic">
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
      <rect x="5.5" y="2" width="5" height="8" rx="2.5" stroke="currentColor" stroke-width="1.3"/>
      <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
    </svg>
  </span>
</div>`;

export function createExtrapolationsController(canvasEl) {
  let activeCleanup = null;

  /* ==================== VARIATION 1: MEETING PULSE ==================== */
  function mountMeeting() {
    const state = {
      step: 'idle', // idle | picking | sent | joined
      eta: '+10 min',
    };

    function render() {
      const confirmed = state.step === 'sent' || state.step === 'joined';
      canvasEl.innerHTML = `
        <div class="agent-canvas">
          <div class="agent-meta">
            <span class="agent-orb">${ORB_SVG}</span>
            <span class="agent-name">Your agent</span>
          </div>
          <p class="agent-prompt">Design review starts in 8 min. Everyone's coming.</p>

          <div class="action-card ${confirmed ? 'confirmed' : ''}">
            <div class="meeting-rows">
              <div class="meeting-row">
                <span class="meeting-icon">◷</span>
                <span class="mono" style="font-size:13.5px;font-weight:550;">10:00 – 10:45</span>
              </div>
              <div class="meeting-row">
                <span class="avatar-stack">
                  <span class="av" style="background:#f97316;">AL</span>
                  <span class="av" style="background:#0071e3;">LM</span>
                  <span class="av" style="background:#10b981;">+2</span>
                </span>
                <span>Ana, Leo and 2 others</span>
              </div>
              <div class="meeting-row">
                <span class="meeting-icon">◉</span>
                <span>Zoom · Budget &amp; launch deck</span>
              </div>
            </div>

            ${
              state.step === 'picking'
                ? `
                  <div class="eta-chips">
                    ${['+5 min', '+10 min', 'Audio only']
                      .map((opt) => `<button class="eta-chip ${state.eta === opt ? 'active' : ''}" data-eta="${opt}" type="button">${opt}</button>`)
                      .join('')}
                  </div>
                `
                : ''
            }

            <div class="action-row ${confirmed ? 'morphed' : ''}">
              <button class="pill-secondary" id="m-late" type="button">${state.step === 'picking' ? 'Cancel' : 'Running late'}</button>
              <button class="pill-primary ${confirmed ? 'paid' : ''}" id="m-primary" type="button">
                <span class="pill-label">
                  ${
                    state.step === 'sent'
                      ? `${CHECK_SVG} Notified 4 attendees (${state.eta})`
                      : state.step === 'joined'
                      ? `${CHECK_SVG} Joined Zoom · Mic muted`
                      : state.step === 'picking'
                      ? `Send "${state.eta}"`
                      : 'Join Zoom'
                  }
                </span>
              </button>
            </div>
          </div>

          ${confirmed ? `<button class="mini-reset-link" id="m-reset" type="button">Reset</button>` : QUIET_COMPOSER}
        </div>
      `;

      canvasEl.querySelector('#m-late')?.addEventListener('click', () => {
        state.step = state.step === 'picking' ? 'idle' : 'picking';
        render();
      });

      canvasEl.querySelectorAll('[data-eta]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.eta = btn.dataset.eta;
          render();
        });
      });

      canvasEl.querySelector('#m-primary')?.addEventListener('click', () => {
        if (state.step === 'picking') state.step = 'sent';
        else if (state.step === 'idle') state.step = 'joined';
        render();
      });

      canvasEl.querySelector('#m-reset')?.addEventListener('click', () => {
        state.step = 'idle';
        render();
      });
    }

    render();
    return () => {};
  }

  /* ==================== VARIATION 2: DEPLOY GUARD ==================== */
  function mountDeploy() {
    const REGIONS = ['us-east-prod', 'eu-west-prod', 'global-edge'];
    const ROLLOUTS = ['10% canary', '50% traffic', '100% full'];
    const state = {
      regionIdx: 0,
      rolloutIdx: 0,
      deployed: false,
      rolledBack: false,
    };

    function render() {
      const region = REGIONS[state.regionIdx];
      const rollout = ROLLOUTS[state.rolloutIdx];
      canvasEl.innerHTML = `
        <div class="agent-canvas">
          <div class="agent-meta">
            <span class="agent-orb">${ORB_SVG}</span>
            <span class="agent-name">Your agent</span>
          </div>
          <p class="agent-prompt">All 42 checks passed. Ready to promote checkout-v4.2?</p>

          <div class="action-card ${state.deployed ? 'confirmed' : ''}">
            <div class="madlibs-sentence">
              <span class="ml-muted">Deploy</span>
              <span class="ml-strong mono">checkout-v4.2</span>
              <span class="ml-muted">to</span>
              <button class="inline-token mono" id="d-region" type="button" ${state.deployed ? 'disabled' : ''}>${region}</button>
              <span class="ml-muted">at</span>
              <button class="inline-token mono" id="d-rollout" type="button" ${state.deployed ? 'disabled' : ''}>${rollout}</button><span class="ml-strong">.</span>
            </div>

            <div class="action-row ${state.deployed ? 'morphed' : ''}">
              <button class="pill-secondary" id="d-hold" type="button">Pause</button>
              <button class="pill-primary ${state.deployed ? 'paid undoable' : ''}" id="d-deploy" type="button">
                <span class="pill-label">
                  ${state.deployed ? `${CHECK_SVG} Live · ${rollout}` : `Promote ${rollout}`}
                </span>
                ${state.deployed ? `<span class="undo-inline-btn" id="d-rollback">Rollback</span>` : ''}
              </button>
            </div>
          </div>

          ${state.rolledBack ? `<button class="mini-reset-link" id="d-reset" type="button">Rolled back cleanly · Reset</button>` : QUIET_COMPOSER}
        </div>
      `;

      canvasEl.querySelector('#d-region')?.addEventListener('click', () => {
        state.regionIdx = (state.regionIdx + 1) % REGIONS.length;
        render();
      });

      canvasEl.querySelector('#d-rollout')?.addEventListener('click', () => {
        state.rolloutIdx = (state.rolloutIdx + 1) % ROLLOUTS.length;
        render();
      });

      canvasEl.querySelector('#d-rollback')?.addEventListener('click', (e) => {
        e.stopPropagation();
        state.deployed = false;
        state.rolledBack = true;
        render();
      });

      canvasEl.querySelector('#d-deploy')?.addEventListener('click', () => {
        if (!state.deployed) {
          state.deployed = true;
          state.rolledBack = false;
          render();
        }
      });

      canvasEl.querySelector('#d-reset')?.addEventListener('click', () => {
        state.rolledBack = false;
        render();
      });
    }

    render();
    return () => {};
  }

  /* ==================== VARIATION 3: FLIGHT REBOOK ==================== */
  function mountFlight() {
    const FLIGHTS = [
      { code: 'UA 892', time: '4:15 PM', delta: '+$0', gate: 'Gate B14' },
      { code: 'UA 410', time: '2:40 PM', delta: '-$45', gate: 'Gate A09' },
    ];
    const SEATS = ['Window 14A', 'Aisle 12C', 'Exit 18F'];
    const state = {
      flightIdx: 0,
      seatIdx: 0,
      confirmed: false,
    };

    function render() {
      const f = FLIGHTS[state.flightIdx];
      const seat = SEATS[state.seatIdx];
      canvasEl.innerHTML = `
        <div class="agent-canvas">
          <div class="agent-meta">
            <span class="agent-orb">${ORB_SVG}</span>
            <span class="agent-name">Your agent</span>
          </div>
          <p class="agent-prompt">Your SFO flight is delayed 2h. I held a nonstop alternative.</p>

          <div class="action-card ${state.confirmed ? 'confirmed' : ''}">
            <div class="madlibs-sentence">
              <span class="ml-muted">Switch to</span>
              <button class="inline-token mono" id="f-flight" type="button" ${state.confirmed ? 'disabled' : ''}>${f.code} · ${f.time}</button>
              <span class="ml-muted">in</span>
              <button class="inline-token" id="f-seat" type="button" ${state.confirmed ? 'disabled' : ''}>${seat}</button>
              <span class="ml-muted">(${f.delta}).</span>
            </div>

            <div class="action-row ${state.confirmed ? 'morphed' : ''}">
              <button class="pill-secondary" id="f-keep" type="button">Keep original</button>
              <button class="pill-primary ${state.confirmed ? 'paid' : ''}" id="f-confirm" type="button">
                <span class="pill-label">
                  ${state.confirmed ? `${CHECK_SVG} Boarding pass updated · ${f.gate}` : `Confirm switch (${f.delta})`}
                </span>
              </button>
            </div>
          </div>

          ${state.confirmed ? `<button class="mini-reset-link" id="f-reset" type="button">Reset</button>` : QUIET_COMPOSER}
        </div>
      `;

      canvasEl.querySelector('#f-flight')?.addEventListener('click', () => {
        state.flightIdx = (state.flightIdx + 1) % FLIGHTS.length;
        render();
      });

      canvasEl.querySelector('#f-seat')?.addEventListener('click', () => {
        state.seatIdx = (state.seatIdx + 1) % SEATS.length;
        render();
      });

      canvasEl.querySelector('#f-confirm')?.addEventListener('click', () => {
        state.confirmed = true;
        render();
      });

      canvasEl.querySelector('#f-reset')?.addEventListener('click', () => {
        state.confirmed = false;
        render();
      });
    }

    render();
    return () => {};
  }

  function activate(key) {
    if (activeCleanup) activeCleanup();
    if (key === 'meeting') activeCleanup = mountMeeting();
    else if (key === 'deploy') activeCleanup = mountDeploy();
    else if (key === 'flight') activeCleanup = mountFlight();
  }

  return { activate };
}
