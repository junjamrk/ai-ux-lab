/**
 * AI UX Lab — Case #005: Tactile Bouquet Composer
 *
 * True physical flower arranging engine:
 *  - Drag any flower up from the bottom counter tray and drop it into the vase mouth
 *    with velocity-damped pendulum tilt, magnetic mouth aiming, and axial slide-in behind the ceramic rim.
 *  - Tap any flower to physically lift it out of its tray spot, arc above the opening, and slide it into the vase.
 *  - Grab any flower already inside the vase to pivot its angle, adjust depth, or pull it cleanly out.
 *  - Zero overwriting: every stem is an independent persistent DOM object.
 */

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

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// ==================== Studio Botanical Catalog (Matched to manifest.json) ====================
const FLOWERS = [
  { id: 'burgundy-dahlia', name: 'Dahlia', price: 6, aspect: 0.487, pivot: 0.498, h: 214, role: 'side', preferAngles: [24, -24, 30, -30], baseDepth: 12, z: 6 },
  { id: 'coral-peony', name: 'Peony', price: 7, aspect: 0.521, pivot: 0.489, h: 224, role: 'focal', preferAngles: [0, -10, 10, -16], baseDepth: -6, z: 5 },
  { id: 'delphinium', name: 'Delphinium', price: 5, aspect: 0.348, pivot: 0.496, h: 274, role: 'tall', preferAngles: [-7, 9, -15, 16], baseDepth: -14, z: 2 },
  { id: 'chamomile', name: 'Chamomile', price: 4, aspect: 0.512, pivot: 0.453, h: 242, role: 'airy', preferAngles: [17, -18, 25, -24], baseDepth: -6, z: 3 },
  { id: 'crimson-tulip', name: 'Tulip', price: 5, aspect: 0.417, pivot: 0.524, h: 216, role: 'mid', preferAngles: [-20, 19, -27, 26], baseDepth: 2, z: 5 },
  { id: 'blush-rose', name: 'Garden Rose', price: 6, aspect: 0.522, pivot: 0.487, h: 204, role: 'front', preferAngles: [-12, 13, -4, 21], baseDepth: 16, z: 9 },
  { id: 'eucalyptus', name: 'Eucalyptus', price: 4, aspect: 0.295, pivot: 0.396, h: 266, role: 'tall', preferAngles: [-27, 26, -33, 32], baseDepth: -10, z: 1 },
  { id: 'billy-ball', name: 'Craspedia', price: 3, aspect: 0.328, pivot: 0.503, h: 186, role: 'accent', preferAngles: [-29, 28, -20, 21], baseDepth: 2, z: 7 },
  { id: 'purple-anemone', name: 'Anemone', price: 6, aspect: 0.506, pivot: 0.496, h: 194, role: 'front', preferAngles: [5, -7, 14, -15], baseDepth: 22, z: 8 },
  { id: 'white-ranunculus', name: 'Ranunculus', price: 5, aspect: 0.486, pivot: 0.500, h: 202, role: 'front', preferAngles: [14, -14, 22, 4], baseDepth: 10, z: 8 },
];

const FLOWER_MAP = Object.fromEntries(FLOWERS.map((f) => [f.id, f]));

const RECIPIENTS = [
  { key: 'mum', title: 'For Mum', nextBtn: 'Send some to Maya', reply1: "Oh, they're gorgeous!", reply2: 'You remembered the peonies.' },
  { key: 'maya', title: 'For Maya', nextBtn: 'Send some to Mum', reply1: 'Wait, these are stunning!', reply2: 'Just put them on my desk.' },
];

