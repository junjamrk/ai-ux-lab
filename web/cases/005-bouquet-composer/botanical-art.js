/**
 * AI UX Lab — Layered Botanical & Studio Vessel SVG Renderer
 * Zero external image dependencies, pure SVG DOM construction (zero innerHTML).
 */

const NS = 'http://www.w3.org/2000/svg';

function s(tag, attrs = {}, parent = null) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  if (parent) parent.appendChild(node);
  return node;
}

let uid = 0;
function gid(prefix) {
  uid += 1;
  return `${prefix}-${uid}`;
}

function addRadialGrad(defs, stops, cx = '42%', cy = '38%', r = '62%') {
  const id = gid('rg');
  const g = s('radialGradient', { id, cx, cy, r }, defs);
  for (const [offset, color, opacity] of stops) {
    const attrs = { offset, 'stop-color': color };
    if (opacity !== undefined) attrs['stop-opacity'] = opacity;
    s('stop', attrs, g);
  }
  return `url(#${id})`;
}

function addLinearGrad(defs, stops, x1 = '0%', y1 = '0%', x2 = '100%', y2 = '100%') {
  const id = gid('lg');
  const g = s('linearGradient', { id, x1, y1, x2, y2 }, defs);
  for (const [offset, color, opacity] of stops) {
    const attrs = { offset, 'stop-color': color };
    if (opacity !== undefined) attrs['stop-opacity'] = opacity;
    s('stop', attrs, g);
  }
  return `url(#${id})`;
}

function drawStemBase(svg, defs, cx, topY, bottomY, curve = 0, leaves = true) {
  const stemGrad = addLinearGrad(defs, [['0%', '#628a2c'], ['55%', '#4d7320'], ['100%', '#3b5a17']], '0%', '0%', '100%', '0%');
  s('path', {
    d: `M${cx} ${topY} Q${cx + curve} ${(topY + bottomY) * 0.5} ${cx} ${bottomY}`,
    stroke: stemGrad,
    'stroke-width': 3.2,
    'stroke-linecap': 'round',
    fill: 'none',
  }, svg);

  if (leaves) {
    const leafG = addLinearGrad(defs, [['0%', '#6e9638'], ['100%', '#3f611b']]);
    const ly = topY + 26;
    s('path', {
      d: `M${cx - 1} ${ly} C${cx - 16} ${ly - 6} ${cx - 24} ${ly - 16} ${cx - 20} ${ly - 22} C${cx - 10} ${ly - 18} ${cx - 4} ${ly - 8} ${cx - 1} ${ly} Z`,
      fill: leafG,
    }, svg);
    s('path', {
      d: `M${cx + 1} ${ly + 8} C${cx + 16} ${ly + 2} ${cx + 25} ${ly - 8} ${cx + 21} ${ly - 15} C${cx + 11} ${ly - 11} ${cx + 5} ${ly - 2} ${cx + 1} ${ly + 8} Z`,
      fill: leafG,
    }, svg);
  }
}

