/**
 * AI UX Lab — Case #005: Tactile Bouquet Composer (Three.js 3D Edition)
 *
 * Bridges tactile iOS gesture choreography with the Three.js hollow ceramic & 3D botanical engine:
 *  - Drag any flower up from the bottom counter tray into the hollow 3D ceramic opening
 *  - Tap any flower to lift, arc over the curved 3D rim, and plunge axially into the cavity
 *  - Grab any flower already inside the vase (3D raycasted) to re-angle, adjust depth, or pluck out
 *  - Drag empty stage background to gently orbit & inspect the 3D hollow ceramic mouth
 *  - Switch between 3 sculpted 3D ceramic vases, wrap in 3D kraft paper, and flick up to send
 */

import { BouquetScene3D, FLOWERS, FLOWER_MAP } from './scene3d.js';

const NS = 'http://www.w3.org/2000/svg';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function svgNode(tag, attrs = {}, parent = null) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (parent) parent.appendChild(node);
  return node;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function createAvatarSvg(person = 'mum') {
  const palettes = {
    mum: { bg: '#fde68a', hair: '#d4d4d8', skin: '#f5cbb0', shirt: '#115e59' },
    maya: { bg: '#fbcfe8', hair: '#3f2318', skin: '#dca37e', shirt: '#7c3aed' },
  };
  const pal = palettes[person] || palettes.mum;
  const svg = svgNode('svg', { viewBox: '0 0 40 40', width: '100%', height: '100%' });
  svgNode('rect', { width: 40, height: 40, fill: pal.bg }, svg);
  svgNode('path', { d: 'M6 40 C8 30 14 27 20 27 C26 27 32 30 34 40 Z', fill: pal.shirt }, svg);
  svgNode('path', { d: 'M10 18 C10 9 14 6 20 6 C26 6 30 9 30 18 C31 24 29 29 26 29 L14 29 C11 29 9 24 10 18 Z', fill: pal.hair }, svg);
  svgNode('rect', { x: 17.5, y: 23, width: 5, height: 6, rx: 2, fill: pal.skin }, svg);
  svgNode('ellipse', { cx: 20, cy: 17.5, rx: 7.2, ry: 8.5, fill: pal.skin }, svg);
  svgNode('path', { d: 'M12.5 16 C13 10 17 8 20 8 C23 8 27 10 27.5 16 C25 13 22 12 20 12 C18 12 15 13 12.5 16 Z', fill: pal.hair }, svg);
  svgNode('circle', { cx: 17.5, cy: 17.5, r: 0.9, fill: '#1f2937' }, svg);
  svgNode('circle', { cx: 22.5, cy: 17.5, r: 0.9, fill: '#1f2937' }, svg);
  svgNode('path', { d: 'M17.5 21.2 Q20 23.2 22.5 21.2', stroke: '#9f4a3c', 'stroke-width': 1.2, 'stroke-linecap': 'round', fill: 'none' }, svg);
  return svg;
}

function blurSwap(node, next) {
  if (!node || node.textContent === next) return;
  node.classList.add('is-swapping');
  clearTimeout(node._swapT);
  node._swapT = setTimeout(() => {
    node.textContent = next;
    node.classList.remove('is-swapping');
  }, 95);
}

const RECIPIENTS = [
  { key: 'mum', title: 'For Mum', nextBtn: 'Send some to Maya', reply1: "Oh, they're gorgeous!", reply2: 'You remembered the peonies.' },
  { key: 'maya', title: 'For Maya', nextBtn: 'Send some to Mum', reply1: 'Wait, these are stunning!', reply2: 'Just put them on my desk.' },
];

