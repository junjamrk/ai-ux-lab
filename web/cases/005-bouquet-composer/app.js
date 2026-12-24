import {
  createFlowerSvg,
  createVaseSvg,
  createKraftBackSvg,
  createKraftFrontSvg,
  createAvatarSvg,
  createCareItemSvg,
} from './botanical-art.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function blurSwap(node, next) {
  if (!node || node.textContent === next) return;
  node.classList.add('is-swapping');
  clearTimeout(node._swapT);
  node._swapT = setTimeout(() => {
    node.textContent = next;
    node.classList.remove('is-swapping');
  }, 105);
}

// ==================== Sliding Segmented Control Helper ====================
function bindSlidingThumb(container, thumb, selector, padPx, onChange) {
  const buttons = Array.from(container.querySelectorAll(selector));
  function moveThumb(btn) {
    if (!btn || !thumb) return;
    const cRect = container.getBoundingClientRect();
    const bRect = btn.getBoundingClientRect();
    if (bRect.width === 0) return;
    thumb.style.width = `${bRect.width}px`;
    thumb.style.transform = `translateX(${bRect.left - cRect.left - padPx}px)`;
  }
  function setActive(btn) {
    buttons.forEach((b) => {
      const active = b === btn;
      b.classList.toggle('active', active);
      if (b.hasAttribute('aria-selected')) b.setAttribute('aria-selected', String(active));
    });
    moveThumb(btn);
  }
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      setActive(btn);
      onChange?.(btn);
    });
  });
  const sync = () => moveThumb(container.querySelector(`${selector}.active`) || buttons[0]);
  requestAnimationFrame(sync);
  window.addEventListener('resize', sync);
  return { setActive, sync, buttons };
}

// ==================== Botanical Catalog & Florist Layout Slots ====================
const FLOWERS = [
  { id: 'burgundy-dahlia', name: 'Dahlia', price: 6 },
  { id: 'coral-peony', name: 'Peony', price: 7 },
  { id: 'delphinium', name: 'Delphinium', price: 5 },
  { id: 'chamomile', name: 'Chamomile', price: 4 },
  { id: 'crimson-tulip', name: 'Tulip', price: 5 },
  { id: 'blush-rose', name: 'Garden Rose', price: 6 },
  { id: 'eucalyptus', name: 'Eucalyptus', price: 4 },
  { id: 'billy-ball', name: 'Craspedia', price: 3 },
  { id: 'purple-anemone', name: 'Anemone', price: 6 },
  { id: 'white-ranunculus', name: 'Ranunculus', price: 5 },
];

const FLOWER_MAP = Object.fromEntries(FLOWERS.map((f) => [f.id, f]));

// 11 curated florist positions pivoting strictly inside the 32px vase mouth (zero floating stems!)
const BOUQUET_SLOTS = [
  { neckX: 0, h: 196, rot: 0, scale: 1.04, z: 4 },       // 0: Focal center coral peony
  { neckX: -3, h: 242, rot: -6, scale: 0.92, z: 2 },     // 1: Tall rear delphinium
  { neckX: -6, h: 192, rot: -23, scale: 0.94, z: 5 },    // 2: Left tulip
  { neckX: 4, h: 218, rot: 17, scale: 0.92, z: 2 },      // 3: Rear-right chamomile
  { neckX: 5, h: 192, rot: 15, scale: 0.96, z: 6 },      // 4: Right-mid white ranunculus
  { neckX: 1, h: 158, rot: 4, scale: 0.96, z: 8 },       // 5: Front-center purple anemone
  { neckX: -5, h: 158, rot: -14, scale: 1.02, z: 9 },    // 6: Front-left blush rose
  { neckX: -7, h: 232, rot: -31, scale: 0.92, z: 1 },    // 7: Far-left eucalyptus arc
  { neckX: -8, h: 174, rot: -33, scale: 0.88, z: 6 },    // 8: Left accent billy ball
  { neckX: 8, h: 184, rot: 29, scale: 0.96, z: 7 },      // 9: Far-right burgundy dahlia
  { neckX: 6, h: 148, rot: 18, scale: 0.96, z: 10 },     // 10: Front-right white ranunculus
];

const INITIAL_STEMS = [
  'coral-peony',
  'delphinium',
  'crimson-tulip',
  'chamomile',
  'white-ranunculus',
  'purple-anemone',
];

const DICE_PRESETS = [
  ['coral-peony', 'delphinium', 'crimson-tulip', 'chamomile', 'white-ranunculus', 'purple-anemone', 'blush-rose', 'eucalyptus', 'billy-ball', 'burgundy-dahlia', 'white-ranunculus'],
  ['blush-rose', 'eucalyptus', 'chamomile', 'white-ranunculus', 'billy-ball', 'coral-peony'],
  ['burgundy-dahlia', 'crimson-tulip', 'white-ranunculus', 'eucalyptus', 'purple-anemone', 'blush-rose', 'delphinium'],
  ['coral-peony', 'blush-rose', 'chamomile', 'billy-ball', 'eucalyptus', 'white-ranunculus', 'crimson-tulip', 'purple-anemone'],
];

const RECIPIENTS = [
  { key: 'mum', title: 'For Mum', nextBtn: 'Send some to Maya', reply1: "Oh, they're gorgeous!", reply2: 'You remembered the peonies.' },
  { key: 'maya', title: 'For Maya', nextBtn: 'Send some to Mum', reply1: 'Wait, these are stunning!', reply2: 'Just put them on my desk.' },
];