const DICE_RECIPES = [
  [
    { id: 'coral-peony', angle: 0, neckX: 0, depth: -4, z: 5 },
    { id: 'delphinium', angle: -7, neckX: -3, depth: -14, z: 2 },
    { id: 'crimson-tulip', angle: -21, neckX: -6, depth: 2, z: 5 },
    { id: 'chamomile', angle: 17, neckX: 5, depth: -8, z: 3 },
    { id: 'white-ranunculus', angle: 14, neckX: 5, depth: 8, z: 7 },
    { id: 'purple-anemone', angle: 4, neckX: 1, depth: 24, z: 8 },
    { id: 'blush-rose', angle: -13, neckX: -4, depth: 18, z: 9 },
    { id: 'eucalyptus', angle: -29, neckX: -7, depth: -10, z: 1 },
    { id: 'billy-ball', angle: -31, neckX: -7, depth: 2, z: 6 },
    { id: 'burgundy-dahlia', angle: 26, neckX: 7, depth: 14, z: 7 },
    { id: 'white-ranunculus', angle: 16, neckX: 5, depth: 26, z: 10 },
  ],
  [
    { id: 'blush-rose', angle: -5, neckX: -1, depth: 4, z: 7 },
    { id: 'eucalyptus', angle: -24, neckX: -6, depth: -10, z: 2 },
    { id: 'eucalyptus', angle: 25, neckX: 6, depth: -8, z: 2 },
    { id: 'chamomile', angle: 14, neckX: 4, depth: -4, z: 4 },
    { id: 'white-ranunculus', angle: 12, neckX: 3, depth: 14, z: 8 },
    { id: 'coral-peony', angle: -16, neckX: -4, depth: 10, z: 6 },
    { id: 'billy-ball', angle: -26, neckX: -6, depth: 14, z: 7 },
  ],
  [
    { id: 'burgundy-dahlia', angle: 6, neckX: 2, depth: 4, z: 6 },
    { id: 'delphinium', angle: -8, neckX: -2, depth: -14, z: 2 },
    { id: 'crimson-tulip', angle: -22, neckX: -5, depth: 4, z: 5 },
    { id: 'white-ranunculus', angle: -11, neckX: -3, depth: 16, z: 8 },
    { id: 'purple-anemone', angle: 17, neckX: 4, depth: 18, z: 8 },
    { id: 'eucalyptus', angle: 28, neckX: 7, depth: -10, z: 1 },
    { id: 'blush-rose', angle: 0, neckX: 0, depth: 22, z: 9 },
  ],
];

// ==================== DOM References ====================
const screenEl = document.getElementById('phone-screen');
const recipientAvatar = document.getElementById('recipient-avatar');
const chatAvatar = document.getElementById('chat-avatar');
const headerTitle = document.getElementById('header-title');
const headerSub = document.getElementById('header-sub');
const headerPrice = document.getElementById('header-price');
const btnWrap = document.getElementById('btn-wrap');
const btnUnwrap = document.getElementById('btn-unwrap');
const noteInput = document.getElementById('note-input');
const flickBundle = document.getElementById('flick-bundle');
const stemsLayer = document.getElementById('stems-layer');
const airborneLayer = document.getElementById('airborne-layer');
const vaseBackHost = document.getElementById('vase-back-host');
const vaseViewport = document.getElementById('vase-carousel-viewport');
const vaseTrack = document.getElementById('vase-track');
const vaseMouthHalo = document.getElementById('vase-mouth-halo');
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

const vaseSlides = Array.from(vaseTrack.querySelectorAll('.vase-slide'));
const vaseBackParts = Array.from(vaseBackHost.querySelectorAll('.vase-part'));

let nextStemUid = 1;

const state = {
  phase: 'compose', // compose | wrap | sending | arrived
  recipientIdx: 0,
  vaseIdx: 0,
  vasePickerOpen: false,
  stems: [], // Independent persistent placed stem objects: { uid, kind, angle, neckX, depth, scale, z, el }
  diceIdx: 0,
  sendTimer: null,
  activeCancelTokens: new Set(),
};

function mountAvatar(target, person) {
  while (target.firstChild) target.removeChild(target.firstChild);
  target.appendChild(createAvatarSvg(person));
}
mountAvatar(recipientAvatar, 'mum');
mountAvatar(chatAvatar, 'mum');

// ==================== Geometry Helpers ====================
function getVaseMouthScreenPos() {
  const sRect = screenEl.getBoundingClientRect();
  const vRect = vaseViewport.getBoundingClientRect();
  return {
    x: (vRect.left - sRect.left) + vRect.width * 0.5,
    y: (vRect.top - sRect.top) + 14,
  };
}

function getStemPixelSize(kind, scale = 1) {
  const f = FLOWER_MAP[kind];
  const h = f.h * scale;
  const w = h * f.aspect;
  return { w, h, pivot: f.pivot };
}

function calcTotalPrice() {
  if (state.stems.length === 0) return 0;
  const vaseCost = state.vaseIdx === 1 ? 8 : 6;
  return vaseCost + state.stems.reduce((sum, st) => sum + (FLOWER_MAP[st.kind]?.price || 5), 0);
}