// Carefully balanced 3D multi-depth florist recipes (front-to-back neckZ + natural dome angles)
const DICE_RECIPES = [
  [
    { id: 'coral-peony', angle: 0, neckX: 0.0, neckZ: 0.01, depth: 0.34, pitch: 0.02, yaw: 0.0 },
    { id: 'delphinium', angle: -7, neckX: -0.04, neckZ: -0.15, depth: 0.28, pitch: -0.08, yaw: 0.04 },
    { id: 'crimson-tulip', angle: -21, neckX: -0.09, neckZ: -0.02, depth: 0.34, pitch: 0.01, yaw: 0.08 },
    { id: 'chamomile', angle: 19, neckX: 0.08, neckZ: -0.10, depth: 0.30, pitch: -0.05, yaw: -0.08 },
    { id: 'white-ranunculus', angle: 15, neckX: 0.06, neckZ: 0.06, depth: 0.32, pitch: 0.05, yaw: -0.06 },
    { id: 'purple-anemone', angle: 5, neckX: 0.02, neckZ: 0.12, depth: 0.42, pitch: 0.08, yaw: -0.03 },
    { id: 'blush-rose', angle: -15, neckX: -0.06, neckZ: 0.15, depth: 0.48, pitch: 0.10, yaw: 0.06 },
    { id: 'eucalyptus', angle: -29, neckX: -0.12, neckZ: -0.16, depth: 0.26, pitch: -0.09, yaw: 0.12 },
    { id: 'billy-ball', angle: -31, neckX: -0.13, neckZ: 0.06, depth: 0.36, pitch: 0.04, yaw: 0.10 },
    { id: 'burgundy-dahlia', angle: 28, neckX: 0.11, neckZ: 0.04, depth: 0.40, pitch: 0.04, yaw: -0.10 },
    { id: 'white-ranunculus', angle: 21, neckX: 0.09, neckZ: 0.16, depth: 0.54, pitch: 0.12, yaw: -0.09 },
  ],
  [
    { id: 'blush-rose', angle: -5, neckX: -0.02, neckZ: 0.09, depth: 0.44, pitch: 0.07, yaw: 0.03 },
    { id: 'eucalyptus', angle: -26, neckX: -0.11, neckZ: -0.15, depth: 0.26, pitch: -0.08, yaw: 0.10 },
    { id: 'eucalyptus', angle: 27, neckX: 0.11, neckZ: -0.14, depth: 0.28, pitch: -0.08, yaw: -0.10 },
    { id: 'chamomile', angle: 14, neckX: 0.06, neckZ: -0.06, depth: 0.32, pitch: -0.04, yaw: -0.06 },
    { id: 'white-ranunculus', angle: 13, neckX: 0.06, neckZ: 0.14, depth: 0.50, pitch: 0.10, yaw: -0.06 },
    { id: 'coral-peony', angle: -16, neckX: -0.07, neckZ: 0.02, depth: 0.38, pitch: 0.02, yaw: 0.06 },
    { id: 'billy-ball', angle: -27, neckX: -0.11, neckZ: 0.06, depth: 0.36, pitch: 0.05, yaw: 0.09 },
  ],
  [
    { id: 'burgundy-dahlia', angle: 6, neckX: 0.03, neckZ: 0.02, depth: 0.38, pitch: 0.02, yaw: -0.03 },
    { id: 'delphinium', angle: -9, neckX: -0.04, neckZ: -0.15, depth: 0.28, pitch: -0.08, yaw: 0.05 },
    { id: 'crimson-tulip', angle: -22, neckX: -0.09, neckZ: -0.02, depth: 0.34, pitch: 0.01, yaw: 0.08 },
    { id: 'white-ranunculus', angle: -11, neckX: -0.05, neckZ: 0.13, depth: 0.50, pitch: 0.09, yaw: 0.05 },
    { id: 'purple-anemone', angle: 16, neckX: 0.07, neckZ: 0.11, depth: 0.54, pitch: 0.08, yaw: -0.07 },
    { id: 'eucalyptus', angle: 28, neckX: 0.12, neckZ: -0.15, depth: 0.26, pitch: -0.09, yaw: -0.11 },
    { id: 'blush-rose', angle: 0, neckX: 0.0, neckZ: 0.16, depth: 0.54, pitch: 0.11, yaw: 0.0 },
  ],
];

// ==================== DOM References ====================
const screenEl = document.getElementById('phone-screen');
const webglCanvas = document.getElementById('stage-webgl-canvas');
const stageHitLayer = document.getElementById('stage-hit-layer');
const recipientAvatar = document.getElementById('recipient-avatar');
const chatAvatar = document.getElementById('chat-avatar');
const headerTitle = document.getElementById('header-title');
const headerSub = document.getElementById('header-sub');
const headerPrice = document.getElementById('header-price');
const btnWrap = document.getElementById('btn-wrap');
const btnUnwrap = document.getElementById('btn-unwrap');
const noteInput = document.getElementById('note-input');
const vaseDots = document.getElementById('vase-dots');
const stemTray = document.getElementById('stem-tray');
const btnDice = document.getElementById('btn-dice');
const btnVaseMode = document.getElementById('btn-vase-mode');
const flickCue = document.getElementById('flick-cue');
const tensionTrack = document.getElementById('tension-track');
const tensionFill = document.getElementById('tension-fill');
const flickLabel = document.getElementById('flick-label');
const undoToast = document.getElementById('undo-toast');
const undoText = document.getElementById('undo-text');
const btnUndoSend = document.getElementById('btn-undo-send');
const btnSendNext = document.getElementById('btn-send-next');
const chatB1 = document.getElementById('chat-b1');
const chatB2 = document.getElementById('chat-b2');