export function createFlowerSvg(kind, { compact = false } = {}) {
  const svg = s('svg', { viewBox: compact ? '0 0 112 195' : '0 0 112 224', preserveAspectRatio: 'xMidYMin meet' });
  const defs = s('defs', {}, svg);
  const cx = 56;
  const cy = compact ? 56 : 54;
  const bottomY = compact ? 190 : 254;

  // Hit wrapper so Studio Pro users can pluck individual blooms cleanly
  const bloomGroup = s('g', { class: 'bloom-hit' }, svg);

  if (kind === 'coral-peony') {
    drawStemBase(svg, defs, cx, cy + 20, bottomY, 2, true);
    svg.appendChild(bloomGroup);
    const outerG = addRadialGrad(defs, [['0%', '#ff997a'], ['55%', '#f25d41'], ['100%', '#c93822']]);
    const midG = addRadialGrad(defs, [['0%', '#ffb899'], ['60%', '#fa6f52'], ['100%', '#d9452c']]);
    const innerG = addRadialGrad(defs, [['0%', '#ffd8c2'], ['65%', '#ff7d5e'], ['100%', '#e04e34']]);
    for (let i = 0; i < 12; i++) {
      const a = (i * 30) * (Math.PI / 180);
      const px = cx + Math.cos(a) * 19;
      const py = cy + Math.sin(a) * 16;
      s('ellipse', { cx: px, cy: py, rx: 14, ry: 11, fill: outerG, transform: `rotate(${i * 30} ${px} ${py})`, opacity: 0.96 }, bloomGroup);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i * 36 + 15) * (Math.PI / 180);
      const px = cx + Math.cos(a) * 12;
      const py = cy + Math.sin(a) * 10;
      s('ellipse', { cx: px, cy: py, rx: 11.5, ry: 8.8, fill: midG, transform: `rotate(${i * 36 + 15} ${px} ${py})` }, bloomGroup);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * 45) * (Math.PI / 180);
      const px = cx + Math.cos(a) * 6.5;
      const py = cy + Math.sin(a) * 5.5;
      s('ellipse', { cx: px, cy: py, rx: 7.5, ry: 6, fill: innerG, transform: `rotate(${i * 45} ${px} ${py})` }, bloomGroup);
    }
    s('circle', { cx, cy, r: 7.5, fill: '#b91c1c', opacity: 0.65 }, bloomGroup);
    for (let i = 0; i < 14; i++) {
      const a = (i * 25.7) * (Math.PI / 180);
      const r = (i % 2 === 0) ? 4.8 : 2.6;
      s('circle', { cx: cx + Math.cos(a) * r, cy: cy + Math.sin(a) * r, r: 1.3, fill: '#fbbf24' }, bloomGroup);
    }
  } else if (kind === 'delphinium') {
    drawStemBase(svg, defs, cx, 24, bottomY, -2, false);
    svg.appendChild(bloomGroup);
    const petalG = addRadialGrad(defs, [['0%', '#93c5fd'], ['45%', '#2563eb'], ['100%', '#1e3a8a']]);
    const budG = addLinearGrad(defs, [['0%', '#8ca4c8'], ['100%', '#4d658c']]);
    // Top buds
    for (let i = 0; i < 5; i++) {
      const bx = cx + (i % 2 === 0 ? -4 : 4);
      const by = 14 + i * 7;
      s('ellipse', { cx: bx, cy: by, rx: 4, ry: 5.5, fill: budG, transform: `rotate(${i % 2 === 0 ? -18 : 18} ${bx} ${by})` }, bloomGroup);
    }
    // Floret clusters descending the spire
    const rows = [
      [0, 44, 0.8], [-9, 54, 0.9], [9, 56, 0.9], [-11, 68, 1.0], [10, 70, 1.0],
      [-2, 76, 1.0], [-12, 85, 1.05], [11, 86, 1.05], [0, 94, 1.05], [-9, 102, 0.95], [9, 104, 0.95],
    ];
    for (const [dx, y, sc] of rows) {
      const fx = cx + dx;
      for (let p = 0; p < 5; p++) {
        const a = (p * 72 - 90) * (Math.PI / 180);
        s('ellipse', {
          cx: fx + Math.cos(a) * 5.2 * sc,
          cy: y + Math.sin(a) * 4.8 * sc,
          rx: 5.4 * sc,
          ry: 4.1 * sc,
          fill: petalG,
          transform: `rotate(${p * 72} ${fx + Math.cos(a) * 5.2 * sc} ${y + Math.sin(a) * 4.8 * sc})`,
        }, bloomGroup);
      }
      s('circle', { cx: fx, cy: y, r: 2.1 * sc, fill: '#eff6ff' }, bloomGroup);
    }
  } else if (kind === 'crimson-tulip') {
    drawStemBase(svg, defs, cx, cy + 16, bottomY, 0, false);
    const leafG = addLinearGrad(defs, [['0%', '#628b31'], ['100%', '#385819']]);
    s('path', { d: `M${cx - 2} ${bottomY - 58} C${cx - 18} ${bottomY - 96} ${cx - 28} ${cy + 26} ${cx - 21} ${cy + 8} C${cx - 14} ${cy + 30} ${cx - 8} ${bottomY - 82} ${cx - 1} ${bottomY - 46} Z`, fill: leafG }, svg);
    s('path', { d: `M${cx + 2} ${bottomY - 52} C${cx + 18} ${bottomY - 94} ${cx + 26} ${cy + 30} ${cx + 20} ${cy + 14} C${cx + 13} ${cy + 34} ${cx + 8} ${bottomY - 78} ${cx + 1} ${bottomY - 42} Z`, fill: leafG }, svg);
    svg.appendChild(bloomGroup);
    const backG = addLinearGrad(defs, [['0%', '#991b1b'], ['100%', '#5c0c0c']]);
    const leftG = addLinearGrad(defs, [['0%', '#ef4444'], ['55%', '#dc2626'], ['100%', '#881111']]);
    const rightG = addLinearGrad(defs, [['0%', '#f87171'], ['50%', '#cc1b1b'], ['100%', '#7f1111']]);
    const centerG = addRadialGrad(defs, [['0%', '#f87171'], ['45%', '#dc2626'], ['100%', '#991b1b']], '38%', '30%');
    // Back center tip
    s('path', { d: `M${cx - 11} ${cy + 4} C${cx - 12} ${cy - 22} ${cx} ${cy - 30} ${cx} ${cy - 30} C${cx} ${cy - 30} ${cx + 12} ${cy - 22} ${cx + 11} ${cy + 4} Z`, fill: backG }, bloomGroup);
    // Left cupped petal
    s('path', { d: `M${cx} ${cy + 22} C${cx - 22} ${cy + 20} ${cx - 24} ${cy - 10} ${cx - 14} ${cy - 24} C${cx - 2} ${cy - 18} ${cx + 4} ${cy + 4} ${cx} ${cy + 22} Z`, fill: leftG }, bloomGroup);
    // Right cupped petal
    s('path', { d: `M${cx} ${cy + 22} C${cx + 22} ${cy + 20} ${cx + 24} ${cy - 10} ${cx + 14} ${cy - 24} C${cx + 2} ${cy - 18} ${cx - 4} ${cy + 4} ${cx} ${cy + 22} Z`, fill: rightG }, bloomGroup);
    // Front glossy petal
    s('path', { d: `M${cx} ${cy + 23} C${cx - 14} ${cy + 21} ${cx - 15} ${cy - 8} ${cx} ${cy - 21} C${cx + 15} ${cy - 8} ${cx + 14} ${cy + 21} ${cx} ${cy + 23} Z`, fill: centerG }, bloomGroup);
    s('path', { d: `M${cx - 5} ${cy - 6} C${cx - 6} ${cy + 2} ${cx - 4} ${cy + 10} ${cx - 2} ${cy + 14}`, stroke: 'rgba(255,255,255,0.28)', 'stroke-width': 2.2, 'stroke-linecap': 'round', fill: 'none' }, bloomGroup);
  } else if (kind === 'chamomile') {
    drawStemBase(svg, defs, cx, cy + 28, bottomY, 1, true);
    // Branching twigs
    const twigs = [[cx - 20, cy - 4], [cx + 2, cy - 18], [cx + 20, cy - 2], [cx - 10, cy + 16], [cx + 14, cy + 18]];
    for (const [tx, ty] of twigs) {
      s('path', { d: `M${cx} ${cy + 42} Q${(cx + tx) * 0.5} ${(cy + 42 + ty) * 0.5 + 4} ${tx} ${ty}`, stroke: '#5c822c', 'stroke-width': 2, fill: 'none' }, svg);
    }
    svg.appendChild(bloomGroup);
    const centerG = addRadialGrad(defs, [['0%', '#fde047'], ['65%', '#f59e0b'], ['100%', '#b45309']]);
    for (const [tx, ty] of twigs) {
      for (let p = 0; p < 10; p++) {
        const a = (p * 36) * (Math.PI / 180);
        const px = tx + Math.cos(a) * 8.5;
        const py = ty + Math.sin(a) * 8.5;
        s('ellipse', { cx: px, cy: py, rx: 5.6, ry: 2.3, fill: '#fffdf7', stroke: '#e8e4d8', 'stroke-width': 0.5, transform: `rotate(${p * 36} ${px} ${py})` }, bloomGroup);
      }
      s('circle', { cx: tx, cy: ty, r: 4.8, fill: centerG }, bloomGroup);
    }
  } else if (kind === 'white-ranunculus') {
    drawStemBase(svg, defs, cx, cy + 22, bottomY, -1, true);
    svg.appendChild(bloomGroup);
    const outerG = addRadialGrad(defs, [['0%', '#ffffff'], ['72%', '#f4f3ec'], ['100%', '#d9d6ca']]);
    const innerG = addRadialGrad(defs, [['0%', '#f7fee7'], ['60%', '#f5f4ee'], ['100%', '#dedcd1']]);
    const rings = [
      { count: 14, dist: 21, rx: 12, ry: 9, fill: outerG },
      { count: 12, dist: 15, rx: 10.5, ry: 7.5, fill: outerG },
      { count: 10, dist: 10, rx: 8.5, ry: 6, fill: innerG },
      { count: 8, dist: 5.5, rx: 6, ry: 4.5, fill: innerG },
    ];
    for (const ring of rings) {
      for (let i = 0; i < ring.count; i++) {
        const deg = i * (360 / ring.count) + ring.dist * 7;
        const a = deg * (Math.PI / 180);
        const px = cx + Math.cos(a) * ring.dist;
        const py = cy + Math.sin(a) * ring.dist;
        s('ellipse', { cx: px, cy: py, rx: ring.rx, ry: ring.ry, fill: ring.fill, stroke: 'rgba(150,145,130,0.22)', 'stroke-width': 0.65, transform: `rotate(${deg} ${px} ${py})` }, bloomGroup);
      }
    }
    s('circle', { cx, cy, r: 4.6, fill: '#a3c94c' }, bloomGroup);
    s('circle', { cx, cy, r: 2.2, fill: '#658a24' }, bloomGroup);
  } else if (kind === 'purple-anemone') {
    drawStemBase(svg, defs, cx, cy + 20, bottomY, 0, true);
    svg.appendChild(bloomGroup);
    const p1 = addRadialGrad(defs, [['0%', '#a855f7'], ['52%', '#6d28d9'], ['100%', '#4c1d95']]);
    const p2 = addRadialGrad(defs, [['0%', '#c084fc'], ['55%', '#7e22ce'], ['100%', '#3b0764']]);
    for (let i = 0; i < 8; i++) {
      const deg = i * 45;
      const a = deg * (Math.PI / 180);
      const px = cx + Math.cos(a) * 16;
      const py = cy + Math.sin(a) * 15;
      s('ellipse', { cx: px, cy: py, rx: 14, ry: 11.5, fill: i % 2 === 0 ? p1 : p2, transform: `rotate(${deg} ${px} ${py})` }, bloomGroup);
    }
    s('circle', { cx, cy, r: 10.5, fill: '#1e1b4b' }, bloomGroup);
    s('circle', { cx, cy, r: 6.5, fill: '#0f172a' }, bloomGroup);
    for (let i = 0; i < 16; i++) {
      const a = (i * 22.5) * (Math.PI / 180);
      s('circle', { cx: cx + Math.cos(a) * 8.6, cy: cy + Math.sin(a) * 8.6, r: 1.05, fill: '#e0e7ff' }, bloomGroup);
    }
  } else if (kind === 'blush-rose') {
    drawStemBase(svg, defs, cx, cy + 22, bottomY, 1, true);
    svg.appendChild(bloomGroup);
    const outerG = addRadialGrad(defs, [['0%', '#fce7f3'], ['65%', '#f9a8d4'], ['100%', '#db7aa8']]);
    const midG = addRadialGrad(defs, [['0%', '#fff1f2'], ['60%', '#f4a7c3'], ['100%', '#e07b9d']]);
    const coreG = addRadialGrad(defs, [['0%', '#fed7aa'], ['55%', '#fb7185'], ['100%', '#e11d48']]);
    for (let i = 0; i < 12; i++) {
      const deg = i * 30;
      const a = deg * (Math.PI / 180);
      const px = cx + Math.cos(a) * 19;
      const py = cy + Math.sin(a) * 17;
      s('ellipse', { cx: px, cy: py, rx: 13.5, ry: 10.5, fill: outerG, stroke: 'rgba(219,122,168,0.22)', 'stroke-width': 0.6, transform: `rotate(${deg} ${px} ${py})` }, bloomGroup);
    }
    for (let i = 0; i < 10; i++) {
      const deg = i * 36 + 18;
      const a = deg * (Math.PI / 180);
      const px = cx + Math.cos(a) * 11.5;
      const py = cy + Math.sin(a) * 10.5;
      s('ellipse', { cx: px, cy: py, rx: 10, ry: 7.5, fill: midG, stroke: 'rgba(219,122,168,0.25)', 'stroke-width': 0.6, transform: `rotate(${deg} ${px} ${py})` }, bloomGroup);
    }
    for (let i = 0; i < 6; i++) {
      const deg = i * 60;
      const a = deg * (Math.PI / 180);
      const px = cx + Math.cos(a) * 4.5;
      const py = cy + Math.sin(a) * 4;
      s('ellipse', { cx: px, cy: py, rx: 6.2, ry: 4.8, fill: coreG, opacity: 0.85, transform: `rotate(${deg} ${px} ${py})` }, bloomGroup);
    }
  } else if (kind === 'eucalyptus') {
    const stemG = addLinearGrad(defs, [['0%', '#627d6e'], ['100%', '#41594b']]);
    s('path', { d: `M${cx} ${18} Q${cx - 6} ${90} ${cx} ${bottomY}`, stroke: stemG, 'stroke-width': 2.5, 'stroke-linecap': 'round', fill: 'none' }, svg);
    svg.appendChild(bloomGroup);
    const leafG = addRadialGrad(defs, [['0%', '#a5bbb0'], ['60%', '#789485'], ['100%', '#556f61']]);
    const pairs = [
      [24, 0.72], [44, 0.85], [66, 0.95], [90, 1.0], [116, 0.96],
    ];
    for (const [y, sc] of pairs) {
      s('ellipse', { cx: cx - 15 * sc, cy: y, rx: 11.5 * sc, ry: 8.5 * sc, fill: leafG, transform: `rotate(-24 ${cx - 15 * sc} ${y})` }, bloomGroup);
      s('ellipse', { cx: cx + 15 * sc, cy: y + 7, rx: 11.5 * sc, ry: 8.5 * sc, fill: leafG, transform: `rotate(24 ${cx + 15 * sc} ${y + 7})` }, bloomGroup);
    }
    s('ellipse', { cx: cx - 1, cy: 13, rx: 6.5, ry: 8, fill: leafG }, bloomGroup);
  } else if (kind === 'billy-ball') {
    drawStemBase(svg, defs, cx, cy + 14, bottomY, 0, false);
    svg.appendChild(bloomGroup);
    const ballG = addRadialGrad(defs, [['0%', '#fef08a'], ['42%', '#facc15'], ['82%', '#ca8a04'], ['100%', '#a16207']], '36%', '32%');
    s('circle', { cx, cy: cy + 4, r: 17, fill: ballG }, bloomGroup);
    for (let i = 0; i < 24; i++) {
      const a = i * 2.399;
      const r = Math.sqrt(i / 24) * 13.5;
      s('circle', { cx: cx + Math.cos(a) * r, cy: cy + 4 + Math.sin(a) * r, r: 1.45, fill: i % 3 === 0 ? '#fef9c3' : '#b45309', opacity: 0.65 }, bloomGroup);
    }
  } else if (kind === 'burgundy-dahlia') {
    drawStemBase(svg, defs, cx, cy + 20, bottomY, 0, true);
    svg.appendChild(bloomGroup);
    const pOuter = addLinearGrad(defs, [['0%', '#7f1d1d'], ['65%', '#4c0519'], ['100%', '#28020b']]);
    const pMid = addLinearGrad(defs, [['0%', '#9f1239'], ['65%', '#580a20'], ['100%', '#330310']]);
    const pCore = addRadialGrad(defs, [['0%', '#be185d'], ['55%', '#4c0519'], ['100%', '#1f0209']]);
    for (let ring = 0; ring < 3; ring++) {
      const count = ring === 0 ? 16 : ring === 1 ? 12 : 8;
      const dist = ring === 0 ? 18 : ring === 1 ? 11.5 : 5.5;
      const rx = ring === 0 ? 11 : ring === 1 ? 8.5 : 5.5;
      const ry = ring === 0 ? 4.8 : ring === 1 ? 4.2 : 3.4;
      const fill = ring === 0 ? pOuter : ring === 1 ? pMid : pCore;
      for (let i = 0; i < count; i++) {
        const deg = i * (360 / count) + ring * 14;
        const a = deg * (Math.PI / 180);
        const px = cx + Math.cos(a) * dist;
        const py = cy + Math.sin(a) * dist;
        s('ellipse', { cx: px, cy: py, rx, ry, fill, transform: `rotate(${deg} ${px} ${py})` }, bloomGroup);
      }
    }
    s('circle', { cx, cy, r: 4.5, fill: '#2c020c' }, bloomGroup);
  }

  return svg;
}

