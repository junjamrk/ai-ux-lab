import {
  createExtrapolationsController,
  attachSlidingThumb,
  morphText,
  morphPillLabel,
} from './extrapolations.js';

const CHECK_DRAW_SVG = `<svg class="check-draw" width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M3.2 8.4 6.4 11.6 12.9 4.7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const state = {
  mode: 'original', // 'original' | 'safe'
  card: 'Amex 1009',
  cardShort: 'Amex',
  popoverOpen: false,
  status: 'idle', // 'idle' | 'processing' | 'paid' | 'dismissed'
  undoSec: 0,
  undoTimer: null,
  confirmTimer: null,
  holdRaf: null,
  holdStart: 0,
};

const els = {
  reproRoot: document.getElementById('repro-root'),
  payCard: document.getElementById('pay-card'),
  cardTokenBtn: document.getElementById('card-token-btn'),
  cardTokenLabel: document.getElementById('card-token-label'),
  cardPopover: document.getElementById('card-popover'),
  actionRow: document.getElementById('pay-action-row'),
  btnNotNow: document.getElementById('btn-not-now'),
  btnPay: document.getElementById('btn-pay'),
  btnPayLabel: document.getElementById('btn-pay-label'),
  holdFill: document.getElementById('pay-hold-fill'),
};

// Upgrade cardTokenLabel into slot-morph span
els.cardTokenLabel.classList.add('token-text');
// Remove .hidden so popover uses smooth opacity/scale/blur transition via .open
els.cardPopover.classList.remove('hidden');

function clearTimers() {
  clearInterval(state.undoTimer);
  clearTimeout(state.confirmTimer);
  state.undoTimer = null;
  state.confirmTimer = null;
  cancelAnimationFrame(state.holdRaf);
  state.holdRaf = null;
}

function syncPopover() {
  const show = state.popoverOpen && state.status === 'idle';
  els.cardPopover.classList.toggle('open', show);
  els.cardTokenBtn.setAttribute('aria-expanded', String(show));
  els.cardPopover.querySelectorAll('.pop-item').forEach((item) => {
    item.classList.toggle('active', item.dataset.card === state.card);
  });
}

function completePayment(instantMorph = false) {
  if (state.status === 'processing' || state.status === 'paid') return;
  clearTimers();
  state.popoverOpen = false;
  syncPopover();
  els.payCard.classList.remove('dismissed');
  els.cardTokenBtn.disabled = true;
  els.actionRow.classList.add('morphed');

  const finalize = () => {
    state.status = 'paid';
    els.holdFill.style.width = '0%';
    els.payCard.classList.add('confirmed', 'bump');
    els.btnPay.classList.remove('processing');
    els.btnPay.classList.add('paid', 'sheen');
    els.reproRoot.classList.add('pulse-orb');
    setTimeout(() => {
      els.payCard.classList.remove('bump');
      els.btnPay.classList.remove('sheen');
      els.reproRoot.classList.remove('pulse-orb');
    }, 700);

    morphPillLabel(els.btnPayLabel, `${CHECK_DRAW_SVG} Paid with ${state.cardShort}`);

    if (state.mode === 'safe') {
      state.undoSec = 5;
      els.btnPay.classList.add('undoable');
      const undoBtn = document.createElement('span');
      undoBtn.className = 'undo-inline-btn';
      undoBtn.textContent = `Undo (${state.undoSec}s)`;
      undoBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        resetRepro();
      });
      els.btnPay.appendChild(undoBtn);

      state.undoTimer = setInterval(() => {
        state.undoSec -= 1;
        if (state.undoSec <= 0) {
          clearInterval(state.undoTimer);
          els.btnPay.classList.remove('undoable');
          undoBtn.remove();
        } else {
          undoBtn.textContent = `Undo (${state.undoSec}s)`;
        }
      }, 1000);
    }
  };

  if (instantMorph) {
    finalize();
  } else {
    state.status = 'processing';
    els.btnPay.classList.add('processing');
    morphPillLabel(els.btnPayLabel, `<span class="btn-spinner"></span> Authorizing...`);
    state.confirmTimer = setTimeout(finalize, 380);
  }
}

function resetRepro() {
  clearTimers();
  state.status = 'idle';
  state.popoverOpen = false;
  state.undoSec = 0;
  els.holdFill.style.width = '0%';
  els.payCard.classList.remove('confirmed', 'dismissed', 'bump');
  els.actionRow.classList.remove('morphed');
  els.cardTokenBtn.disabled = false;
  els.btnPay.classList.remove('paid', 'undoable', 'processing', 'sheen');
  els.btnPay.querySelector('.undo-inline-btn')?.remove();
  els.btnNotNow.textContent = 'Not now';
  morphPillLabel(els.btnPayLabel, state.mode === 'safe' ? 'Hold to pay $84.20' : 'Pay $84.20');
  syncPopover();
}

function startHold() {
  if (state.status !== 'idle' || state.mode !== 'safe') return;
  const DURATION = 600;
  state.holdStart = performance.now();
  const step = (now) => {
    const pct = Math.min(100, ((now - state.holdStart) / DURATION) * 100);
    els.holdFill.style.width = `${pct}%`;
    if (pct >= 100) {
      completePayment(true);
    } else {
      state.holdRaf = requestAnimationFrame(step);
    }
  };
  state.holdRaf = requestAnimationFrame(step);
}

function cancelHold() {
  if (state.holdRaf) {
    cancelAnimationFrame(state.holdRaf);
    state.holdRaf = null;
    if (state.status !== 'paid') els.holdFill.style.width = '0%';
  }
}

function wireEvents() {
  const extrapCtrl = createExtrapolationsController(document.getElementById('extrap-canvas'));
  let extrapMounted = false;

  const syncNavThumb = attachSlidingThumb(document.querySelector('.nav-segmented'), '.nav-pill');
  const syncModeThumb = attachSlidingThumb(document.querySelector('.mini-seg'), '.mini-seg-btn');
  const syncVarThumb = attachSlidingThumb(document.querySelector('.variation-pills'), '.var-pill');

  window.addEventListener('resize', () => {
    syncNavThumb(true);
    syncModeThumb(true);
    syncVarThumb(true);
  });

  document.querySelectorAll('.nav-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      document.querySelectorAll('.nav-pill').forEach((b) => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', String(b === btn));
      });
      syncNavThumb(false);
      document.querySelectorAll('.tab-panel').forEach((p) => {
        p.classList.toggle('active', p.id === `panel-${target}`);
      });
      if (target === 'variations') {
        requestAnimationFrame(() => syncVarThumb(true));
        if (!extrapMounted) {
          extrapMounted = true;
          extrapCtrl.activate('meeting');
        }
      } else {
        requestAnimationFrame(() => syncModeThumb(true));
      }
    });
  });

  document.querySelectorAll('[data-extrap]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-extrap]').forEach((b) => b.classList.toggle('active', b === btn));
      syncVarThumb(false);
      extrapCtrl.activate(btn.dataset.extrap);
    });
  });

  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.mode;
      document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b === btn));
      syncModeThumb(false);
      resetRepro();
    });
  });

  els.cardTokenBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (state.status !== 'idle') return;
    state.popoverOpen = !state.popoverOpen;
    syncPopover();
  });

  els.cardPopover.querySelectorAll('.pop-item').forEach((item) => {
    item.addEventListener('click', (e) => {
      e.stopPropagation();
      state.card = item.dataset.card;
      state.cardShort = item.dataset.short;
      state.popoverOpen = false;
      morphText(els.cardTokenLabel, state.card);
      syncPopover();
    });
  });

  document.addEventListener('click', () => {
    if (state.popoverOpen) {
      state.popoverOpen = false;
      syncPopover();
    }
  });

  els.btnNotNow.addEventListener('click', () => {
    if (state.status !== 'idle' && state.status !== 'dismissed') return;
    state.status = state.status === 'dismissed' ? 'idle' : 'dismissed';
    els.payCard.classList.toggle('dismissed', state.status === 'dismissed');
    els.btnNotNow.textContent = state.status === 'dismissed' ? 'Snoozed' : 'Not now';
  });

  els.btnPay.addEventListener('click', () => {
    if (state.status !== 'idle') return;
    if (state.mode === 'original') completePayment(false);
  });

  els.btnPay.addEventListener('pointerdown', startHold);
  els.btnPay.addEventListener('pointerup', cancelHold);
  els.btnPay.addEventListener('pointerleave', cancelHold);

  document.getElementById('ctrl-reset').addEventListener('click', resetRepro);
}

/* ==================== Pure-English Auto-Director (?demo=1) ==================== */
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

  const clickWithCursor = async (el, postMs = 360) => {
    if (!el) return;
    await moveCursorTo(el, 380);
    cursor.classList.add('clicking');
    await wait(110);
    el.click();
    cursor.classList.remove('clicking');
    await wait(postMs);
  };

  window.__playDemoDirector = async () => {
    state.mode = 'original';
    state.card = 'Amex 1009';
    state.cardShort = 'Amex';
    els.cardTokenLabel.textContent = state.card;
    document.querySelector('[data-mode="original"]').click();
    document.querySelector('[data-tab="lab"]').click();
    resetRepro();

    // 1. Original: inline frosted popover + slot morph + liquid green bloom
    setCaption('REPRODUCTION', 'Inline card swap · Liquid morph & ambient glow');
    await wait(450);
    await clickWithCursor(els.cardTokenBtn, 460);
    const appleCardOpt = els.cardPopover.querySelector('[data-card="Apple Card 4412"]');
    if (appleCardOpt) await clickWithCursor(appleCardOpt, 450);
    await clickWithCursor(els.btnPay, 1450);

    // 2. Safe Guard: tactile hold-to-pay fill + 5s Undo
    setCaption('SAFE GUARD', 'Hold-to-confirm prevents slips · 5s inline Undo');
    await clickWithCursor(document.getElementById('btn-mode-safe'), 380);
    await moveCursorTo(els.btnPay, 260);
    cursor.classList.add('clicking');
    startHold();
    await wait(700);
    cursor.classList.remove('clicking');
    await wait(1150);
    const undoBtn = els.btnPay.querySelector('.undo-inline-btn');
    if (undoBtn) await clickWithCursor(undoBtn, 650);

    // 3. Variation 1: Meeting Pulse (smooth drawer + sliding ETA thumb + morph)
    setCaption('VARIATION 01', 'Meeting Pulse · Fluid ETA drawer & morph confirm');
    await clickWithCursor(document.querySelector('[data-tab="variations"]'), 520);
    await clickWithCursor(document.getElementById('m-late'), 480);
    const eta5 = document.querySelector('[data-eta="+5 min"]');
    if (eta5) await clickWithCursor(eta5, 360);
    const eta10 = document.querySelector('[data-eta="+10 min"]');
    if (eta10) await clickWithCursor(eta10, 340);
    await clickWithCursor(document.getElementById('m-primary'), 1350);

    // 4. Variation 2: Deploy Guard (slot-blur token swap + shift traffic + Rollback)
    setCaption('VARIATION 02', 'Deploy Guard · Blur-slide canary swap & Rollback');
    await clickWithCursor(document.querySelector('[data-extrap="deploy"]'), 520);
    await clickWithCursor(document.getElementById('d-region'), 360);
    await clickWithCursor(document.getElementById('d-rollout'), 420);
    await clickWithCursor(document.getElementById('d-deploy'), 1450);

    // 5. Variation 3: Flight Rebook (dual token morph + boarding pass bloom)
    setCaption('VARIATION 03', 'Flight Rebook · Inline flight & seat swap');
    await clickWithCursor(document.querySelector('[data-extrap="flight"]'), 520);
    await clickWithCursor(document.getElementById('f-flight'), 360);
    await clickWithCursor(document.getElementById('f-seat'), 380);
    await clickWithCursor(document.getElementById('f-confirm'), 1400);

    return 'DEMO_DIRECTOR_FINISHED';
  };
}

wireEvents();
syncPopover();
initDemoDirector();