function syncHeader() {
  const count = state.stems.length;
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

// ==================== Vase Micro-Recoil & Neighboring Stem Rustle ====================
function triggerVaseSettle(angleDeg) {
  const dir = angleDeg >= 0 ? 1.5 : -1.5;
  vaseViewport.style.setProperty('--wobble-dir', `${dir}deg`);
  vaseViewport.classList.remove('wobble');
  void vaseViewport.offsetWidth;
  vaseViewport.classList.add('wobble');

  // Gently rustle neighboring stems already in the vase
  state.stems.forEach((st) => {
    if (Math.abs(st.angle - angleDeg) < 22) {
      const nudge = st.angle < angleDeg ? -1.8 : 1.8;
      st.el.classList.add('rustle');
      st.el.style.setProperty('--angle', `${(st.angle + nudge).toFixed(1)}deg`);
      setTimeout(() => {
        st.el.style.setProperty('--angle', `${st.angle.toFixed(1)}deg`);
        setTimeout(() => st.el.classList.remove('rustle'), 320);
      }, 140);
    }
  });
}

// ==================== Smart Non-Overlapping Florist Target Calculator ====================
function pickNaturalTarget(kind) {
  const f = FLOWER_MAP[kind];
  if (state.stems.length === 0) {
    return { angle: 0, neckX: 0, depth: -4, scale: 1.02, z: f.z };
  }

  // Score candidate angles from flower's preferred angles + full fan so no two flowers stack identically
  const candidates = [...f.preferAngles, -32, -24, -16, -8, 0, 8, 16, 24, 32];
  let bestAngle = 0;
  let bestScore = -Infinity;

  for (const ang of candidates) {
    let minDist = 999;
    for (const existing of state.stems) {
      const d = Math.abs(existing.angle - ang) + (existing.kind === kind ? 0 : 4);
      if (d < minDist) minDist = d;
    }
    const preferBonus = f.preferAngles.includes(ang) ? 6 : 0;
    const jitter = (Math.random() - 0.5) * 3.5;
    const score = minDist + preferBonus + jitter;
    if (score > bestScore) {
      bestScore = score;
      bestAngle = ang;
    }
  }

  const angle = clamp(bestAngle + (Math.random() - 0.5) * 3, -34, 34);
  const neckX = clamp((angle / 34) * 8.5, -8.5, 8.5);
  const depth = clamp(f.baseDepth + (Math.random() - 0.5) * 10, -20, 28);
  const scale = 0.96 + Math.random() * 0.08;
  const z = f.z + (state.stems.length % 2);
  return { angle, neckX, depth, scale, z };
}

// ==================== Persistent Placed Stem Creation & Direct In-Vase Manipulation ====================
function applyStemVars(stemObj, slideOffset = 0) {
  const { w, h, pivot } = getStemPixelSize(stemObj.kind, stemObj.scale);
  const node = stemObj.el;
  node.style.width = `${w.toFixed(1)}px`;
  node.style.height = `${h.toFixed(1)}px`;
  node.style.zIndex = String(stemObj.z);
  node.style.setProperty('--pivot-x', `${(pivot * 100).toFixed(1)}%`);
  node.style.setProperty('--neck-x', `${stemObj.neckX.toFixed(1)}px`);
  node.style.setProperty('--angle', `${stemObj.angle.toFixed(1)}deg`);
  node.style.setProperty('--depth', `${stemObj.depth.toFixed(1)}px`);
  node.style.setProperty('--scale', '1');
  node.style.setProperty('--slide-offset', `${slideOffset.toFixed(1)}px`);
}

function insertPlacedStem(kind, target, { slideStartPx = -92, instant = false } = {}) {
  const uid = nextStemUid++;
  const stemNode = el('div', 'placed-stem');
  const img = el('img');
  img.src = `./assets/flower-${kind}.png`;
  img.alt = FLOWER_MAP[kind].name;
  img.draggable = false;

  const grabHead = el('div', 'stem-grab-head');
  stemNode.append(img, grabHead);

  const stemObj = {
    uid,
    kind,
    angle: target.angle,
    neckX: target.neckX,
    depth: target.depth,
    scale: target.scale ?? 1,
    z: target.z ?? FLOWER_MAP[kind].z,
    el: stemNode,
  };

  applyStemVars(stemObj, instant ? 0 : slideStartPx);
  stemsLayer.appendChild(stemNode);
  state.stems.push(stemObj);
  syncHeader();

  bindInVaseStemDrag(stemObj, grabHead);

  if (!instant) {
    stemNode.classList.add('sliding-in');
    // Force initial layout before axial plunge
    void stemNode.offsetWidth;
    requestAnimationFrame(() => {
      stemNode.style.setProperty('--slide-offset', '0px');
      setTimeout(() => {
        triggerVaseSettle(stemObj.angle);
      }, 170);
      setTimeout(() => {
        stemNode.classList.remove('sliding-in');
      }, 380);
    });
  }

  return stemObj;
}

function removeStemObj(stemObj) {
  const idx = state.stems.indexOf(stemObj);
  if (idx !== -1) state.stems.splice(idx, 1);
  stemObj.el.remove();
  syncHeader();
}

// ==================== Direct Dragging of Stems ALREADY Inside the Vase ====================
function bindInVaseStemDrag(stemObj, grabHandle) {
  grabHandle.addEventListener('pointerdown', (e) => {
    if (state.phase !== 'compose') return;
    e.stopPropagation();
    e.preventDefault();

    const startX = e.clientX;
    const startY = e.clientY;
    const origAngle = stemObj.angle;
    const origDepth = stemObj.depth;
    let extracted = false;
    let heldAir = null;

    stemObj.el.classList.add('adjusting');
    grabHandle.setPointerCapture?.(e.pointerId);

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;

      if (!extracted) {
        // Pulling far UP extracts the stem right out of the vase into your hand!
        if (dy < -58) {
          extracted = true;
          stemObj.el.style.opacity = '0';
          heldAir = spawnAirborneStem(stemObj.kind, stemObj.scale);
          positionAirborneAtPointer(heldAir, ev.clientX, ev.clientY, stemObj.angle);
          return;
        }
        // Otherwise smoothly re-angle & tuck/lift right inside the vase mouth!
        stemObj.angle = clamp(origAngle + dx * 0.42, -38, 38);
        stemObj.neckX = clamp((stemObj.angle / 38) * 9, -9, 9);
        stemObj.depth = clamp(origDepth + dy * 0.55, -24, 34);
        applyStemVars(stemObj, 0);
      } else if (heldAir) {
        updateHeldAirborne(heldAir, ev.clientX, ev.clientY);
      }
    };

    const onUp = (ev) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      stemObj.el.classList.remove('adjusting');
      setVaseDropHighlight(false);

      if (extracted && heldAir) {
        const dropInfo = evaluateVaseDrop(ev.clientX, ev.clientY, stemObj.kind);
        heldAir.el.remove();
        if (dropInfo.inZone) {
          // Re-insert into the vase at its new angle/depth with axial slide!
          stemObj.angle = dropInfo.angle;
          stemObj.neckX = dropInfo.neckX;
          stemObj.depth = dropInfo.depth;
          stemObj.el.style.opacity = '1';
          applyStemVars(stemObj, -84);
          stemObj.el.classList.add('sliding-in');
          void stemObj.el.offsetWidth;
          requestAnimationFrame(() => {
            stemObj.el.style.setProperty('--slide-offset', '0px');
            setTimeout(() => triggerVaseSettle(stemObj.angle), 160);
            setTimeout(() => stemObj.el.classList.remove('sliding-in'), 360);
          });
        } else {
          // Dropped outside vase -> pluck & remove ONLY this stem!
          removeStemObj(stemObj);
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });
}

// ==================== Airborne Held & Flying Stem Physics ====================
function spawnAirborneStem(kind, scale = 1) {
  const { w, h, pivot } = getStemPixelSize(kind, scale);
  const node = el('div', 'airborne-stem');
  node.style.width = `${w.toFixed(1)}px`;
  node.style.height = `${h.toFixed(1)}px`;
  node.style.setProperty('--pivot-x', `${(pivot * 100).toFixed(1)}%`);

  const img = el('img');
  img.src = `./assets/flower-${kind}.png`;
  img.alt = '';
  img.draggable = false;
  node.appendChild(img);
  airborneLayer.appendChild(node);

  return {
    kind,
    scale,
    w,
    h,
    pivot,
    el: node,
    lastX: null,
    rot: 0,
  };
}

function setVaseDropHighlight(on) {
  vaseMouthHalo.classList.toggle('active', on);
  vaseViewport.classList.toggle('vase-ready', on);
}

function evaluateVaseDrop(clientX, clientY, kind) {
  const sRect = screenEl.getBoundingClientRect();
  const px = clientX - sRect.left;
  const py = clientY - sRect.top;
  const mouth = getVaseMouthScreenPos();
  const f = FLOWER_MAP[kind];

  const dx = px - mouth.x;
  const dyFromMouth = mouth.y - py; // positive when bloom is above vase mouth
  const inZone = Math.abs(dx) < 128 && py < sRect.height - 122 && py > 56;

  // Natural stem tilt aiming from held bloom straight into the vase mouth
  const aimRad = Math.atan2(dx, Math.max(70, dyFromMouth + 45));
  const angle = clamp((aimRad * 180) / Math.PI, -35, 35);
  const neckX = clamp((angle / 35) * 8.5, -8.5, 8.5);
  // How deep the user placed it relative to mouth
  const idealAboveMouth = f.h * 0.54;
  const depth = clamp((idealAboveMouth - dyFromMouth) * 0.42, -22, 30);

  return { inZone, angle, neckX, depth, px, py, mouth };
}

function positionAirborneAtPointer(air, clientX, clientY, rotDeg, extraScale = 1) {
  const sRect = screenEl.getBoundingClientRect();
  const px = clientX - sRect.left;
  const py = clientY - sRect.top;
  // Hold the stem naturally slightly below the bloom head (32% down from top)
  const left = px - air.w * air.pivot;
  const top = py - air.h * 0.34;
  air.el.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0) rotate(${rotDeg.toFixed(1)}deg) scale(${extraScale.toFixed(3)})`;
}

function updateHeldAirborne(air, clientX, clientY) {
  const vx = air.lastX === null ? 0 : clamp(clientX - air.lastX, -28, 28);
  air.lastX = clientX;

  const info = evaluateVaseDrop(clientX, clientY, air.kind);
  setVaseDropHighlight(info.inZone);

  // Blend velocity sway with magnetic aim angle when approaching the vase opening
  const targetRot = info.inZone
    ? info.angle * 0.85 + vx * 0.35
    : clamp(vx * 1.15, -24, 24);
  air.rot += (targetRot - air.rot) * 0.28;

  positionAirborneAtPointer(air, clientX, clientY, air.rot, info.inZone ? 1.0 : 0.94);
}

/**
 * Physically lift a flower out of its bottom tray slot, arc smoothly through the air
 * above the vase mouth, align to its angle, and plunge diagonally DOWN into the vase!
 */
function flyAndInsertFlower(kind, originClientPos = null, forcedTarget = null) {
  return new Promise((resolve) => {
    const token = { cancelled: false };
    state.activeCancelTokens.add(token);

    const target = forcedTarget || pickNaturalTarget(kind);
    const sRect = screenEl.getBoundingClientRect();
    const trayBtn = trayBtnMap.get(kind);

    let startX = sRect.width * 0.5;
    let startY = sRect.height - 54;
    if (originClientPos) {
      startX = originClientPos.x - sRect.left;
      startY = originClientPos.y - sRect.top;
    } else if (trayBtn) {
      const bRect = trayBtn.getBoundingClientRect();
      startX = clamp((bRect.left - sRect.left) + bRect.width * 0.5, 32, sRect.width - 32);
      startY = (bRect.top - sRect.top) + bRect.height * 0.42;
    }

    const air = spawnAirborneStem(kind, target.scale ?? 1);
    const mouth = getVaseMouthScreenPos();

    // Compute exact airborne handoff position 88px UP along the insertion ray so handoff to slide-in is seamless!
    const rad = (target.angle * Math.PI) / 180;
    const seatedPivotX = mouth.x + target.neckX;
    // Seated stem bottom inside screen coords: stems-clip-pocket bottom is 92px above flick-bundle bottom, placed-stem bottom is -24px inside pocket
    const bRect = flickBundle.getBoundingClientRect();
    const seatedBottomY = (bRect.bottom - sRect.top) - 68;
    const preSlideDist = 88;
    // Where the flower's top-left should be when offset -88px along its rotated stem axis
    const handoffPivotX = seatedPivotX + Math.sin(rad) * (preSlideDist - target.depth);
    const handoffPivotY = seatedBottomY - Math.cos(rad) * (preSlideDist - target.depth);

    // Control point high in the air curving gracefully out of the tray toward the insertion ray
    const ctrlX = startX * 0.35 + handoffPivotX * 0.65 + (startX < mouth.x ? -24 : 24);
    const ctrlY = Math.min(startY - 120, handoffPivotY - 58);

    if (trayBtn) trayBtn.classList.add('lifting');
    setVaseDropHighlight(true);

    const duration = 430;
    const t0 = performance.now();

    function step(now) {
      if (token.cancelled) {
        air.el.remove();
        if (trayBtn) trayBtn.classList.remove('lifting');
        setVaseDropHighlight(false);
        resolve(null);
        return;
      }

      const raw = Math.min(1, (now - t0) / duration);
      // Smooth ease-out-cubic lift & aim
      const t = 1 - Math.pow(1 - raw, 3);
      const u = 1 - t;

      // Quadratic Bezier for the stem pivot point (lifted out of tray -> aimed right above vase mouth!)
      const startPivotX = startX;
      const startPivotY = startY + air.h * 0.38;
      const curPivotX = u * u * startPivotX + 2 * u * t * ctrlX + t * t * handoffPivotX;
      const curPivotY = u * u * startPivotY + 2 * u * t * ctrlY + t * t * handoffPivotY;

      const curRot = target.angle * t;
      const curScale = 0.54 + 0.46 * t;

      const left = curPivotX - air.w * air.pivot;
      const top = curPivotY - air.h;
      air.el.style.transformOrigin = `${(air.pivot * 100).toFixed(1)}% 100%`;
      air.el.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0) rotate(${curRot.toFixed(1)}deg) scale(${curScale.toFixed(3)})`;

      if (raw < 1) {
        requestAnimationFrame(step);
      } else {
        // Seamless handoff into the vase pocket behind the front ceramic lip -> axial slide DOWN into vase!
        air.el.remove();
        if (trayBtn) trayBtn.classList.remove('lifting');
        setVaseDropHighlight(false);
        state.activeCancelTokens.delete(token);
        const placed = insertPlacedStem(kind, target, { slideStartPx: -preSlideDist });
        resolve(placed);
      }
    }

    requestAnimationFrame(step);
  });
}