export function createVaseSvg(index) {
  const svg = s('svg', { viewBox: '0 0 120 136' });
  const defs = s('defs', {}, svg);

  // Soft studio contact shadow
  s('ellipse', { cx: 60, cy: 130, rx: 32, ry: 4.5, fill: 'rgba(0,0,0,0.14)' }, svg);

  if (index === 0) {
    // Cobalt Glazed Ceramic Amphora
    const bodyG = addRadialGrad(defs, [['0%', '#2563eb'], ['36%', '#1035b0'], ['78%', '#09227a'], ['100%', '#05154d']], '36%', '34%', '72%');
    const rimG = addLinearGrad(defs, [['0%', '#1e40af'], ['50%', '#0f287c'], ['100%', '#1d4ed8']], '0%', '0%', '100%', '0%');
    s('path', { d: 'M42 18 L78 18 L78 36 C96 44 104 64 101 88 C98 111 86 126 75 129 L45 129 C34 126 22 111 19 88 C16 64 24 44 42 36 Z', fill: bodyG }, svg);
    s('ellipse', { cx: 60, cy: 18, rx: 18, ry: 3.5, fill: rimG }, svg);
    s('ellipse', { cx: 60, cy: 18, rx: 14, ry: 2.2, fill: '#06133d' }, svg);
    // Glossy studio window reflection
    s('path', { d: 'M36 48 C27 59 25 78 30 96 C32 103 36 106 39 102 C35 86 35 66 43 52 C45 48 40 44 36 48 Z', fill: 'rgba(255,255,255,0.22)' }, svg);
    s('path', { d: 'M48 21 L48 34', stroke: 'rgba(255,255,255,0.28)', 'stroke-width': 3.5, 'stroke-linecap': 'round' }, svg);
  } else if (index === 1) {
    // Fluted Ivory Stoneware Vase
    const baseG = addLinearGrad(defs, [['0%', '#f4f2ec'], ['50%', '#e6e2d8'], ['100%', '#cfcabd']], '0%', '0%', '100%', '0%');
    const clipId = gid('flute-clip');
    const cp = s('clipPath', { id: clipId }, defs);
    s('path', { d: 'M40 16 L80 16 L82 28 C94 34 100 48 99 78 C98 106 90 126 78 129 L42 129 C30 126 22 106 21 78 C20 48 26 34 38 28 Z' }, cp);
    s('path', { d: 'M40 16 L80 16 L82 28 C94 34 100 48 99 78 C98 106 90 126 78 129 L42 129 C30 126 22 106 21 78 C20 48 26 34 38 28 Z', fill: baseG }, svg);
    // 14 subtle vertical stoneware ribs
    const ribs = s('g', { 'clip-path': `url(#${clipId})` }, svg);
    for (let x = 23; x <= 97; x += 5.5) {
      s('rect', { x, y: 27, width: 2.3, height: 103, rx: 1, fill: 'rgba(130, 122, 108, 0.2)' }, ribs);
      s('rect', { x: x + 2.3, y: 27, width: 1.6, height: 103, rx: 0.8, fill: 'rgba(255, 255, 255, 0.55)' }, ribs);
    }
    s('rect', { x: 39, y: 15, width: 42, height: 12, rx: 3, fill: baseG }, svg);
    s('ellipse', { cx: 60, cy: 16, rx: 20, ry: 3, fill: '#d6d1c6' }, svg);
    s('ellipse', { cx: 60, cy: 16, rx: 16, ry: 2, fill: '#b8b2a4' }, svg);
  } else {
    // Raw Terracotta Amphora
    const terraG = addRadialGrad(defs, [['0%', '#d98c5f'], ['42%', '#b8683e'], ['82%', '#8f4a27'], ['100%', '#6d3519']], '38%', '36%', '70%');
    const neckG = addLinearGrad(defs, [['0%', '#c97b50'], ['55%', '#a35832'], ['100%', '#824222']], '0%', '0%', '100%', '0%');
    s('path', { d: 'M38 14 C44 26 44 36 39 44 C24 58 20 82 26 104 C31 119 40 127 48 129 L72 129 C80 127 89 119 94 104 C100 82 96 58 81 44 C76 36 76 26 82 14 Z', fill: terraG }, svg);
    s('ellipse', { cx: 60, cy: 14, rx: 22, ry: 3.4, fill: neckG }, svg);
    s('ellipse', { cx: 60, cy: 14, rx: 18, ry: 2.1, fill: '#5b2b13' }, svg);
    // Subtle matte earthenware speckle dots
    for (let i = 0; i < 28; i++) {
      const sx = 32 + ((i * 23) % 56);
      const sy = 44 + ((i * 31) % 76);
      s('circle', { cx: sx, cy: sy, r: 0.9, fill: i % 2 === 0 ? 'rgba(255,235,215,0.22)' : 'rgba(65,25,10,0.2)' }, svg);
    }
  }

  return svg;
}

