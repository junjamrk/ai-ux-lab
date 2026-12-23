/* ==========================================================================
   Case #002 — 3 Non-Conversational UI Variations (Persistent DOM + Apple Springs)
   ZERO innerHTML re-renders on click -> silky 60/120fps morphs & glows!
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

const CHECK_DRAW_SVG = `<svg class="check-draw" width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M3.2 8.4 6.4 11.6 12.9 4.7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const QUIET_COMPOSER_INNER = `
  <span class="qc-plus">+</span>
  <span class="qc-placeholder">Ask your agent</span>
  <span class="qc-mic">
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
      <rect x="5.5" y="2" width="5" height="8" rx="2.5" stroke="currentColor" stroke-width="1.3"/>
      <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
    </svg>
  </span>`;

/* Smoothly slide a pill thumb inside any segmented container */
export function attachSlidingThumb(container, itemSelector) {
  if (!container) return () => {};
  let thumb = container.querySelector('.seg-thumb');
  if (!thumb) {
    thumb = document.createElement('span');
    thumb.className = 'seg-thumb';
    container.prepend(thumb);
  }
  const sync = (instant = false) => {
    const active = container.querySelector(`${itemSelector}.active`);
    if (!active) return;
    if (instant) thumb.style.transition = 'none';
    thumb.style.width = `${active.offsetWidth}px`;
    thumb.style.transform = `translateX(${active.offsetLeft}px)`;
    if (instant) {
      thumb.getBoundingClientRect();
      thumb.style.transition = '';
    }
  };
  requestAnimationFrame(() => sync(true));
  return sync;
}

/* Smooth blur-slide text morph on persistent label or token span */
export function morphText(el, nextHtml, isHtml = false) {
  if (!el) return;
  const current = isHtml ? el.innerHTML : el.textContent;
  if (current === nextHtml) return;
  el.classList.add('slot-out');
  setTimeout(() => {
    if (isHtml) el.innerHTML = nextHtml;
    else el.textContent = nextHtml;
    el.classList.remove('slot-out');
    el.classList.add('slot-in-prep');
    el.getBoundingClientRect();
    el.classList.remove('slot-in-prep');
  }, 150);
}

/* Smooth pill label crossfade */
export function morphPillLabel(labelEl, nextHtml) {
  if (!labelEl || labelEl.innerHTML === nextHtml) return;
  labelEl.classList.add('swap-out');
  setTimeout(() => {
    labelEl.innerHTML = nextHtml;
    labelEl.classList.remove('swap-out');
    labelEl.classList.add('swap-in-prep');
    labelEl.getBoundingClientRect();
    labelEl.classList.remove('swap-in-prep');
  }, 140);
}

function triggerConfirmEffect(cardEl, primaryBtn, rootCanvas) {
  cardEl.classList.add('confirmed', 'bump');
  primaryBtn.classList.remove('processing');
  primaryBtn.classList.add('paid', 'sheen');
  rootCanvas.classList.add('pulse-orb');
  setTimeout(() => {
    cardEl.classList.remove('bump');
    primaryBtn.classList.remove('sheen');
    rootCanvas.classList.remove('pulse-orb');
  }, 720);
}