// ==================== REPRODUCTION CONTROLLER ====================
const reproScreen = document.getElementById('repro-screen');
const reproAvatar = document.getElementById('repro-avatar');
const reproChatAvatar = document.getElementById('repro-chat-avatar');
const reproTitle = document.getElementById('repro-title');
const reproSub = document.getElementById('repro-sub');
const reproPrice = document.getElementById('repro-price');
const btnWrap = document.getElementById('btn-wrap');
const btnUnwrap = document.getElementById('btn-unwrap');
const reproNoteInput = document.getElementById('repro-note-input');
const reproBalancePill = document.getElementById('repro-balance-pill');
const reproChannelPill = document.getElementById('repro-channel-pill');
const reproPluckHint = document.getElementById('repro-pluck-hint');
const reproStemsLayer = document.getElementById('repro-stems-layer');
const reproVaseViewport = document.getElementById('repro-vase-viewport');
const reproVaseTrack = document.getElementById('repro-vase-track');
const reproVaseDots = document.getElementById('repro-vase-dots');
const reproFlickBundle = document.getElementById('repro-flick-bundle');
const reproFlickCue = document.getElementById('repro-flick-cue');
const reproFlickLabel = document.getElementById('repro-flick-label');
const reproTensionTrack = document.getElementById('repro-tension-track');
const reproTensionFill = document.getElementById('repro-tension-fill');
const reproUndoToast = document.getElementById('repro-undo-toast');
const reproUndoText = document.getElementById('repro-undo-text');
const btnUndoSend = document.getElementById('btn-undo-send');
const reproStemTray = document.getElementById('repro-stem-tray');
const btnDice = document.getElementById('btn-dice');
const btnVaseMode = document.getElementById('btn-vase-mode');
const btnSendMaya = document.getElementById('btn-send-maya');
const reproChatB2 = document.getElementById('repro-chat-b2');

const reproState = {
  phase: 'compose', // compose | wrap | sending | arrived
  mode: 'pro',      // original | pro
  recipientIdx: 0,
  vaseIdx: 0,
  vasePickerOpen: false,
  channel: 'irl',   // irl | digital
  stems: [...INITIAL_STEMS],
  diceIdx: 0,
  sendTimer: null,
};

// Mount static avatars, kraft wrap, and vases ONCE
function mountAvatarInto(target, person) {
  while (target.firstChild) target.removeChild(target.firstChild);
  target.appendChild(createAvatarSvg(person));
}
mountAvatarInto(reproAvatar, 'mum');
mountAvatarInto(reproChatAvatar, 'mum');

document.getElementById('repro-wrap-back').appendChild(createKraftBackSvg());
document.getElementById('repro-wrap-front').appendChild(createKraftFrontSvg());

const vaseSlides = Array.from(reproVaseTrack.querySelectorAll('.vase-slide'));
vaseSlides.forEach((slide, idx) => {
  slide.appendChild(createVaseSvg(idx));
  slide.addEventListener('click', () => {
    if (reproState.phase !== 'compose') return;
    if (reproState.vasePickerOpen) {
      setVase(idx);
      setVasePickerOpen(false);
    } else {
      setVase((reproState.vaseIdx + 1) % 3);
    }
  });
});

// Mount 11 persistent stem slots (converging cleanly into the single vase mouth!)
const stemSlotEls = BOUQUET_SLOTS.map((cfg, slotIndex) => {
  const slot = el('div', 'stem-slot');
  slot.style.setProperty('--neck-x', `${cfg.neckX}px`);
  slot.style.setProperty('--stem-h', `${cfg.h}px`);
  slot.style.setProperty('--stem-rot', `${cfg.rot}deg`);
  slot.style.setProperty('--stem-scale', String(cfg.scale));
  slot.style.zIndex = String(cfg.z);
  slot.dataset.slot = String(slotIndex);

  slot.addEventListener('click', (e) => {
    e.stopPropagation();
    if (reproState.mode !== 'pro' || reproState.phase !== 'compose') return;
    if (slotIndex < reproState.stems.length && reproState.stems.length > 1) {
      reproState.stems.splice(slotIndex, 1);
      syncBouquetUI();
    }
  });

  reproStemsLayer.appendChild(slot);
  return { el: slot, currentKind: null };
});

// Mount persistent bottom botanical tray ONCE
const trayButtons = new Map();
FLOWERS.forEach((flower) => {
  const btn = el('button', 'tray-stem-btn');
  btn.type = 'button';
  btn.setAttribute('aria-label', `Add ${flower.name}`);
  btn.appendChild(createFlowerSvg(flower.id, { compact: true }));
  const dot = el('span', 'tray-count-dot tabular', '0');
  btn.appendChild(dot);

  btn.addEventListener('click', () => {
    if (reproState.phase !== 'compose') return;
    addStem(flower.id);
  });

  reproStemTray.appendChild(btn);
  trayButtons.set(flower.id, { btn, dot });
});

function calcBouquetPrice() {
  if (reproState.channel === 'digital' && reproState.mode === 'pro') return 0;
  const vaseCost = reproState.vaseIdx === 1 ? 8 : 6;
  const stemSum = reproState.stems.reduce((sum, id) => sum + (FLOWER_MAP[id]?.price || 5), 0);
  return vaseCost + stemSum;
}