export function createKraftBackSvg() {
  const svg = s('svg', { viewBox: '0 0 248 344' });
  const defs = s('defs', {}, svg);
  const backG = addLinearGrad(defs, [['0%', '#cfa67b'], ['55%', '#b88b5e'], ['100%', '#9c7046']], '0%', '0%', '100%', '100%');
  s('path', {
    d: 'M24 38 C76 58 172 58 224 38 L174 206 L74 206 Z',
    fill: backG,
    filter: 'drop-shadow(0 8px 16px rgba(80,50,20,0.16))',
  }, svg);
  s('path', {
    d: 'M24 38 L52 54 L94 198 L74 206 Z',
    fill: 'rgba(255,245,230,0.14)',
  }, svg);
  return svg;
}

export function createKraftFrontSvg() {
  const svg = s('svg', { viewBox: '0 0 248 344' });
  const defs = s('defs', {}, svg);
  const leftFoldG = addLinearGrad(defs, [['0%', '#dcb88e'], ['55%', '#bf9366'], ['100%', '#9b6f45']], '0%', '0%', '100%', '100%');
  const rightFoldG = addLinearGrad(defs, [['0%', '#cfa579'], ['55%', '#b08256'], ['100%', '#8b6039']], '100%', '0%', '0%', '100%');
  const skirtG = addLinearGrad(defs, [['0%', '#a5794e'], ['45%', '#c79e72'], ['100%', '#9e7248']], '0%', '0%', '100%', '0%');
  const bowG = addLinearGrad(defs, [['0%', '#ef4444'], ['48%', '#b91c1c'], ['100%', '#7f1d1d']], '0%', '0%', '100%', '100%');

  // Bottom gathered paper skirt below ribbon
  s('path', {
    d: 'M108 242 L140 242 L168 326 C152 336 138 334 124 328 C110 335 94 335 80 325 Z',
    fill: skirtG,
    filter: 'drop-shadow(0 12px 16px rgba(60,36,16,0.22))',
  }, svg);
  // Skirt shadow pleats
  s('path', { d: 'M120 244 L112 330 M130 244 L142 331', stroke: 'rgba(65,38,14,0.28)', 'stroke-width': 2.2 }, svg);

  // Right outer paper fold
  s('path', {
    d: 'M216 116 L142 246 L98 246 L144 166 Z',
    fill: rightFoldG,
    filter: 'drop-shadow(-4px 6px 10px rgba(60,36,16,0.18))',
  }, svg);

  // Left overlapping front paper fold
  s('path', {
    d: 'M32 114 L154 202 L138 246 L106 246 Z',
    fill: leftFoldG,
    filter: 'drop-shadow(4px 6px 12px rgba(60,36,16,0.18))',
  }, svg);

  // Crisp paper fold crease highlight
  s('path', { d: 'M32 114 L154 202', stroke: 'rgba(255,244,228,0.42)', 'stroke-width': 1.2, fill: 'none' }, svg);

  // Glossy Crimson Satin Ribbon Tails
  s('path', { d: 'M118 244 L84 290 L102 287 L124 252 Z', fill: bowG, filter: 'drop-shadow(0 4px 6px rgba(90,10,10,0.25))' }, svg);
  s('path', { d: 'M130 244 L164 290 L146 287 L124 252 Z', fill: bowG, filter: 'drop-shadow(0 4px 6px rgba(90,10,10,0.25))' }, svg);

  // Satin Ribbon Loops
  s('path', { d: 'M122 240 C102 224 84 230 88 245 C92 257 108 253 122 246 Z', fill: bowG }, svg);
  s('path', { d: 'M126 240 C146 224 164 230 160 245 C156 257 140 253 126 246 Z', fill: bowG }, svg);

  // Ribbon Highlight & Center Knot
  s('path', { d: 'M94 239 C102 235 110 237 118 241', stroke: 'rgba(255,220,220,0.45)', 'stroke-width': 1.8, 'stroke-linecap': 'round', fill: 'none' }, svg);
  s('path', { d: 'M154 239 C146 235 138 237 130 241', stroke: 'rgba(255,220,220,0.45)', 'stroke-width': 1.8, 'stroke-linecap': 'round', fill: 'none' }, svg);
  s('rect', { x: 117, y: 235, width: 14, height: 13, rx: 4, fill: '#991b1b' }, svg);
  s('rect', { x: 119, y: 237, width: 10, height: 4, rx: 2, fill: 'rgba(255,220,220,0.35)' }, svg);

  return svg;
}