function cancelActiveFlights() {
  for (const tk of state.activeCancelTokens) tk.cancelled = true;
  state.activeCancelTokens.clear();
}

// ==================== Mount Bottom Botanical Tray (Drag UP to Carry OR Tap to Fly-In!) ====================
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
    let air = null;

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;

      if (mode === 'pending') {
        // Horizontal drag -> let tray scroll naturally!
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15) {
          mode = 'scroll';
          return;
        }
        // Upward drag -> physically lift the flower right out of the tray into your hand!
        if (dy < -10) {
          mode = 'drag';
          btn.classList.add('lifting');
          air = spawnAirborneStem(flower.id, 1);
          positionAirborneAtPointer(air, ev.clientX, ev.clientY, 0, 0.94);
          ev.preventDefault();
        }
      }

      if (mode === 'drag' && air) {
        ev.preventDefault();
        updateHeldAirborne(air, ev.clientX, ev.clientY);
      }
    };

    const onUp = (ev) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      btn.classList.remove('lifting');
      setVaseDropHighlight(false);

      if (mode === 'drag' && air) {
        const dropInfo = evaluateVaseDrop(ev.clientX, ev.clientY, flower.id);
        air.el.remove();
        if (dropInfo.inZone) {
          // Physically slide straight DOWN into the vase at the exact angle/depth you aimed!
          insertPlacedStem(
            flower.id,
            {
              angle: dropInfo.angle,
              neckX: dropInfo.neckX,
              depth: dropInfo.depth,
              scale: 1,
              z: FLOWER_MAP[flower.id].z + (state.stems.length % 2),
            },
            { slideStartPx: -78 }
          );
        }
      } else if (mode === 'pending') {
        // Clean click/tap -> physically lift from this tray spot, arc over vase mouth, and slide down in!
        flyAndInsertFlower(flower.id, { x: startX, y: startY });
      }
    };

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });

  stemTray.appendChild(btn);
  trayBtnMap.set(flower.id, btn);
});