const state = {
  phase: 'compose',
  recipientIdx: 0,
  vaseIdx: 0,
  vasePickerOpen: false,
  diceIdx: 0,
  sendTimer: null,
};

function mountAvatar(target, person) {
  while (target.firstChild) target.removeChild(target.firstChild);
  target.appendChild(createAvatarSvg(person));
}
mountAvatar(recipientAvatar, 'mum');
mountAvatar(chatAvatar, 'mum');

// ==================== Boot Three.js 3D Studio Engine ====================
const scene3d = new BouquetScene3D(webglCanvas, () => syncHeader());
window.__bouquetScene3d = scene3d;

function calcTotalPrice() {
  if (scene3d.stems.length === 0) return 0;
  const vaseCost = state.vaseIdx === 1 ? 8 : 6;
  return vaseCost + scene3d.stems.reduce((sum, st) => sum + (FLOWER_MAP[st.kind]?.price || 5), 0);
}

function syncHeader() {
  const count = scene3d.stems.length;
  const price = calcTotalPrice();
  const rec = RECIPIENTS[state.recipientIdx];

  if (state.phase === 'arrived') {
    blurSwap(headerTitle, 'Arrived');
    blurSwap(headerSub, 'Today, 11:42');
  } else {
    blurSwap(headerTitle, rec.title);
    blurSwap(headerSub, count === 0 ? 'Drag or tap stems' : `${count} ${count === 1 ? 'stem' : 'stems'}, by noon`);
  }

  headerPrice.textContent = `$${price}`;
  btnWrap.classList.toggle('hidden', count === 0);

  const dockWrap = document.getElementById('btn-dock-wrap');
  if (state.phase === 'compose') dockWrap.textContent = 'Wrap & Send';
  else if (state.phase === 'wrap') dockWrap.textContent = 'Flick Up';
  else dockWrap.textContent = 'New Bouquet';
}

// ==================== Vase Carousel Controls ====================
function setVase(idx) {
  state.vaseIdx = idx;
  scene3d.setVase(idx);
  vaseDots.querySelectorAll('.vase-dot').forEach((d, i) => d.classList.toggle('active', i === idx));
  syncHeader();
}

function setVasePickerOpen(open) {
  state.vasePickerOpen = open;
  scene3d.setVasePickerOpen(open);
  vaseDots.classList.toggle('visible', open);
  btnVaseMode.classList.toggle('active-ring', open);
}

btnVaseMode.addEventListener('click', () => setVasePickerOpen(!state.vasePickerOpen));
vaseDots.querySelectorAll('.vase-dot').forEach((dot) => {
  dot.addEventListener('click', () => {
    setVase(Number(dot.dataset.vase));
  });
});

// ==================== Bottom Botanical Counter Tray (Drag UP in 3D OR Tap to Fly-In!) ====================
const trayBtnMap = new Map();

FLOWERS.forEach((flower) => {
  const btn = el('button', 'tray-stem-btn');
  btn.type = 'button';
  btn.setAttribute('aria-label', `Pick up or add ${flower.name}`);
  const img = el('img');
  img.src = `./assets/flower-${flower.id}.png`;
  img.alt = flower.name;
  img.draggable = false;
  btn.appendChild(img);

  btn.addEventListener('pointerdown', (e) => {
    if (state.phase !== 'compose') return;
    const startX = e.clientX;
    const startY = e.clientY;
    let mode = 'pending'; // pending | scroll | drag
    let held = null;

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;

      if (mode === 'pending') {
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15) {
          mode = 'scroll';
          return;
        }
        if (dy < -10) {
          mode = 'drag';
          btn.classList.add('lifting');
          held = scene3d.spawnHeldFlower(flower.id, 1);
          scene3d.updateHeldFlower(held, ev.clientX, ev.clientY);
          ev.preventDefault();
        }
      }

      if (mode === 'drag' && held) {
        ev.preventDefault();
        scene3d.updateHeldFlower(held, ev.clientX, ev.clientY);
      }
    };

    const onUp = (ev) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      btn.classList.remove('lifting');

      if (mode === 'drag' && held) {
        const drop = scene3d.evaluateDrop(ev.clientX, ev.clientY, flower.id);
        scene3d.disposeHeldFlower(held);
        if (drop.inZone) {
          scene3d.insertPlacedStem(
            flower.id,
            {
              angle: drop.angle,
              neckX: drop.neckX,
              neckZ: drop.neckZ,
              depth: drop.depth,
              pitch: drop.pitch,
              yaw: drop.yaw,
              scale: 1,
            },
            { slideStart: 1.05 }
          );
        }
      } else if (mode === 'pending') {
        scene3d.flyAndInsertFlower(flower.id, { x: startX, y: startY });
      }
    };

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });

  stemTray.appendChild(btn);
  trayBtnMap.set(flower.id, btn);
});