export function createAvatarSvg(person = 'mum') {
  const palettes = {
    mum: { bg: '#fde68a', hair: '#d4d4d8', skin: '#f5cbb0', shirt: '#115e59' },
    alex: { bg: '#bfdbfe', hair: '#27272a', skin: '#eab996', shirt: '#1d4ed8' },
    maya: { bg: '#fbcfe8', hair: '#3f2318', skin: '#dca37e', shirt: '#7c3aed' },
    leo: { bg: '#bbf7d0', hair: '#44403c', skin: '#f1c29b', shirt: '#374151' },
  };
  const pal = palettes[person] || palettes.mum;
  const svg = s('svg', { viewBox: '0 0 40 40', width: '100%', height: '100%' });
  s('rect', { width: 40, height: 40, fill: pal.bg }, svg);
  // Shoulders
  s('path', { d: 'M6 40 C8 30 14 27 20 27 C26 27 32 30 34 40 Z', fill: pal.shirt }, svg);
  // Hair back
  s('path', { d: 'M10 18 C10 9 14 6 20 6 C26 6 30 9 30 18 C31 24 29 29 26 29 L14 29 C11 29 9 24 10 18 Z', fill: pal.hair }, svg);
  // Neck & face
  s('rect', { x: 17.5, y: 23, width: 5, height: 6, rx: 2, fill: pal.skin }, svg);
  s('ellipse', { cx: 20, cy: 17.5, rx: 7.2, ry: 8.5, fill: pal.skin }, svg);
  // Soft bangs
  s('path', { d: 'M12.5 16 C13 10 17 8 20 8 C23 8 27 10 27.5 16 C25 13 22 12 20 12 C18 12 15 13 12.5 16 Z', fill: pal.hair }, svg);
  // Eyes & warm smile
  s('circle', { cx: 17.5, cy: 17.5, r: 0.9, fill: '#1f2937' }, svg);
  s('circle', { cx: 22.5, cy: 17.5, r: 0.9, fill: '#1f2937' }, svg);
  s('path', { d: 'M17.5 21.2 Q20 23.2 22.5 21.2', stroke: '#9f4a3c', 'stroke-width': 1.2, 'stroke-linecap': 'round', fill: 'none' }, svg);
  return svg;
}