// ==================== Sculpted 3-Vase Horizontal Carousel ====================
function setVase(idx) {
  state.vaseIdx = idx;
  const step = state.vasePickerOpen ? 132 : 298;
  vaseTrack.style.transform = `translateX(${-idx * step}px)`;
  vaseSlides.forEach((sl, i) => sl.classList.toggle('is-current', i === idx));
  vaseBackParts.forEach((p, i) => p.classList.toggle('active', i === idx));
  vaseDots.querySelectorAll('.vase-dot').forEach((d, i) => d.classList.toggle('active', i === idx));
  syncHeader();
}

function setVasePickerOpen(open) {
  state.vasePickerOpen = open;
  vaseViewport.classList.toggle('peeking', open);
  vaseBackHost.classList.toggle('peeking-hide', open);
  vaseDots.classList.toggle('visible', open);
  btnVaseMode.classList.toggle('active-ring', open);
  setVase(state.vaseIdx);
}

vaseSlides.forEach((slide, idx) => {
  slide.addEventListener('click', () => {
    if (state.phase !== 'compose') return;
    if (state.vasePickerOpen) {
      setVase(idx);
      setVasePickerOpen(false);
    } else {
      setVase((state.vaseIdx + 1) % 3);
    }
  });
});

btnVaseMode.addEventListener('click', () => setVasePickerOpen(!state.vasePickerOpen));
vaseDots.querySelectorAll('.vase-dot').forEach((dot) => {
  dot.addEventListener('click', () => setVase(Number(dot.dataset.vase)));
});