// ==================== Direct 3D Stage Pointer Interaction (Grab Stems / Inspect 3D Orbit / Flick Wrap) ====================
stageHitLayer.addEventListener('pointerdown', (e) => {
  const startX = e.clientX;
  const startY = e.clientY;

  // --- WRAP PHASE: Real Upward Flick-Up-to-Send ---
  if (state.phase === 'wrap') {
    let dy = 0;
    stageHitLayer.classList.add('dragging');
    stageHitLayer.setPointerCapture?.(e.pointerId);
    tensionTrack.classList.add('visible');

    const onMove = (ev) => {
      dy = Math.min(24, ev.clientY - startY);
      const pull = Math.max(0, -dy);
      const pct = Math.min(100, Math.round((pull / 78) * 100));
      scene3d.setFlickDragY(dy * 0.78);
      tensionFill.style.width = `${pct}%`;
      tensionFill.classList.toggle('locked', pct >= 100);
      flickLabel.textContent = pct >= 100 ? 'Release to send' : 'Pull higher to lock';
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      stageHitLayer.classList.remove('dragging');
      const pull = Math.max(0, -dy);
      if (pull >= 78) {
        triggerSendFlight();
      } else {
        scene3d.setFlickDragY(0);
        tensionTrack.classList.remove('visible');
        tensionFill.style.width = '0%';
        tensionFill.classList.remove('locked');
        flickLabel.textContent = 'Flick it up to send';
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return;
  }

  if (state.phase !== 'compose') return;

  // --- COMPOSE PHASE A: Raycast Placed 3D Flower -> Re-Angle / Re-Depth / Pull Out ---
  const hitStem = scene3d.pickPlacedStem(startX, startY);
  if (hitStem) {
    const origAngle = hitStem.angle;
    const origDepth = hitStem.depth;
    let extracted = false;
    let held = null;
    stageHitLayer.classList.add('dragging');

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;

      if (!extracted) {
        if (dy < -64) {
          extracted = true;
          hitStem.group.visible = false;
          held = scene3d.spawnHeldFlower(hitStem.kind, hitStem.scale);
          scene3d.updateHeldFlower(held, ev.clientX, ev.clientY);
          return;
        }
        hitStem.angle = clamp(origAngle + dx * 0.42, -35, 35);
        hitStem.neckX = clamp((hitStem.angle / 35) * 0.145, -0.145, 0.145);
        hitStem.depth = clamp(origDepth + dy * 0.0055, 0.22, 0.64);
      } else if (held) {
        scene3d.updateHeldFlower(held, ev.clientX, ev.clientY);
      }
    };

    const onUp = (ev) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      stageHitLayer.classList.remove('dragging');

      if (extracted && held) {
        const drop = scene3d.evaluateDrop(ev.clientX, ev.clientY, hitStem.kind);
        scene3d.disposeHeldFlower(held);
        if (drop.inZone) {
          hitStem.angle = drop.angle;
          hitStem.neckX = drop.neckX;
          hitStem.depth = drop.depth;
          hitStem.slideOffset = 0.96;
          hitStem.slideVel = 0;
          hitStem.settledNotified = false;
          hitStem.group.visible = true;
        } else {
          scene3d.removeStem(hitStem);
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return;
  }

  // --- COMPOSE PHASE B: Empty Stage / Vase -> Interactive 3D Inspect Orbit OR Click Vase to Switch ---
  const hitVaseIdx = scene3d.pickVase(startX, startY);
  let moved = false;
  stageHitLayer.classList.add('dragging');

  const onMove = (ev) => {
    const dx = ev.clientX - startX;
    const dy = ev.clientY - startY;
    if (Math.hypot(dx, dy) > 6) moved = true;
    if (moved) {
      scene3d.setOrbitTarget(dx * 0.0052, dy * 0.0036);
    }
  };

  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    stageHitLayer.classList.remove('dragging');
    scene3d.resetOrbitTarget();

    if (!moved && hitVaseIdx !== null) {
      if (state.vasePickerOpen) {
        setVase(hitVaseIdx);
        setVasePickerOpen(false);
      } else {
        setVase((state.vaseIdx + 1) % 3);
      }
    }
  };

  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
});

// Subtle desktop hover parallax inside phone frame so ceramic speculars feel alive
screenEl.addEventListener('pointermove', (e) => {
  if (e.buttons !== 0 || state.phase !== 'compose') return;
  const r = screenEl.getBoundingClientRect();
  const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
  const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
  scene3d.setHoverParallax(nx, ny);
});

screenEl.addEventListener('pointerleave', () => {
  scene3d.setHoverParallax(0, 0);
});

// ==================== Dice Surprise Curated 3D Arrangement ====================
async function runCuratedArrangement(recipe, staggerMs = 150) {
  scene3d.clearAllStems();
  for (const item of recipe) {
    if (state.phase !== 'compose') break;
    const trayBtn = trayBtnMap.get(item.id);
    let origin = null;
    if (trayBtn) {
      const r = trayBtn.getBoundingClientRect();
      origin = { x: r.left + r.width * 0.5, y: r.top + r.height * 0.4 };
    }
    scene3d.flyAndInsertFlower(item.id, origin, { ...item, scale: 1 });
    await new Promise((r) => setTimeout(r, staggerMs));
  }
}

btnDice.addEventListener('click', () => {
  if (state.phase !== 'compose') return;
  const recipe = DICE_RECIPES[state.diceIdx % DICE_RECIPES.length];
  state.diceIdx += 1;
  runCuratedArrangement(recipe, 125);
});

// ==================== Phase Flow: Compose -> Wrap -> Flick-Up -> Arrived ====================
function setPhase(next) {
  clearTimeout(state.sendTimer);
  state.phase = next;
  screenEl.dataset.phase = next;
  scene3d.setPhase(next);
  scene3d.resetOrbitTarget();

  tensionTrack.classList.remove('visible');
  tensionFill.style.width = '0%';
  tensionFill.classList.remove('locked');
  flickLabel.textContent = 'Flick it up to send';

  if (next !== 'compose') setVasePickerOpen(false);
  if (next !== 'sending') undoToast.classList.remove('visible');

  syncHeader();
}

function triggerSendFlight() {
  const rec = RECIPIENTS[state.recipientIdx];
  setPhase('sending');
  undoText.textContent = `Sending to ${rec.key === 'mum' ? 'Mum' : 'Maya'} · Noon`;
  undoToast.classList.add('visible');
  state.sendTimer = setTimeout(() => {
    undoToast.classList.remove('visible');
    setPhase('arrived');
  }, 2050);
}

btnWrap.addEventListener('click', () => setPhase('wrap'));
btnUnwrap.addEventListener('click', () => setPhase('compose'));
flickCue.addEventListener('click', () => { if (state.phase === 'wrap') triggerSendFlight(); });
btnUndoSend.addEventListener('click', () => setPhase('wrap'));

btnSendNext.addEventListener('click', () => {
  state.recipientIdx = (state.recipientIdx + 1) % RECIPIENTS.length;
  const rec = RECIPIENTS[state.recipientIdx];
  mountAvatar(recipientAvatar, rec.key);
  mountAvatar(chatAvatar, rec.key);
  chatB1.textContent = rec.reply1;
  chatB2.textContent = rec.reply2;
  btnSendNext.textContent = rec.nextBtn;
  noteInput.value = '';
  scene3d.clearAllStems();
  setPhase('compose');
  scene3d.insertPlacedStem('coral-peony', DICE_RECIPES[0][0], { instant: true });
});

// Floating Dock Controls
document.getElementById('btn-demo-arrange').addEventListener('click', () => {
  if (state.phase !== 'compose') setPhase('compose');
  runCuratedArrangement(DICE_RECIPES[0], 175);
});

document.getElementById('btn-dock-wrap').addEventListener('click', () => {
  if (state.phase === 'compose') {
    if (scene3d.stems.length === 0) {
      scene3d.insertPlacedStem('coral-peony', DICE_RECIPES[0][0], { instant: true });
    }
    if (!noteInput.value) noteInput.value = 'Happy birthday, Mum';
    setPhase('wrap');
  } else if (state.phase === 'wrap') {
    triggerSendFlight();
  } else {
    resetToSinglePeony();
  }
});

function resetToSinglePeony() {
  clearTimeout(state.sendTimer);
  state.recipientIdx = 0;
  mountAvatar(recipientAvatar, 'mum');
  mountAvatar(chatAvatar, 'mum');
  chatB1.textContent = RECIPIENTS[0].reply1;
  chatB2.textContent = RECIPIENTS[0].reply2;
  btnSendNext.textContent = RECIPIENTS[0].nextBtn;
  noteInput.value = '';
  setVase(0);
  setVasePickerOpen(false);
  scene3d.clearAllStems();
  scene3d.resetOrbitTarget();
  setPhase('compose');
  scene3d.insertPlacedStem('coral-peony', { ...DICE_RECIPES[0][0], scale: 1.02 }, { instant: true });
}

document.getElementById('btn-dock-reset').addEventListener('click', resetToSinglePeony);

// Initial Boot: 1 iconic Coral Peony standing inside the 3D glossy Cobalt Amphora
resetToSinglePeony();

// ==================== Auto-Director Sequence for 1080p MP4 Capture (?demo=1) ====================
window.__playDemoDirector = async function () {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  resetToSinglePeony();
  await sleep(600);

  // Act 1: Lift & insert stems over the 3D Cobalt ceramic lip into the hollow mouth
  const recipe = DICE_RECIPES[0];
  for (let i = 1; i <= 5; i++) {
    const item = recipe[i];
    const btn = trayBtnMap.get(item.id);
    const origin = btn ? { x: btn.getBoundingClientRect().left + 28, y: btn.getBoundingClientRect().top + 42 } : null;
    await scene3d.flyAndInsertFlower(item.id, origin, { ...item, scale: 1 });
    await sleep(220);
  }

  // Act 2: Gentle 3D camera orbit inspection showing true hollow ceramic depth & zero flat clipping
  scene3d.setOrbitTarget(0.32, 0.16);
  await sleep(620);
  scene3d.setOrbitTarget(-0.28, 0.12);
  await sleep(620);
  scene3d.resetOrbitTarget();
  await sleep(420);

  // Act 3: 3D Ceramic Vase Carousel (Cobalt -> Fluted Ivory -> Raw Terracotta)
  setVasePickerOpen(true);
  await sleep(460);
  setVase(1);
  await sleep(620);
  setVase(2);
  await sleep(620);
  setVasePickerOpen(false);
  await sleep(300);

  // Scroll bottom tray smoothly and add remaining stems into Terracotta Amphora
  stemTray.scrollTo({ left: 260, behavior: 'smooth' });
  await sleep(380);
  for (let i = 6; i < recipe.length; i++) {
    const item = recipe[i];
    const btn = trayBtnMap.get(item.id);
    const origin = btn ? { x: btn.getBoundingClientRect().left + 28, y: btn.getBoundingClientRect().top + 42 } : null;
    await scene3d.flyAndInsertFlower(item.id, origin, { ...item, scale: 1 });
    await sleep(200);
  }
  await sleep(500);

  // Act 4: Wrap in 3D Kraft Paper Cone + crimson bow & type note
  setPhase('wrap');
  await sleep(750);
  const msg = 'Happy birthday, Mum';
  for (let i = 1; i <= msg.length; i++) {
    noteInput.value = msg.slice(0, i);
    await sleep(40);
  }
  await sleep(420);

  // Act 5: Guided Upward Flick-to-Send -> Undo Toast -> Arrived Loop
  tensionTrack.classList.add('visible');
  scene3d.setFlickDragY(-42);
  tensionFill.style.width = '68%';
  flickLabel.textContent = 'Pull higher to lock';
  await sleep(400);
  scene3d.setFlickDragY(-76);
  tensionFill.style.width = '100%';
  tensionFill.classList.add('locked');
  flickLabel.textContent = 'Release to send';
  await sleep(400);

  triggerSendFlight();
  await sleep(2450);
  await sleep(1500);

  return 'completed';
};