export function createCareItemSvg(kind) {
  const svg = s('svg', { viewBox: '0 0 36 36', width: 28, height: 28 });
  if (kind === 'candle') {
    s('rect', { x: 9, y: 12, width: 18, height: 19, rx: 4, fill: '#e7e0d3', stroke: '#c5baaa', 'stroke-width': 1 }, svg);
    s('rect', { x: 12, y: 17, width: 12, height: 8, rx: 1.5, fill: '#ffffff' }, svg);
    s('path', { d: 'M18 5 C20 8 20 10.5 18 11.5 C16 10.5 16 8 18 5 Z', fill: '#f59e0b' }, svg);
  } else if (kind === 'chocolate') {
    s('rect', { x: 8, y: 7, width: 20, height: 23, rx: 3, fill: '#5b3420' }, svg);
    s('rect', { x: 8, y: 16, width: 20, height: 14, rx: 2, fill: '#d6a56e' }, svg);
    s('line', { x1: 14.5, y1: 7, x2: 14.5, y2: 16, stroke: '#3f2113', 'stroke-width': 1 }, svg);
    s('line', { x1: 21.5, y1: 7, x2: 21.5, y2: 16, stroke: '#3f2113', 'stroke-width': 1 }, svg);
  } else if (kind === 'matcha') {
    s('rect', { x: 9, y: 10, width: 18, height: 20, rx: 4, fill: '#4d7c4f' }, svg);
    s('rect', { x: 8, y: 8, width: 20, height: 5, rx: 2, fill: '#2f5232' }, svg);
    s('circle', { cx: 18, cy: 20, r: 4.5, fill: '#e6f0e4' }, svg);
  } else if (kind === 'polaroid') {
    s('rect', { x: 8, y: 7, width: 20, height: 23, rx: 2, fill: '#ffffff', stroke: '#d4d4d8', 'stroke-width': 1 }, svg);
    s('rect', { x: 10.5, y: 9.5, width: 15, height: 13.5, rx: 1, fill: '#93c5fd' }, svg);
    s('circle', { cx: 14.5, cy: 13.5, r: 2, fill: '#fde047' }, svg);
    s('path', { d: 'M10.5 23 L16 17.5 L20 20.5 L23 18 L25.5 23 Z', fill: '#3b82f6' }, svg);
  } else if (kind === 'cream') {
    s('path', { d: 'M12 8 L24 8 L22 26 L14 26 Z', fill: '#f3d8ce', stroke: '#dfb7a8', 'stroke-width': 1 }, svg);
    s('rect', { x: 15.5, y: 26, width: 5, height: 4, rx: 1, fill: '#3f3f46' }, svg);
  } else {
    // tea
    s('rect', { x: 9, y: 10, width: 18, height: 19, rx: 3, fill: '#fef3c7', stroke: '#e5c97a', 'stroke-width': 1 }, svg);
    s('circle', { cx: 18, cy: 19.5, r: 4, fill: '#f59e0b' }, svg);
  }
  return svg;
}