function syncBouquetUI() {
  const count = reproState.stems.length;
  const price = calcBouquetPrice();
  const rec = RECIPIENTS[reproState.recipientIdx];

  // Sync persistent 11 slots without wiping container
  stemSlotEls.forEach((slotObj, i) => {
    const kind = reproState.stems[i];
    if (kind) {
      if (slotObj.currentKind !== kind) {
        while (slotObj.el.firstChild) slotObj.el.removeChild(slotObj.el.firstChild);
        slotObj.el.appendChild(createFlowerSvg(kind));
        slotObj.currentKind = kind;
      }
      // Subtle center hero adjustment if only 1 stem
      if (count === 1 && i === 0) {
        slotObj.el.style.setProperty('--stem-h', '224px');
        slotObj.el.style.setProperty('--stem-scale', '1.1');
      } else {
        slotObj.el.style.setProperty('--stem-h', `${BOUQUET_SLOTS[i].h}px`);
        slotObj.el.style.setProperty('--stem-scale', String(BOUQUET_SLOTS[i].scale));
      }
      requestAnimationFrame(() => slotObj.el.classList.add('active'));
    } else {
      slotObj.el.classList.remove('active');
    }
  });

  // Update tray counters
  const freq = {};
  reproState.stems.forEach((id) => { freq[id] = (freq[id] || 0) + 1; });
  for (const [id, { dot }] of trayButtons.entries()) {
    const n = freq[id] || 0;
    dot.textContent = String(n);
    dot.classList.toggle('visible', n > 0);
  }

  // Header & price
  if (reproState.phase === 'arrived') {
    blurSwap(reproTitle, 'Arrived');
    blurSwap(reproSub, 'Today, 11:42');
  } else {
    blurSwap(reproTitle, rec.title);
    const deliveryTxt = reproState.channel === 'digital' && reproState.mode === 'pro' ? 'instant card' : 'by noon';
    blurSwap(reproSub, `${count} ${count === 1 ? 'stem' : 'stems'}, ${deliveryTxt}`);
  }

  reproPrice.textContent = price === 0 ? 'Free' : `$${price}`;
  btnWrap.classList.toggle('hidden', count === 0);

  // Studio Pro balance pill
  reproBalancePill.classList.remove('tone-balanced', 'tone-full');
  if (count <= 3) {
    reproBalancePill.textContent = `Minimal · ${count}/11`;
  } else if (count <= 9) {
    reproBalancePill.textContent = `Balanced · ${count}/11`;
    reproBalancePill.classList.add('tone-balanced');
  } else {
    reproBalancePill.textContent = `Lush · ${count}/11`;
    reproBalancePill.classList.add('tone-full');
  }

  reproChannelPill.textContent = reproState.channel === 'irl' ? 'IRL Florist · Noon' : 'Digital Card · Free';
  reproPluckHint.classList.toggle('show', reproState.mode === 'pro' && reproState.phase === 'compose' && !reproState.vasePickerOpen && count > 1);
}

function addStem(flowerId) {
  if (reproState.stems.length >= BOUQUET_SLOTS.length) {
    // Rotate oldest accent out gracefully when at cap
    reproState.stems.shift();
  }
  reproState.stems.push(flowerId);
  syncBouquetUI();
}

function setVase(idx) {
  reproState.vaseIdx = idx;
  const step = reproState.vasePickerOpen ? 132 : 294;
  reproVaseTrack.style.transform = `translateX(${-idx * step}px)`;
  reproVaseDots.querySelectorAll('.vase-dot').forEach((d, i) => d.classList.toggle('active', i === idx));
  syncBouquetUI();
}

function setVasePickerOpen(open) {
  reproState.vasePickerOpen = open;
  reproVaseViewport.classList.toggle('peeking', open);
  reproVaseDots.classList.toggle('visible', open);
  btnVaseMode.classList.toggle('active-ring', open);
  setVase(reproState.vaseIdx);
}

function setReproPhase(nextPhase) {
  clearTimeout(reproState.sendTimer);
  reproState.phase = nextPhase;
  reproScreen.dataset.phase = nextPhase;
  reproFlickBundle.style.transform = '';
  reproTensionTrack.classList.remove('visible');
  reproTensionFill.style.width = '0%';
  reproTensionFill.classList.remove('locked');
  reproFlickLabel.textContent = 'Flick it up to send';

  if (nextPhase !== 'compose') setVasePickerOpen(false);
  if (nextPhase !== 'sending') reproUndoToast.classList.remove('visible');

  // Dynamic dock button label
  const nextDockBtn = document.getElementById('btn-repro-next');
  if (nextPhase === 'compose') nextDockBtn.textContent = 'Wrap & Flick';
  else if (nextPhase === 'wrap') nextDockBtn.textContent = 'Flick Up';
  else nextDockBtn.textContent = 'Compose New';

  syncBouquetUI();
}

function triggerSendFlight() {
  const rec = RECIPIENTS[reproState.recipientIdx];
  setReproPhase('sending');

  if (reproState.mode === 'pro') {
    reproUndoText.textContent = `Sending to ${rec.key === 'mum' ? 'Mum' : 'Maya'} · ${reproState.channel === 'irl' ? 'Noon' : 'Now'}`;
    reproUndoToast.classList.add('visible');
    reproState.sendTimer = setTimeout(() => {
      reproUndoToast.classList.remove('visible');
      setReproPhase('arrived');
    }, 2400);
  } else {
    reproState.sendTimer = setTimeout(() => {
      setReproPhase('arrived');
    }, 760);
  }
}