// ==================== Dice Surprise Curated Flight ====================
function clearAllStems() {
  cancelActiveFlights();
  state.stems.forEach((st) => st.el.remove());
  state.stems = [];
  syncHeader();
}

async function runCuratedArrangement(recipe, staggerMs = 150) {
  clearAllStems();
  for (const item of recipe) {
    if (state.phase !== 'compose') break;
    flyAndInsertFlower(item.id, null, {
      angle: item.angle,
      neckX: item.neckX,
      depth: item.depth,
      scale: 1,
      z: item.z,
    });
    await new Promise((r) => setTimeout(r, staggerMs));
  }
}

btnDice.addEventListener('click', () => {
  if (state.phase !== 'compose') return;
  const recipe = DICE_RECIPES[state.diceIdx % DICE_RECIPES.length];
  state.diceIdx += 1;
  runCuratedArrangement(recipe, 120);
});

// ==================== Phase Flow: Compose -> Wrap -> Flick-Up -> Arrived ====================
function setPhase(next) {
  clearTimeout(state.sendTimer);
  state.phase = next;
  screenEl.dataset.phase = next;
  flickBundle.style.transform = '';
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
  }, 2100);
}

// Real Upward Drag Flick-Up-to-Send Physics on Wrapped Bouquet
(() => {
  let dragging = false;
  let startY = 0;
  let dy = 0;

  flickBundle.addEventListener('pointerdown', (e) => {
    if (state.phase !== 'wrap') return;
    dragging = true;
    startY = e.clientY;
    dy = 0;
    flickBundle.classList.add('dragging');
    flickBundle.setPointerCapture?.(e.pointerId);
    tensionTrack.classList.add('visible');
  });

  flickBundle.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    dy = Math.min(24, e.clientY - startY);
    const pull = Math.max(0, -dy);
    const pct = Math.min(100, Math.round((pull / 78) * 100));
    flickBundle.style.transform = `translateY(${14 + dy * 0.78}px) scale(${0.95 - pull * 0.0006})`;
    tensionFill.style.width = `${pct}%`;
    tensionFill.classList.toggle('locked', pct >= 100);
    flickLabel.textContent = pct >= 100 ? 'Release to send' : 'Pull higher to lock';
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    flickBundle.classList.remove('dragging');
    const pull = Math.max(0, -dy);
    if (pull >= 78) {
      triggerSendFlight();
    } else {
      flickBundle.style.transform = '';
      tensionTrack.classList.remove('visible');
      tensionFill.style.width = '0%';
      tensionFill.classList.remove('locked');
      flickLabel.textContent = 'Flick it up to send';
    }
  };

  flickBundle.addEventListener('pointerup', endDrag);
  flickBundle.addEventListener('pointercancel', endDrag);
})();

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
  clearAllStems();
  setPhase('compose');
  insertPlacedStem('coral-peony', { angle: 0, neckX: 0, depth: -4, scale: 1.02, z: 5 }, { instant: true });
});