export function createExtrapolationsController(canvasEl) {
  let activeCleanup = null;

  /* ==================== VARIATION 1: MEETING PULSE ==================== */
  function mountMeeting() {
    let timer = null;
    const state = { step: 'idle', eta: '+10 min' }; // idle | picking | processing | sent | joined

    canvasEl.innerHTML = `
      <div class="agent-canvas enter-anim" id="m-root">
        <div class="agent-meta">
          <span class="agent-orb">${ORB_SVG}</span>
          <span class="agent-name">Your agent</span>
        </div>
        <p class="agent-prompt">Design review starts in 8 min. Everyone's coming.</p>

        <div class="action-card" id="m-card">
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

          <div class="drawer-grid" id="m-drawer">
            <div class="drawer-inner">
              <div class="eta-track" id="m-eta-track">
                <button class="eta-chip" data-eta="+5 min" type="button">+5 min</button>
                <button class="eta-chip active" data-eta="+10 min" type="button">+10 min</button>
                <button class="eta-chip" data-eta="Audio only" type="button">Audio only</button>
              </div>
            </div>
          </div>

          <div class="action-row" id="m-row">
            <button class="pill-secondary" id="m-late" type="button">Running late</button>
            <button class="pill-primary" id="m-primary" type="button">
              <span class="pill-label" id="m-primary-label">Join Zoom</span>
            </button>
          </div>
        </div>

        <div class="bottom-slot" id="m-bottom">
          <div class="quiet-composer" aria-hidden="true">${QUIET_COMPOSER_INNER}</div>
          <div class="mini-reset-wrap">
            <button class="mini-reset-link" id="m-reset" type="button">Reset</button>
          </div>
        </div>
      </div>
    `;

    const root = canvasEl.querySelector('#m-root');
    const card = canvasEl.querySelector('#m-card');
    const drawer = canvasEl.querySelector('#m-drawer');
    const row = canvasEl.querySelector('#m-row');
    const lateBtn = canvasEl.querySelector('#m-late');
    const primaryBtn = canvasEl.querySelector('#m-primary');
    const primaryLabel = canvasEl.querySelector('#m-primary-label');
    const bottom = canvasEl.querySelector('#m-bottom');
    const etaTrack = canvasEl.querySelector('#m-eta-track');
    const syncEtaThumb = attachSlidingThumb(etaTrack, '.eta-chip');

    function syncUI() {
      const confirmed = state.step === 'sent' || state.step === 'joined';
      const picking = state.step === 'picking';
      const processing = state.step === 'processing';

      drawer.classList.toggle('open', picking);
      if (picking) setTimeout(() => syncEtaThumb(false), 60);

      row.classList.toggle('morphed', confirmed || processing);
      bottom.classList.toggle('show-reset', confirmed);
      lateBtn.textContent = picking ? 'Cancel' : 'Running late';

      if (!confirmed && !processing) {
        card.classList.remove('confirmed');
        primaryBtn.classList.remove('paid', 'processing');
        morphPillLabel(primaryLabel, picking ? `Send "${state.eta}"` : 'Join Zoom');
      }
    }

    lateBtn.addEventListener('click', () => {
      if (state.step === 'processing') return;
      state.step = state.step === 'picking' ? 'idle' : 'picking';
      syncUI();
    });

    etaTrack.querySelectorAll('.eta-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.eta = chip.dataset.eta;
        etaTrack.querySelectorAll('.eta-chip').forEach((c) => c.classList.toggle('active', c === chip));
        syncEtaThumb(false);
        if (state.step === 'picking') morphPillLabel(primaryLabel, `Send "${state.eta}"`);
      });
    });

    primaryBtn.addEventListener('click', () => {
      if (state.step === 'sent' || state.step === 'joined' || state.step === 'processing') return;
      const nextFinal = state.step === 'picking' ? 'sent' : 'joined';
      state.step = 'processing';
      drawer.classList.remove('open');
      row.classList.add('morphed');
      primaryBtn.classList.add('processing');
      morphPillLabel(primaryLabel, `<span class="btn-spinner"></span> ${nextFinal === 'sent' ? 'Notifying...' : 'Connecting...'}`);

      timer = setTimeout(() => {
        state.step = nextFinal;
        triggerConfirmEffect(card, primaryBtn, root);
        morphPillLabel(
          primaryLabel,
          nextFinal === 'sent'
            ? `${CHECK_DRAW_SVG} Notified 4 attendees (${state.eta})`
            : `${CHECK_DRAW_SVG} Joined Zoom · Mic muted`
        );
        bottom.classList.add('show-reset');
      }, 420);
    });

    canvasEl.querySelector('#m-reset').addEventListener('click', () => {
      clearTimeout(timer);
      state.step = 'idle';
      syncUI();
    });

    return () => clearTimeout(timer);
  }

  /* ==================== VARIATION 2: DEPLOY GUARD ==================== */
  function mountDeploy() {
    let timer = null;
    const REGIONS = ['us-east-prod', 'eu-west-prod', 'global-edge'];
    const ROLLOUTS = ['10% canary', '50% traffic', '100% full'];
    const state = { regionIdx: 0, rolloutIdx: 0, status: 'idle' }; // idle | promoting | deployed

    canvasEl.innerHTML = `
      <div class="agent-canvas enter-anim" id="d-root">
        <div class="agent-meta">
          <span class="agent-orb">${ORB_SVG}</span>
          <span class="agent-name">Your agent</span>
        </div>
        <p class="agent-prompt">All 42 checks passed. Ready to promote checkout-v4.2?</p>

        <div class="action-card" id="d-card">
          <div class="madlibs-sentence">
            <span class="ml-muted">Deploy</span>
            <span class="ml-strong mono">checkout-v4.2</span>
            <span class="ml-muted">to</span>
            <button class="inline-token mono" id="d-region" type="button"><span class="token-text" id="d-region-txt">${REGIONS[0]}</span></button>
            <span class="ml-muted">at</span>
            <button class="inline-token mono" id="d-rollout" type="button"><span class="token-text" id="d-rollout-txt">${ROLLOUTS[0]}</span></button><span class="ml-strong">.</span>
          </div>

          <div class="action-row" id="d-row">
            <button class="pill-secondary" id="d-pause" type="button">Pause</button>
            <button class="pill-primary" id="d-deploy" type="button">
              <span class="pill-label" id="d-label">Promote ${ROLLOUTS[0]}</span>
            </button>
          </div>
        </div>

        <div class="bottom-slot" id="d-bottom">
          <div class="quiet-composer" aria-hidden="true">${QUIET_COMPOSER_INNER}</div>
          <div class="mini-reset-wrap">
            <button class="mini-reset-link" id="d-reset" type="button">Reset</button>
          </div>
        </div>
      </div>
    `;

    const root = canvasEl.querySelector('#d-root');
    const card = canvasEl.querySelector('#d-card');
    const row = canvasEl.querySelector('#d-row');
    const regionBtn = canvasEl.querySelector('#d-region');
    const regionTxt = canvasEl.querySelector('#d-region-txt');
    const rolloutBtn = canvasEl.querySelector('#d-rollout');
    const rolloutTxt = canvasEl.querySelector('#d-rollout-txt');
    const pauseBtn = canvasEl.querySelector('#d-pause');
    const deployBtn = canvasEl.querySelector('#d-deploy');
    const deployLabel = canvasEl.querySelector('#d-label');
    const bottom = canvasEl.querySelector('#d-bottom');

    function resetDeploy() {
      clearTimeout(timer);
      state.status = 'idle';
      card.classList.remove('confirmed', 'dismissed');
      row.classList.remove('morphed');
      deployBtn.classList.remove('paid', 'undoable', 'processing');
      deployBtn.querySelector('.undo-inline-btn')?.remove();
      regionBtn.disabled = false;
      rolloutBtn.disabled = false;
      pauseBtn.textContent = 'Pause';
      bottom.classList.remove('show-reset');
      morphPillLabel(deployLabel, `Promote ${ROLLOUTS[state.rolloutIdx]}`);
    }

    regionBtn.addEventListener('click', () => {
      if (state.status !== 'idle') return;
      state.regionIdx = (state.regionIdx + 1) % REGIONS.length;
      morphText(regionTxt, REGIONS[state.regionIdx]);
    });

    rolloutBtn.addEventListener('click', () => {
      if (state.status !== 'idle') return;
      state.rolloutIdx = (state.rolloutIdx + 1) % ROLLOUTS.length;
      const next = ROLLOUTS[state.rolloutIdx];
      morphText(rolloutTxt, next);
      morphPillLabel(deployLabel, `Promote ${next}`);
    });

    pauseBtn.addEventListener('click', () => {
      if (state.status !== 'idle') return;
      const paused = card.classList.toggle('dismissed');
      pauseBtn.textContent = paused ? 'Paused' : 'Pause';
    });

    deployBtn.addEventListener('click', () => {
      if (state.status !== 'idle') return;
      state.status = 'promoting';
      card.classList.remove('dismissed');
      regionBtn.disabled = true;
      rolloutBtn.disabled = true;
      row.classList.add('morphed');
      deployBtn.classList.add('processing');
      morphPillLabel(deployLabel, `<span class="btn-spinner"></span> Shifting traffic...`);

      timer = setTimeout(() => {
        state.status = 'deployed';
        triggerConfirmEffect(card, deployBtn, root);
        deployBtn.classList.add('undoable');
        morphPillLabel(deployLabel, `${CHECK_DRAW_SVG} Live · ${ROLLOUTS[state.rolloutIdx]}`);

        const rb = document.createElement('span');
        rb.className = 'undo-inline-btn';
        rb.id = 'd-rollback';
        rb.textContent = 'Rollback';
        rb.addEventListener('click', (e) => {
          e.stopPropagation();
          resetDeploy();
        });
        deployBtn.appendChild(rb);
        bottom.classList.add('show-reset');
      }, 460);
    });

    canvasEl.querySelector('#d-reset').addEventListener('click', resetDeploy);
    return () => clearTimeout(timer);
  }

  /* ==================== VARIATION 3: FLIGHT REBOOK ==================== */
  function mountFlight() {
    let timer = null;
    const FLIGHTS = [
      { code: 'UA 892 · 4:15 PM', delta: '+$0', gate: 'Gate B14' },
      { code: 'UA 410 · 2:40 PM', delta: '-$45', gate: 'Gate A09' },
    ];
    const SEATS = ['Window 14A', 'Aisle 12C', 'Exit 18F'];
    const state = { flightIdx: 0, seatIdx: 0, status: 'idle' }; // idle | rebooking | confirmed

    canvasEl.innerHTML = `
      <div class="agent-canvas enter-anim" id="f-root">
        <div class="agent-meta">
          <span class="agent-orb">${ORB_SVG}</span>
          <span class="agent-name">Your agent</span>
        </div>
        <p class="agent-prompt">Your SFO flight is delayed 2h. I held a nonstop alternative.</p>

        <div class="action-card" id="f-card">
          <div class="madlibs-sentence">
            <span class="ml-muted">Switch to</span>
            <button class="inline-token mono" id="f-flight" type="button"><span class="token-text" id="f-flight-txt">${FLIGHTS[0].code}</span></button>
            <span class="ml-muted">in</span>
            <button class="inline-token" id="f-seat" type="button"><span class="token-text" id="f-seat-txt">${SEATS[0]}</span></button>
            <span class="ml-muted">(<span class="mono" id="f-delta-txt">${FLIGHTS[0].delta}</span>).</span>
          </div>

          <div class="action-row" id="f-row">
            <button class="pill-secondary" id="f-keep" type="button">Keep original</button>
            <button class="pill-primary" id="f-confirm" type="button">
              <span class="pill-label" id="f-label">Confirm switch (+$0)</span>
            </button>
          </div>
        </div>

        <div class="bottom-slot" id="f-bottom">
          <div class="quiet-composer" aria-hidden="true">${QUIET_COMPOSER_INNER}</div>
          <div class="mini-reset-wrap">
            <button class="mini-reset-link" id="f-reset" type="button">Reset</button>
          </div>
        </div>
      </div>
    `;

    const root = canvasEl.querySelector('#f-root');
    const card = canvasEl.querySelector('#f-card');
    const row = canvasEl.querySelector('#f-row');
    const flightBtn = canvasEl.querySelector('#f-flight');
    const flightTxt = canvasEl.querySelector('#f-flight-txt');
    const seatBtn = canvasEl.querySelector('#f-seat');
    const seatTxt = canvasEl.querySelector('#f-seat-txt');
    const deltaTxt = canvasEl.querySelector('#f-delta-txt');
    const keepBtn = canvasEl.querySelector('#f-keep');
    const confirmBtn = canvasEl.querySelector('#f-confirm');
    const confirmLabel = canvasEl.querySelector('#f-label');
    const bottom = canvasEl.querySelector('#f-bottom');

    function resetFlight() {
      clearTimeout(timer);
      state.status = 'idle';
      card.classList.remove('confirmed', 'dismissed');
      row.classList.remove('morphed');
      confirmBtn.classList.remove('paid', 'processing');
      flightBtn.disabled = false;
      seatBtn.disabled = false;
      keepBtn.textContent = 'Keep original';
      bottom.classList.remove('show-reset');
      morphPillLabel(confirmLabel, `Confirm switch (${FLIGHTS[state.flightIdx].delta})`);
    }

    flightBtn.addEventListener('click', () => {
      if (state.status !== 'idle') return;
      state.flightIdx = (state.flightIdx + 1) % FLIGHTS.length;
      const f = FLIGHTS[state.flightIdx];
      morphText(flightTxt, f.code);
      deltaTxt.textContent = f.delta;
      morphPillLabel(confirmLabel, `Confirm switch (${f.delta})`);
    });

    seatBtn.addEventListener('click', () => {
      if (state.status !== 'idle') return;
      state.seatIdx = (state.seatIdx + 1) % SEATS.length;
      morphText(seatTxt, SEATS[state.seatIdx]);
    });

    keepBtn.addEventListener('click', () => {
      if (state.status !== 'idle') return;
      const kept = card.classList.toggle('dismissed');
      keepBtn.textContent = kept ? 'Kept' : 'Keep original';
    });

    confirmBtn.addEventListener('click', () => {
      if (state.status !== 'idle') return;
      state.status = 'rebooking';
      card.classList.remove('dismissed');
      flightBtn.disabled = true;
      seatBtn.disabled = true;
      row.classList.add('morphed');
      confirmBtn.classList.add('processing');
      morphPillLabel(confirmLabel, `<span class="btn-spinner"></span> Updating pass...`);

      timer = setTimeout(() => {
        state.status = 'confirmed';
        triggerConfirmEffect(card, confirmBtn, root);
        morphPillLabel(confirmLabel, `${CHECK_DRAW_SVG} Boarding pass updated · ${FLIGHTS[state.flightIdx].gate}`);
        bottom.classList.add('show-reset');
      }, 450);
    });

    canvasEl.querySelector('#f-reset').addEventListener('click', resetFlight);
    return () => clearTimeout(timer);
  }

  function activate(key) {
    if (activeCleanup) activeCleanup();
    if (key === 'meeting') activeCleanup = mountMeeting();
    else if (key === 'deploy') activeCleanup = mountDeploy();
    else if (key === 'flight') activeCleanup = mountFlight();
  }

  return { activate };
}