// Real Pointer Drag Flick-Up Physics on Wrapped Bouquet
function bindFlickGesture(bundleEl, screenEl, tensionTrack, tensionFill, labelEl, onLaunch) {
  let dragging = false;
  let startY = 0;
  let dy = 0;

  bundleEl.addEventListener('pointerdown', (e) => {
    if (screenEl.dataset.phase !== 'wrap') return;
    dragging = true;
    startY = e.clientY;
    dy = 0;
    bundleEl.classList.add('dragging');
    bundleEl.setPointerCapture?.(e.pointerId);
    if (tensionTrack) tensionTrack.classList.add('visible');
  });

  bundleEl.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    dy = Math.min(24, e.clientY - startY);
    const pull = Math.max(0, -dy);
    const threshold = screenEl.dataset.mode === 'original' ? 38 : 78;
    const pct = Math.min(100, Math.round((pull / threshold) * 100));
    bundleEl.style.transform = `translateY(${-20 + dy * 0.72}px) scale(${0.92 - pull * 0.0005})`;
    if (tensionFill) {
      tensionFill.style.width = `${pct}%`;
      tensionFill.classList.toggle('locked', pct >= 100);
    }
    if (labelEl) {
      labelEl.textContent = pct >= 100 ? 'Release to send' : (screenEl.dataset.mode === 'original' ? 'Flick it up to send' : 'Pull higher to lock');
    }
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    bundleEl.classList.remove('dragging');
    const pull = Math.max(0, -dy);
    const threshold = screenEl.dataset.mode === 'original' ? 38 : 78;
    if (pull >= threshold) {
      onLaunch();
    } else {
      bundleEl.style.transform = '';
      if (tensionTrack) tensionTrack.classList.remove('visible');
      if (tensionFill) {
        tensionFill.style.width = '0%';
        tensionFill.classList.remove('locked');
      }
      if (labelEl) labelEl.textContent = 'Flick it up to send';
    }
  };

  bundleEl.addEventListener('pointerup', endDrag);
  bundleEl.addEventListener('pointercancel', endDrag);
}

bindFlickGesture(reproFlickBundle, reproScreen, reproTensionTrack, reproTensionFill, reproFlickLabel, triggerSendFlight);

// Wire Reproduction buttons
btnWrap.addEventListener('click', () => setReproPhase('wrap'));
btnUnwrap.addEventListener('click', () => setReproPhase('compose'));
reproFlickCue.addEventListener('click', () => {
  if (reproState.phase === 'wrap') triggerSendFlight();
});
btnUndoSend.addEventListener('click', () => {
  clearTimeout(reproState.sendTimer);
  setReproPhase('wrap');
});

btnDice.addEventListener('click', () => {
  reproState.diceIdx = (reproState.diceIdx + 1) % DICE_PRESETS.length;
  reproState.stems = [...DICE_PRESETS[reproState.diceIdx]];
  syncBouquetUI();
});

btnVaseMode.addEventListener('click', () => {
  setVasePickerOpen(!reproState.vasePickerOpen);
});

reproVaseDots.querySelectorAll('.vase-dot').forEach((dot) => {
  dot.addEventListener('click', () => setVase(Number(dot.dataset.vase)));
});

reproChannelPill.addEventListener('click', () => {
  reproState.channel = reproState.channel === 'irl' ? 'digital' : 'irl';
  syncBouquetUI();
});

btnSendMaya.addEventListener('click', () => {
  reproState.recipientIdx = (reproState.recipientIdx + 1) % RECIPIENTS.length;
  const rec = RECIPIENTS[reproState.recipientIdx];
  mountAvatarInto(reproAvatar, rec.key);
  mountAvatarInto(reproChatAvatar, rec.key);
  document.querySelector('#repro-arrived-dock .b1').textContent = rec.reply1;
  reproChatB2.textContent = rec.reply2;
  btnSendMaya.textContent = rec.nextBtn;
  reproNoteInput.value = '';
  reproState.stems = [...INITIAL_STEMS];
  setReproPhase('compose');
});

// Dock Controls for Reproduction
const modeSegCtrl = bindSlidingThumb(
  document.getElementById('repro-mode-seg'),
  document.getElementById('repro-mode-thumb'),
  '.mini-seg-btn',
  2.5,
  (btn) => {
    reproState.mode = btn.dataset.mode;
    reproScreen.dataset.mode = reproState.mode;
    syncBouquetUI();
  }
);

document.getElementById('btn-repro-next').addEventListener('click', () => {
  if (reproState.phase === 'compose') {
    if (!reproNoteInput.value) reproNoteInput.value = 'Happy birthday, Mum';
    setReproPhase('wrap');
  } else if (reproState.phase === 'wrap') {
    triggerSendFlight();
  } else {
    setReproPhase('compose');
  }
});

document.getElementById('btn-repro-reset').addEventListener('click', () => {
  clearTimeout(reproState.sendTimer);
  reproState.recipientIdx = 0;
  mountAvatarInto(reproAvatar, 'mum');
  mountAvatarInto(reproChatAvatar, 'mum');
  reproState.stems = [...INITIAL_STEMS];
  reproState.channel = 'irl';
  reproNoteInput.value = '';
  setVase(0);
  setReproPhase('compose');
});

