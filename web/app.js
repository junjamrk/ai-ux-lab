import { createExtrapolationsController } from './extrapolations.js';

const CHECK_SVG = `<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M3.5 8.5 6.5 11.5 12.8 4.8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const state = {
  mode: 'original', // 'original' | 'safe'
  card: 'Amex 1009',
  cardShort: 'Amex',
  popoverOpen: false,
  status: 'idle', // 'idle' | 'paid' | 'dismissed'
  undoSec: 0,
  undoTimer: null,
  holdRaf: null,
  holdStart: 0,
};

const els = {
  payCard: document.getElementById('pay-card'),
  cardTokenBtn: document.getElementById('card-token-btn'),
  cardTokenLabel: document.getElementById('card-token-label'),
  cardPopover: document.getElementById('card-popover'),
  actionRow: document.getElementById('pay-action-row'),
  btnNotNow: document.getElementById('btn-not-now'),
  btnPay: document.getElementById('btn-pay'),
  btnPayLabel: document.getElementById('btn-pay-label'),
  holdFill: document.getElementById('pay-hold-fill'),
  prompt: document.getElementById('repro-prompt'),
};

function clearTimers() {
  clearInterval(state.undoTimer);
  state.undoTimer = null;
  cancelAnimationFrame(state.holdRaf);
  state.holdRaf = null;
}

function renderRepro() {
  const isPaid = state.status === 'paid';
  const isDismissed = state.status === 'dismissed';

  els.payCard.classList.toggle('confirmed', isPaid);
  els.payCard.classList.toggle('dismissed', isDismissed);
  els.actionRow.classList.toggle('morphed', isPaid);
  els.cardTokenBtn.disabled = isPaid;
  els.cardTokenLabel.textContent = state.card;
  els.cardPopover.classList.toggle('hidden', !state.popoverOpen || isPaid);
  els.cardTokenBtn.setAttribute('aria-expanded', String(state.popoverOpen && !isPaid));

  els.cardPopover.querySelectorAll('.pop-item').forEach((item) => {
    item.classList.toggle('active', item.dataset.card === state.card);
  });

  if (isPaid) {
    els.holdFill.style.width = '0%';
    els.btnPay.classList.add('paid');
    const canUndo = state.mode === 'safe' && state.undoSec > 0;
    els.btnPay.classList.toggle('undoable', canUndo);

    els.btnPayLabel.innerHTML = `${CHECK_SVG} Paid with ${state.cardShort}`;

    const existingUndo = els.btnPay.querySelector('.undo-inline-btn');
    if (canUndo) {
      if (existingUndo) {
        existingUndo.textContent = `Undo (${state.undoSec}s)`;
      } else {
        const undoBtn = document.createElement('span');
        undoBtn.className = 'undo-inline-btn';
        undoBtn.textContent = `Undo (${state.undoSec}s)`;
        undoBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          resetRepro();
        });
        els.btnPay.appendChild(undoBtn);
      }
    } else if (existingUndo) {
      existingUndo.remove();
    }
  } else {
    els.btnPay.classList.remove('paid', 'undoable');
    els.btnPay.querySelector('.undo-inline-btn')?.remove();
    els.btnPayLabel.textContent = state.mode === 'safe' ? 'Hold to pay $84.20' : 'Pay $84.20';
    els.btnNotNow.textContent = isDismissed ? 'Snoozed' : 'Not now';
  }
}

function completePayment() {
  clearTimers();
  state.popoverOpen = false;
  state.status = 'paid';
  if (state.mode === 'safe') {
    state.undoSec = 5;
    renderRepro();
    state.undoTimer = setInterval(() => {
      state.undoSec -= 1;
      renderRepro();
      if (state.undoSec <= 0) clearInterval(state.undoTimer);
    }, 1000);
  } else {
    state.undoSec = 0;
    renderRepro();
  }
}

function resetRepro() {
  clearTimers();
  state.status = 'idle';
  state.popoverOpen = false;
  state.undoSec = 0;
  els.holdFill.style.width = '0%';
  renderRepro();
}

function startHold() {
  if (state.status !== 'idle' || state.mode !== 'safe') return;
  const DURATION = 620;
  state.holdStart = performance.now();
  const step = (now) => {
    const pct = Math.min(100, ((now - state.holdStart) / DURATION) * 100);
    els.holdFill.style.width = `${pct}%`;
    if (pct >= 100) {
      completePayment();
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
      if (target === 'variations' && !extrapMounted) {
        extrapMounted = true;
        extrapCtrl.activate('meeting');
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
      state.mode = btn.dataset.mode;
      document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b === btn));
      resetRepro();
    });
  });

  els.cardTokenBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (state.status !== 'idle') return;
    state.popoverOpen = !state.popoverOpen;
    renderRepro();
  });

  els.cardPopover.querySelectorAll('.pop-item').forEach((item) => {
    item.addEventListener('click', (e) => {
      e.stopPropagation();
      state.card = item.dataset.card;
      state.cardShort = item.dataset.short;
      state.popoverOpen = false;
      renderRepro();
    });
  });

  document.addEventListener('click', () => {
    if (state.popoverOpen) {
      state.popoverOpen = false;
      renderRepro();
    }
  });

  els.btnNotNow.addEventListener('click', () => {
    state.status = state.status === 'dismissed' ? 'idle' : 'dismissed';
    renderRepro();
  });

  els.btnPay.addEventListener('click', () => {
    if (state.status !== 'idle') return;
    if (state.mode === 'original') completePayment();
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

  const moveCursorTo = async (el, holdMs = 360) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.round(rect.left + rect.width / 2 - 12);
    const y = Math.round(rect.top + rect.height / 2 - 12);
    cursor.style.setProperty('--cx', `${x}px`);
    cursor.style.setProperty('--cy', `${y}px`);
    cursor.style.transform = `translate(${x}px, ${y}px)`;
    await wait(holdMs);
  };

  const clickWithCursor = async (el, postMs = 300) => {
    if (!el) return;
    await moveCursorTo(el, 360);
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
    document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === 'original'));
    document.querySelector('[data-tab="lab"]').click();
    resetRepro();

    // 1. Original: inline token swap + instant morph pay
    setCaption('REPRODUCTION', 'Inline card swap · Single-tap morph & ambient glow');
    await wait(500);
    await clickWithCursor(els.cardTokenBtn, 420);
    const appleCardOpt = els.cardPopover.querySelector('[data-card="Apple Card 4412"]');
    if (appleCardOpt) await clickWithCursor(appleCardOpt, 360);
    await clickWithCursor(els.btnPay, 1250);

    // 2. Safe Guard upgrade: Hold-to-Pay + 5s Undo
    setCaption('SAFE GUARD', 'Hold-to-confirm prevents accidental spend · 5s Undo');
    await clickWithCursor(document.getElementById('btn-mode-safe'), 350);
    await moveCursorTo(els.btnPay, 260);
    cursor.classList.add('clicking');
    startHold();
    await wait(720);
    cursor.classList.remove('clicking');
    await wait(1150);
    const undoBtn = els.btnPay.querySelector('.undo-inline-btn');
    if (undoBtn) await clickWithCursor(undoBtn, 600);

    // 3. Variation 1: Meeting Pulse
    setCaption('VARIATION 01', 'Meeting Pulse · Quick ETA chips without typing');
    await clickWithCursor(document.querySelector('[data-tab="variations"]'), 450);
    await clickWithCursor(document.getElementById('m-late'), 350);
    const eta10 = document.querySelector('[data-eta="+10 min"]');
    if (eta10) await clickWithCursor(eta10, 260);
    await clickWithCursor(document.getElementById('m-primary'), 1100);

    // 4. Variation 2: Deploy Guard
    setCaption('VARIATION 02', 'Deploy Guard · Inline canary swap + instant Rollback');
    await clickWithCursor(document.querySelector('[data-extrap="deploy"]'), 420);
    await clickWithCursor(document.getElementById('d-rollout'), 300);
    await clickWithCursor(document.getElementById('d-deploy'), 1150);

    // 5. Variation 3: Flight Rebook
    setCaption('VARIATION 03', 'Flight Rebook · Swap flight & seat inside one sentence');
    await clickWithCursor(document.querySelector('[data-extrap="flight"]'), 420);
    await clickWithCursor(document.getElementById('f-seat'), 300);
    await clickWithCursor(document.getElementById('f-confirm'), 1200);

    return 'DEMO_DIRECTOR_FINISHED';
  };
}

wireEvents();
renderRepro();
initDemoDirector();