// Floating Dock Controls
document.getElementById('btn-demo-arrange').addEventListener('click', () => {
  if (state.phase !== 'compose') setPhase('compose');
  runCuratedArrangement(DICE_RECIPES[0], 180);
});

document.getElementById('btn-dock-wrap').addEventListener('click', () => {
  if (state.phase === 'compose') {
    if (state.stems.length === 0) {
      insertPlacedStem('coral-peony', { angle: 0, neckX: 0, depth: -4, scale: 1.02, z: 5 }, { instant: true });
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
  clearAllStems();
  setPhase('compose');
  insertPlacedStem('coral-peony', { angle: 0, neckX: 0, depth: -4, scale: 1.02, z: 5 }, { instant: true });
}

document.getElementById('btn-dock-reset').addEventListener('click', resetToSinglePeony);

// Initial Boot: 1 iconic Coral Peony in the glossy Cobalt Glazed Vase (1:1 to @heysatya_ t=0s!)
resetToSinglePeony();

// ==================== Auto-Director Sequence for 1080p MP4 Capture (?demo=1) ====================
window.__playDemoDirector = async function () {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  resetToSinglePeony();
  await sleep(650);

  // Act 1: Lift & insert stems physically from the bottom tray into the Cobalt vase!
  const act1 = [
    { id: 'delphinium', angle: -7, neckX: -3, depth: -14, z: 2 },
    { id: 'crimson-tulip', angle: -21, neckX: -6, depth: 2, z: 5 },
    { id: 'chamomile', angle: 17, neckX: 5, depth: -8, z: 3 },
    { id: 'white-ranunculus', angle: 14, neckX: 5, depth: 8, z: 7 },
    { id: 'purple-anemone', angle: 4, neckX: 1, depth: 24, z: 8 },
  ];
  for (const item of act1) {
    await flyAndInsertFlower(item.id, null, { ...item, scale: 1 });
    await sleep(240);
  }

  // Act 2: Horizontal Vase Carousel peek (Cobalt -> Fluted Ivory -> Raw Terracotta)
  setVasePickerOpen(true);
  await sleep(500);
  setVase(1);
  await sleep(650);
  setVase(2);
  await sleep(650);
  setVasePickerOpen(false);
  await sleep(320);

  // Scroll bottom tray smoothly to reveal Pink Rose, Eucalyptus, Billy Ball, Burgundy Dahlia
  stemTray.scrollTo({ left: 260, behavior: 'smooth' });
  await sleep(420);

  // Act 3: Lift & insert remaining stems into the Terracotta Amphora
  const act3 = [
    { id: 'blush-rose', angle: -13, neckX: -4, depth: 18, z: 9 },
    { id: 'eucalyptus', angle: -29, neckX: -7, depth: -10, z: 1 },
    { id: 'billy-ball', angle: -31, neckX: -7, depth: 2, z: 6 },
    { id: 'burgundy-dahlia', angle: 26, neckX: 7, depth: 14, z: 7 },
    { id: 'white-ranunculus', angle: 16, neckX: 5, depth: 26, z: 10 },
  ];
  for (const item of act3) {
    await flyAndInsertFlower(item.id, null, { ...item, scale: 1 });
    await sleep(220);
  }
  await sleep(550);

  // Act 4: Wrap in real folded Kraft paper + crimson satin bow & type note
  setPhase('wrap');
  await sleep(750);
  const msg = 'Happy birthday, Mum';
  for (let i = 1; i <= msg.length; i++) {
    noteInput.value = msg.slice(0, i);
    await sleep(42);
  }
  await sleep(450);

  // Act 5: Guided Upward Pull-to-Send -> Undo Toast -> Arrived Loop
  tensionTrack.classList.add('visible');
  flickBundle.style.transform = 'translateY(-30px) scale(0.92)';
  tensionFill.style.width = '68%';
  flickLabel.textContent = 'Pull higher to lock';
  await sleep(420);
  flickBundle.style.transform = 'translateY(-58px) scale(0.9)';
  tensionFill.style.width = '100%';
  tensionFill.classList.add('locked');
  flickLabel.textContent = 'Release to send';
  await sleep(420);

  triggerSendFlight();
  await sleep(2500);
  await sleep(1600);

  return 'completed';
};