// ==================== 3 PERSISTENT CROSS-DOMAIN VARIATIONS ====================
function buildVariationPhone(host, cfg) {
  const screen = el('div', 'phone-screen');
  screen.dataset.phase = 'compose';
  screen.dataset.mode = 'pro';

  // Status bar
  const sb = el('div', 'ios-statusbar');
  sb.setAttribute('aria-hidden', 'true');
  sb.append(el('span', 'ios-time tabular', '9:41'), el('span', 'ios-island'));
  const icons = el('span', 'ios-icons');
  icons.appendChild(el('span', '', '5G'));
  icons.style.fontSize = '10px';
  icons.style.fontWeight = '600';
  sb.appendChild(icons);
  screen.appendChild(sb);

  // Header
  const header = el('div', 'app-header');
  const hRow = el('div', 'header-compose-row');
  const recGroup = el('div', 'recipient-group');
  const av = el('div', 'recipient-avatar');
  av.appendChild(createAvatarSvg(cfg.person));
  const recCopy = el('div', 'recipient-copy');
  const titleEl = el('div', 'recipient-title blur-swap', cfg.title);
  const subEl = el('div', 'recipient-sub tabular blur-swap', '');
  recCopy.append(titleEl, subEl);
  recGroup.append(av, recCopy);

  const ctaBtn = el('button', 'wrap-cta tabular');
  ctaBtn.type = 'button';
  const ctaVerb = el('span', 'wrap-cta-verb', cfg.wrapVerb);
  const ctaMeta = el('span', 'wrap-cta-price', '');
  ctaBtn.append(ctaVerb, ctaMeta);
  hRow.append(recGroup, ctaBtn);

  const wrapRow = el('div', 'header-wrap-row');
  const noteInput = el('input', 'note-input');
  noteInput.type = 'text';
  noteInput.placeholder = cfg.notePlaceholder;
  noteInput.value = cfg.defaultNote;
  const closeBtn = el('button', 'circle-icon-btn');
  closeBtn.type = 'button';
  closeBtn.textContent = '×';
  closeBtn.style.fontSize = '16px';
  wrapRow.append(noteInput, closeBtn);

  header.append(hRow, wrapRow);
  screen.appendChild(header);

  // Stage
  const stage = el('div', 'bouquet-stage');
  const bundle = el('div', 'flick-bundle');
  bundle.style.height = '310px';
  const visualWrap = el('div', 'var-stage-visual');
  bundle.appendChild(visualWrap);
  stage.appendChild(bundle);

  const flickCue = el('div', 'flick-cue');
  const tTrack = el('div', 'tension-track');
  const tFill = el('span', 'tension-fill');
  tTrack.appendChild(tFill);
  const fLabel = el('span', 'flick-label', cfg.flickCue);
  flickCue.append(tTrack, fLabel);
  stage.appendChild(flickCue);

  const undoToast = el('div', 'undo-toast');
  const undoTxt = el('span', 'undo-toast-text', cfg.sendingLabel);
  const undoBtn = el('button', 'undo-toast-btn', 'Undo');
  undoBtn.type = 'button';
  undoToast.append(undoTxt, undoBtn);
  stage.appendChild(undoToast);

  screen.appendChild(stage);

  // Bottom area: ingredient tray + arrived dock
  const bottom = el('div', 'bottom-tray-area');
  bottom.style.height = '106px';
  const tray = el('div', 'var-tray');
  bottom.appendChild(tray);

  const arrived = el('div', 'arrived-dock');
  const cStack = el('div', 'chat-stack');
  const cAv = el('div', 'chat-avatar');
  cAv.appendChild(createAvatarSvg(cfg.person));
  const cBubbles = el('div', 'chat-bubbles');
  cBubbles.append(el('div', 'chat-bubble b1', cfg.reply1), el('div', 'chat-bubble b2', cfg.reply2));
  cStack.append(cAv, cBubbles);
  const nextBtn = el('button', 'next-cta', cfg.nextCta);
  nextBtn.type = 'button';
  arrived.append(cStack, nextBtn);
  bottom.appendChild(arrived);
  screen.appendChild(bottom);

  screen.appendChild(el('div', 'ios-home-bar'));
  host.appendChild(screen);

  // State & domain-specific persistent stage DOM
  const vState = {
    phase: 'compose',
    vesselIdx: 0,
    selected: new Set(cfg.initialIds),
    timer: null,
  };

  let syncVisual = () => {};

  if (cfg.kind === 'matcha') {
    const vessel = el('div', 'cup-vessel');
    vessel.dataset.vessel = '0';
    const body = el('div', 'cup-body');
    const lid = el('div', 'cup-lid');
    const sleeve = el('div', 'cup-sleeve');
    const sTitle = el('span', 'cup-sleeve-title', 'FOR ALEX');
    const sNote = el('span', 'cup-sleeve-note', cfg.defaultNote);
    sleeve.append(sTitle, sNote);
    noteInput.addEventListener('input', () => { sNote.textContent = noteInput.value || cfg.defaultNote; });

    const layerMap = new Map();
    cfg.items.forEach((item) => {
      const layer = el('div', `cup-layer${item.lightInk ? ' light-ink' : ''}`);
      layer.style.background = item.color;
      layer.style.setProperty('--layer-h', `${item.height}px`);
      layer.appendChild(el('span', 'cup-layer-label', item.name));
      layer.addEventListener('click', () => {
        if (vState.phase !== 'compose' || vState.selected.size <= 1) return;
        vState.selected.delete(item.id);
        syncAll();
      });
      body.appendChild(layer);
      layerMap.set(item.id, layer);
    });
    vessel.append(body, lid, sleeve);
    visualWrap.appendChild(vessel);

    syncVisual = () => {
      vessel.dataset.vessel = String(vState.vesselIdx);
      for (const [id, layer] of layerMap.entries()) {
        layer.classList.toggle('active', vState.selected.has(id));
      }
    };
  } else if (cfg.kind === 'vinyl') {
    const assembly = el('div', 'vinyl-assembly');
    const disc = el('div', 'vinyl-disc');
    disc.dataset.vessel = '0';
    const grooveMap = new Map();
    cfg.items.forEach((item, idx) => {
      const size = 90 + idx * 17;
      const g = el('span', 'vinyl-groove');
      g.style.width = `${size}px`;
      g.style.height = `${size}px`;
      g.style.setProperty('--groove-color', item.color);
      disc.appendChild(g);
      grooveMap.set(item.id, g);
    });
    const center = el('div', 'vinyl-center-label');
    center.append(el('span', 'vinyl-spindle'), el('span', 'vinyl-side-txt', 'SIDE A'));
    disc.appendChild(center);

    const jacket = el('div', 'vinyl-jacket');
    jacket.appendChild(el('span', 'vinyl-obi', 'SIDE A'));
    const jCopy = el('div', 'vinyl-jacket-copy');
    const jTitle = el('span', 'vinyl-jacket-title', cfg.defaultNote);
    const jSub = el('span', 'vinyl-jacket-sub tabular', '');
    jCopy.append(jTitle, jSub);
    jacket.appendChild(jCopy);
    noteInput.addEventListener('input', () => { jTitle.textContent = noteInput.value || cfg.defaultNote; });

    assembly.append(disc, jacket);
    visualWrap.appendChild(assembly);

    syncVisual = () => {
      disc.dataset.vessel = String(vState.vesselIdx);
      for (const [id, g] of grooveMap.entries()) {
        g.classList.toggle('active', vState.selected.has(id));
      }
      jSub.textContent = `${vState.selected.size} tracks · custom press`;
    };
  } else {
    const box = el('div', 'parcel-box');
    box.dataset.vessel = '0';
    const cavity = el('div', 'parcel-cavity');
    const slotMap = new Map();
    cfg.items.forEach((item) => {
      const sl = el('div', 'parcel-slot');
      sl.append(createCareItemSvg(item.icon), el('span', 'parcel-slot-name', item.short));
      sl.addEventListener('click', () => {
        if (vState.phase !== 'compose' || vState.selected.size <= 1) return;
        vState.selected.delete(item.id);
        syncAll();
      });
      cavity.appendChild(sl);
      slotMap.set(item.id, sl);
    });
    const lid = el('div', 'parcel-lid');
    lid.append(el('span', 'parcel-twine-h'), el('span', 'parcel-twine-v'), el('span', 'wax-seal', 'L'));
    const pTag = el('span', 'parcel-tag', cfg.defaultNote);
    lid.appendChild(pTag);
    noteInput.addEventListener('input', () => { pTag.textContent = noteInput.value || cfg.defaultNote; });

    box.append(cavity, lid);
    visualWrap.appendChild(box);

    syncVisual = () => {
      box.dataset.vessel = String(vState.vesselIdx);
      for (const [id, sl] of slotMap.entries()) {
        sl.classList.toggle('filled', vState.selected.has(id));
      }
    };
  }

  // Mount persistent ingredient buttons in tray
  const ingBtnMap = new Map();
  cfg.items.forEach((item) => {
    const btn = el('button', 'var-ing-btn');
    btn.type = 'button';
    const sw = el('span', 'var-ing-swatch');
    sw.style.background = item.swatch || item.color;
    btn.append(sw, el('span', 'var-ing-name', item.short || item.name), el('span', 'var-ing-sub tabular', item.sub));
    btn.addEventListener('click', () => {
      if (vState.phase !== 'compose') return;
      if (vState.selected.has(item.id)) {
        if (vState.selected.size > 1) vState.selected.delete(item.id);
      } else {
        vState.selected.add(item.id);
      }
      syncAll();
    });
    tray.appendChild(btn);
    ingBtnMap.set(item.id, btn);
  });

  function syncAll() {
    syncVisual();
    for (const [id, btn] of ingBtnMap.entries()) {
      btn.classList.toggle('picked', vState.selected.has(id));
    }
    const itemsPicked = cfg.items.filter((i) => vState.selected.has(i.id));
    if (vState.phase === 'arrived') {
      blurSwap(titleEl, cfg.arrivedTitle);
      blurSwap(subEl, cfg.arrivedSub);
    } else {
      blurSwap(titleEl, cfg.title);
      blurSwap(subEl, cfg.formatSub(itemsPicked, vState.vesselIdx));
    }
    ctaMeta.textContent = cfg.formatMeta(itemsPicked);
  }

  function setPhase(next) {
    clearTimeout(vState.timer);
    vState.phase = next;
    screen.dataset.phase = next;
    bundle.style.transform = '';
    tTrack.classList.remove('visible');
    tFill.style.width = '0%';
    tFill.classList.remove('locked');
    fLabel.textContent = cfg.flickCue;
    if (next !== 'sending') undoToast.classList.remove('visible');
    syncAll();
  }

  function launch() {
    setPhase('sending');
    undoToast.classList.add('visible');
    vState.timer = setTimeout(() => {
      undoToast.classList.remove('visible');
      setPhase('arrived');
    }, 1350);
  }

  bindFlickGesture(bundle, screen, tTrack, tFill, fLabel, launch);
  ctaBtn.addEventListener('click', () => setPhase('wrap'));
  closeBtn.addEventListener('click', () => setPhase('compose'));
  flickCue.addEventListener('click', () => { if (vState.phase === 'wrap') launch(); });
  undoBtn.addEventListener('click', () => setPhase('wrap'));
  nextBtn.addEventListener('click', () => reset());

  function reset() {
    vState.selected = new Set(cfg.initialIds);
    vState.vesselIdx = 0;
    noteInput.value = cfg.defaultNote;
    setPhase('compose');
  }

  syncAll();

  return {
    getPhase: () => vState.phase,
    setPhase,
    launch,
    reset,
    nextVessel: () => {
      vState.vesselIdx = (vState.vesselIdx + 1) % 3;
      syncAll();
    },
    toggleItem: (id, on) => {
      if (on) vState.selected.add(id);
      else vState.selected.delete(id);
      syncAll();
    },
  };
}

const MATCHA_CFG = {
  kind: 'matcha',
  person: 'alex',
  title: 'For Alex',
  wrapVerb: 'Seal',
  notePlaceholder: 'Write on the cup',
  defaultNote: 'Good luck today!',
  flickCue: 'Flick up to send coffee',
  sendingLabel: 'Sending order · Counter 2',
  arrivedTitle: 'Ready Now',
  arrivedSub: 'Counter #2 · Cup 14',
  reply1: 'Wait, oat milk + yuzu?!',
  reply2: "You're a lifesaver.",
  nextCta: 'Treat Maya next',
  initialIds: ['oat', 'matcha', 'ice'],
  items: [
    { id: 'oat', name: 'Oat Milk', short: 'Oat Milk', sub: '$1.50', price: 1.5, color: 'linear-gradient(180deg, #f3ece0, #e5dac6)', lightInk: true, height: 42 },
    { id: 'matcha', name: 'Ceremonial Matcha', short: 'Matcha', sub: '$3.50', price: 3.5, color: 'linear-gradient(180deg, #65a30d, #3f6212)', height: 38 },
    { id: 'espresso', name: 'Espresso Shot', short: 'Espresso', sub: '$1.50', price: 1.5, color: 'linear-gradient(180deg, #5c3317, #2c1507)', height: 24 },
    { id: 'ice', name: 'Clear Ice', short: 'Ice Cubes', sub: 'Free', price: 0, color: 'linear-gradient(180deg, rgba(219,234,254,0.85), rgba(147,197,253,0.45))', lightInk: true, height: 22 },
    { id: 'yuzu', name: 'Yuzu Honey', short: 'Yuzu', sub: '$1.00', price: 1.0, color: 'linear-gradient(180deg, #fde047, #eab308)', lightInk: true, height: 20 },
    { id: 'foam', name: 'Vanilla Foam', short: 'Cold Foam', sub: '$1.00', price: 1.0, color: 'linear-gradient(180deg, #ffffff, #f3f1ea)', lightInk: true, height: 26 },
  ],
  formatSub: (picked, vIdx) => `${picked.length} layers · ${['Glass', 'Ceramic', 'Flask'][vIdx]}`,
  formatMeta: (picked) => `$${(1.5 + picked.reduce((a, b) => a + b.price, 0)).toFixed(2)}`,
};

const VINYL_CFG = {
  kind: 'vinyl',
  person: 'maya',
  title: 'For Maya',
  wrapVerb: 'Press',
  notePlaceholder: 'Name Side A',
  defaultNote: 'Late Night Drives',
  flickCue: 'Flick up to drop record',
  sendingLabel: 'Pressing Side A · Obi Seal',
  arrivedTitle: 'Spinning Now',
  arrivedSub: 'Side A · Track 01',
  reply1: 'Listening right now!',
  reply2: 'Track 3 hit so hard.',
  nextCta: 'Press one for Leo',
  initialIds: ['t1', 't2', 't3'],
  items: [
    { id: 't1', short: 'Midnight', sub: '3:42', mins: 3.7, color: 'rgba(251, 191, 36, 0.72)', swatch: '#f59e0b' },
    { id: 't2', short: 'Kyoto 2AM', sub: '4:10', mins: 4.16, color: 'rgba(96, 165, 250, 0.75)', swatch: '#3b82f6' },
    { id: 't3', short: 'Velvet', sub: '2:58', mins: 2.96, color: 'rgba(244, 114, 182, 0.75)', swatch: '#ec4899' },
    { id: 't4', short: 'Coastline', sub: '3:55', mins: 3.92, color: 'rgba(52, 211, 153, 0.75)', swatch: '#10b981' },
    { id: 't5', short: 'Soft Focus', sub: '3:18', mins: 3.3, color: 'rgba(167, 139, 250, 0.78)', swatch: '#8b5cf6' },
    { id: 't6', short: 'Afterglow', sub: '4:04', mins: 4.06, color: 'rgba(248, 113, 113, 0.78)', swatch: '#ef4444' },
  ],
  formatSub: (picked, vIdx) => `${picked.length} tracks · ${['Jet Black', 'Amber', 'Cobalt'][vIdx]}`,
  formatMeta: (picked) => `${Math.round(picked.reduce((a, b) => a + b.mins, 0))}m`,
};

const CAREBOX_CFG = {
  kind: 'carebox',
  person: 'leo',
  title: 'For Leo',
  wrapVerb: 'Seal',
  notePlaceholder: 'Write a gift tag',
  defaultNote: 'Take a breath',
  flickCue: 'Flick up to dispatch box',
  sendingLabel: 'Sealing wax · Courier 2h',
  arrivedTitle: 'Delivered',
  arrivedSub: 'Doorstep · 14:20',
  reply1: 'Just opened the box!',
  reply2: 'That cedar candle smells unreal.',
  nextCta: 'Pack one for Sam',
  initialIds: ['candle', 'chocolate', 'polaroid'],
  items: [
    { id: 'candle', icon: 'candle', short: 'Candle', sub: '$18', price: 18, swatch: '#dfd5c3' },
    { id: 'chocolate', icon: 'chocolate', short: 'Cacao', sub: '$9', price: 9, swatch: '#5b3420' },
    { id: 'matcha', icon: 'matcha', short: 'Matcha', sub: '$16', price: 16, swatch: '#4d7c4f' },
    { id: 'polaroid', icon: 'polaroid', short: 'Print', sub: '$6', price: 6, swatch: '#60a5fa' },
    { id: 'cream', icon: 'cream', short: 'Balm', sub: '$14', price: 14, swatch: '#f3d8ce' },
    { id: 'tea', icon: 'tea', short: 'Chamomile', sub: '$11', price: 11, swatch: '#f59e0b' },
  ],
  formatSub: (picked, vIdx) => `${picked.length} items · ${['Kraft', 'Sage', 'Charcoal'][vIdx]}`,
  formatMeta: (picked) => `$${picked.reduce((a, b) => a + b.price, 0)}`,
};

const varInstances = {
  matcha: buildVariationPhone(document.getElementById('var-host-matcha'), MATCHA_CFG),
  vinyl: buildVariationPhone(document.getElementById('var-host-vinyl'), VINYL_CFG),
  carebox: buildVariationPhone(document.getElementById('var-host-carebox'), CAREBOX_CFG),
};

let activeVar = 'matcha';

const navCtrl = bindSlidingThumb(
  document.getElementById('top-nav'),
  document.getElementById('nav-seg-thumb'),
  '.nav-pill',
  3,
  (btn) => {
    const tab = btn.dataset.tab;
    document.getElementById('panel-lab').classList.toggle('active', tab === 'lab');
    document.getElementById('panel-variations').classList.toggle('active', tab === 'variations');
    if (tab === 'variations') requestAnimationFrame(() => varSegCtrl.sync());
    else requestAnimationFrame(() => modeSegCtrl.sync());
  }
);

const varSegCtrl = bindSlidingThumb(
  document.getElementById('var-seg'),
  document.getElementById('var-seg-thumb'),
  '.var-pill',
  3,
  (btn) => {
    activeVar = btn.dataset.var;
    document.querySelectorAll('.var-screen-pane').forEach((p) => {
      p.classList.toggle('active', p.dataset.pane === activeVar);
    });
  }
);

document.getElementById('btn-var-action').addEventListener('click', () => {
  const inst = varInstances[activeVar];
  const ph = inst.getPhase();
  if (ph === 'compose') inst.setPhase('wrap');
  else if (ph === 'wrap') inst.launch();
  else inst.reset();
});

document.getElementById('btn-var-vessel').addEventListener('click', () => {
  varInstances[activeVar].nextVessel();
});

document.getElementById('btn-var-reset').addEventListener('click', () => {
  varInstances[activeVar].reset();
});

// Initial sync
setVase(0);
syncBouquetUI();

// ==================== Auto-Director Sequence for 1080p MP4 Capture (?demo=1) ====================
window.__playDemoDirector = async function () {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // Act 1: Start on Reproduction (Studio Pro) with 4 clean stems in Cobalt ceramic vase
  navCtrl.buttons[0].click();
  modeSegCtrl.buttons[1].click();
  reproState.stems = ['coral-peony', 'delphinium', 'crimson-tulip', 'chamomile'];
  reproNoteInput.value = '';
  setVase(0);
  setReproPhase('compose');
  await sleep(650);

  // Add stems organically one by one
  for (const id of ['white-ranunculus', 'purple-anemone', 'blush-rose', 'eucalyptus']) {
    addStem(id);
    await sleep(360);
  }

  // Open Vase Carousel & glide Cobalt -> Fluted Ivory -> Raw Terracotta
  setVasePickerOpen(true);
  await sleep(480);
  setVase(1);
  await sleep(580);
  setVase(2);
  await sleep(600);
  setVasePickerOpen(false);
  await sleep(320);

  // Top off editorial bouquet
  for (const id of ['billy-ball', 'burgundy-dahlia', 'white-ranunculus']) {
    addStem(id);
    await sleep(320);
  }
  await sleep(480);

  // Act 2: Studio Pro tap-to-pluck & re-add
  reproState.stems.pop();
  syncBouquetUI();
  await sleep(480);
  addStem('white-ranunculus');
  await sleep(480);

  // Act 3: Wrap in Kraft Paper + Type Note + Guided Pull-Up Tension + Undo Guard -> Arrived
  setReproPhase('wrap');
  await sleep(700);
  const noteText = 'Happy birthday, Mum';
  for (let i = 1; i <= noteText.length; i++) {
    reproNoteInput.value = noteText.slice(0, i);
    await sleep(38);
  }
  await sleep(450);

  // Simulate smooth upward drag with tension bar lock
  reproTensionTrack.classList.add('visible');
  reproFlickBundle.style.transform = 'translateY(-48px) scale(0.9)';
  reproTensionFill.style.width = '68%';
  reproFlickLabel.textContent = 'Pull higher to lock';
  await sleep(420);
  reproFlickBundle.style.transform = 'translateY(-74px) scale(0.88)';
  reproTensionFill.style.width = '100%';
  reproTensionFill.classList.add('locked');
  reproFlickLabel.textContent = 'Release to send';
  await sleep(420);

  // Launch & show 3s Undo toast briefly before arrival
  triggerSendFlight();
  await sleep(2750); // arrives cleanly + reaction bubbles appear
  await sleep(1150);

  // Act 4: Variations Showcase (Matcha Bar -> Vinyl Mixtape -> Care Box)
  navCtrl.buttons[1].click();
  varSegCtrl.buttons[0].click();
  varInstances.matcha.reset();
  await sleep(600);
  varInstances.matcha.toggleItem('yuzu', true);
  await sleep(380);
  varInstances.matcha.toggleItem('foam', true);
  await sleep(480);
  varInstances.matcha.setPhase('wrap');
  await sleep(850);
  varInstances.matcha.launch();
  await sleep(1850);

  // Variation 2: Vinyl Mixtape
  varSegCtrl.buttons[1].click();
  varInstances.vinyl.reset();
  await sleep(550);
  varInstances.vinyl.nextVessel(); // Amber Wax
  await sleep(420);
  varInstances.vinyl.toggleItem('t4', true);
  await sleep(340);
  varInstances.vinyl.toggleItem('t5', true);
  await sleep(460);
  varInstances.vinyl.setPhase('wrap');
  await sleep(850);
  varInstances.vinyl.launch();
  await sleep(1800);

  // Variation 3: Care Box
  varSegCtrl.buttons[2].click();
  varInstances.carebox.reset();
  await sleep(550);
  varInstances.carebox.toggleItem('matcha', true);
  await sleep(340);
  varInstances.carebox.toggleItem('tea', true);
  await sleep(460);
  varInstances.carebox.setPhase('wrap');
  await sleep(850);
  varInstances.carebox.launch();
  await sleep(1950);

  return 'completed';
};
