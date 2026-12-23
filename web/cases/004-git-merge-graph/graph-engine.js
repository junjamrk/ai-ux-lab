/**
 * AI UX Lab — Persistent-DOM Interactive Git Graph Engine
 *
 * Zero innerHTML re-renders after mount. Every state mutation updates classes,
 * CSS variables, SVG paths, and textContent so 60fps spring/bezier transitions,
 * sliding capsule thumbs, blur-slide token swaps, and CSS Grid 0fr->1fr drawers
 * stay completely uninterrupted.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function createCheckSvg(className = 'cb-check') {
  const s = svgEl('svg', { viewBox: '0 0 12 12', fill: 'none', class: className, 'aria-hidden': 'true' });
  const p = svgEl('path', {
    d: 'M2.5 6.3L5 8.8l4.5-5.3',
    stroke: 'currentColor',
    'stroke-width': '1.7',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  });
  s.appendChild(p);
  return s;
}

function createMergeIconSvg(className = 'btn-icon') {
  const s = svgEl('svg', { width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', class: className, 'aria-hidden': 'true' });
  s.appendChild(svgEl('circle', { cx: 4, cy: 3.5, r: 1.75, stroke: 'currentColor', 'stroke-width': 1.4 }));
  s.appendChild(svgEl('circle', { cx: 4, cy: 12.5, r: 1.75, stroke: 'currentColor', 'stroke-width': 1.4 }));
  s.appendChild(svgEl('circle', { cx: 12, cy: 12.5, r: 1.75, stroke: 'currentColor', 'stroke-width': 1.4 }));
  s.appendChild(svgEl('path', { d: 'M4 5.25v5.5M5.75 3.5H9a3 3 0 0 1 3 3v4.25', stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linecap': 'round' }));
  return s;
}

function createAlertSvg() {
  const s = svgEl('svg', { width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' });
  s.appendChild(svgEl('path', { d: 'M8 2.2l6.1 10.9H1.9L8 2.2z', stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }));
  s.appendChild(svgEl('path', { d: 'M8 6.2v3.3', stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linecap': 'round' }));
  s.appendChild(svgEl('circle', { cx: 8, cy: 11.4, r: 0.75, fill: 'currentColor' }));
  return s;
}

function createCheckCircleSvg() {
  const s = svgEl('svg', { width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' });
  s.appendChild(svgEl('path', { d: 'M3.2 8.4l3.1 3.1 6.5-7', stroke: 'currentColor', 'stroke-width': 1.65, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return s;
}

function createRepoIconSvg() {
  const s = svgEl('svg', { width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' });
  s.appendChild(svgEl('path', {
    d: 'M8 1.5a6.5 6.5 0 0 0-2.05 12.67c.32.06.44-.14.44-.31v-1.1c-1.8.39-2.18-.87-2.18-.87-.3-.75-.72-.95-.72-.95-.59-.4.04-.39.04-.39.65.05.99.67.99.67.58.99 1.52.7 1.89.54.06-.42.23-.7.41-.86-1.44-.16-2.95-.72-2.95-3.2 0-.7.25-1.28.67-1.73-.07-.17-.29-.82.06-1.7 0 0 .55-.18 1.79.66a6.2 6.2 0 0 1 3.26 0c1.24-.84 1.78-.66 1.78-.66.36.88.14 1.53.07 1.7.42.45.67 1.03.67 1.73 0 2.49-1.52 3.04-2.96 3.2.23.2.44.6.44 1.2v1.78c0 .17.12.38.45.31A6.5 6.5 0 0 0 8 1.5z',
    fill: 'currentColor',
  }));
  return s;
}

function createDocIconSvg() {
  const s = svgEl('svg', { width: 12.5, height: 12.5, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' });
  s.appendChild(svgEl('rect', { x: 3, y: 2, width: 10, height: 12, rx: 1.8, stroke: 'currentColor', 'stroke-width': 1.35 }));
  s.appendChild(svgEl('path', { d: 'M5.5 6h5M5.5 8.8h5M5.5 11.4h3', stroke: 'currentColor', 'stroke-width': 1.25, 'stroke-linecap': 'round' }));
  return s;
}

function blurSwapText(node, nextText) {
  if (!node || node.textContent === nextText) return;
  node.classList.add('is-swapping');
  clearTimeout(node._swapTimer);
  node._swapTimer = setTimeout(() => {
    node.textContent = nextText;
    node.classList.remove('is-swapping');
  }, 110);
}

const SCRAMBLE_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';

function scrambleTo(node, target, durationMs = 460) {
  if (!node) return;
  clearInterval(node._scrambleTimer);
  const start = performance.now();
  node.classList.add('scrambling');
  node._scrambleTimer = setInterval(() => {
    const p = Math.min(1, (performance.now() - start) / durationMs);
    if (p >= 1) {
      clearInterval(node._scrambleTimer);
      node.textContent = target;
      node.classList.remove('scrambling');
      return;
    }
    const revealed = Math.floor(p * target.length);
    let out = '';
    for (let i = 0; i < target.length; i++) {
      if (target[i] === ' ') out += ' ';
      else if (i < revealed) out += target[i];
      else out += SCRAMBLE_CHARS[(Math.floor(Math.random() * SCRAMBLE_CHARS.length))];
    }
    node.textContent = out;
  }, 32);
}

export function createGraphCard(container, config, callbacks = {}) {
  const state = {
    phase: config.initialPhase || 'conflict',
    mode: config.initialMode || 'pro',
    picks: {}, // hunkId -> optionIndex (0|1|2) or undefined
    expandedRows: new Set(),
    originalResolvedCount: 0,
    tooltipForce: null,
  };

  // Persistent DOM scaffold
  const card = el('div', 'graph-card');
  const sheen = el('div', 'card-sheen');
  card.appendChild(sheen);

  // Header
  const header = el('div', 'gc-header');
  const titleGroup = el('div', 'gc-title-group');
  const titleEl = el('h2', 'gc-title', config.title);
  const refEl = el('span', 'gc-ref tabular', config.ref || '');
  titleGroup.append(titleEl, refEl);

  const statusWrap = el('div', 'gc-status');
  const statusDot = el('span', 'gc-status-dot');
  const statusLabel = el('span', 'blur-swap', config.labels.open || 'Open');
  statusWrap.append(statusDot, statusLabel);
  header.append(titleGroup, statusWrap);
  card.appendChild(header);

  // Rows host
  const rowsHost = el('div', 'gc-rows');
  card.appendChild(rowsHost);

  const rowRefs = new Map();
  const hunkRefs = new Map();

  for (const row of config.rows) {
    const wrap = el('div', 'graph-row-wrap');
    if (row.collapsedByDefault) wrap.classList.add('collapsed');
    const clip = el('div', 'graph-row-clip');
    const rowEl = el('div', 'graph-row');
    if (row.hunks && row.hunks.length > 0) rowEl.classList.add('is-conflict');

    // Gutter spans FULL row height (including expanded conflict drawer!)
    const gutter = el('div', 'row-gutter');
    if (row.rails) {
      for (const rail of row.rails) {
        const r = el('span', `lane-rail l${rail.lane} seg-${rail.seg}`);
        gutter.appendChild(r);
      }
    }
    if (row.curves) {
      const svg = svgEl('svg', { viewBox: '0 0 54 27', class: 'lane-curve', 'aria-hidden': 'true' });
      for (const c of row.curves) {
        const p = svgEl('path', { d: c.d, class: c.cls || '' });
        svg.appendChild(p);
      }
      gutter.appendChild(svg);
    }

    // Commit Node
    let nodeGlyph = null;
    const node = el('span', `commit-node l${row.lane}`);
    if (row.isTop) {
      node.classList.add('node-top');
      node.appendChild(el('span', 'node-spinner'));
      nodeGlyph = el('span', 'node-glyph', '!');
      node.appendChild(nodeGlyph);
    } else if (row.hollow) {
      node.classList.add('is-hollow');
    } else if (row.hunks && row.hunks.length > 0) {
      node.classList.add('node-amber');
    }
    gutter.appendChild(node);
    rowEl.appendChild(gutter);

    // Row Head
    const head = el('div', 'row-head');
    head.appendChild(el('span', 'gutter-spacer'));

    const mainCol = el('div', 'row-main');
    const rowTitle = el('span', `row-title blur-swap${row.muted ? ' muted' : ''}`, row.title);
    mainCol.appendChild(rowTitle);

    let branchPill = null;
    if (row.branch) {
      branchPill = el('span', `branch-pill ${row.branchTone || 'main'}`, row.branch);
      if (row.branchHiddenInitially) branchPill.classList.add('hidden');
      mainCol.appendChild(branchPill);
    }

    let badge = null;
    let badgeNum = null;
    let expandHint = null;
    if (row.hunks && row.hunks.length > 0) {
      badge = el('span', 'conflict-badge tabular');
      badgeNum = el('span', 'cb-num', String(row.hunks.length));
      badge.append(badgeNum, createCheckSvg('cb-check'));
      mainCol.appendChild(badge);
      expandHint = el('span', 'row-expand-hint', config.labels.inspectHint || 'Inspect');
      mainCol.appendChild(expandHint);
    }

    const metaCol = el('div', 'row-meta tabular');
    const hashEl = row.hash ? el('span', 'hash', row.hash) : null;
    const metaTextEl = el('span', 'blur-swap', row.meta || '');
    if (hashEl) metaCol.appendChild(hashEl);
    metaCol.appendChild(metaTextEl);

    head.append(mainCol, metaCol);
    rowEl.appendChild(head);

    // Studio Pro Inline Semantic Conflict Drawer
    let drawer = null;
    if (row.hunks && row.hunks.length > 0) {
      drawer = el('div', 'hunk-drawer');
      const dInner = el('div', 'hunk-drawer-inner');
      const hunkList = el('div', 'hunk-list');

      for (const hunk of row.hunks) {
        const hCard = el('div', 'hunk-card');

        const hTop = el('div', 'hunk-top');
        const hFileGroup = el('div', 'hunk-file-group');
        hFileGroup.append(
          el('span', 'hunk-file', hunk.file),
          el('span', 'hunk-lines', hunk.lines)
        );
        const hTopRight = el('div', 'hunk-top-right');
        const impactPill = el('span', 'hunk-impact-pill blur-swap', config.labels.needsPick || 'Conflict');
        const undoBtn = el('button', 'hunk-undo-btn', config.labels.undo || 'Undo');
        undoBtn.type = 'button';
        hTopRight.append(impactPill, undoBtn);
        hTop.append(hFileGroup, hTopRight);

        // Tactile Pick Segmented Pill (percentage-based thumb for zero jitter!)
        const seg = el('div', 'pick-seg');
        const thumb = el('span', 'pick-seg-thumb');
        thumb.style.width = 'calc((100% - 8px) / 3)';
        seg.appendChild(thumb);

        const pickButtons = hunk.options.map((opt, idx) => {
          const btn = el('button', 'pick-btn', opt.label);
          btn.type = 'button';
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            selectHunkOption(hunk.id, idx);
          });
          seg.appendChild(btn);
          return btn;
        });

        // Live semantic resulting line + downstream impact note
        const preview = el('div', 'hunk-preview');
        const codeEl = el('div', 'hunk-code blur-swap', hunk.conflictSnippet);
        const noteEl = el('div', 'hunk-note blur-swap', hunk.conflictNote);
        preview.append(codeEl, noteEl);

        undoBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          undoHunk(hunk.id);
        });

        hCard.append(hTop, seg, preview);
        hunkList.appendChild(hCard);

        hunkRefs.set(hunk.id, {
          hunk,
          rowId: row.id,
          card: hCard,
          impactPill,
          undoBtn,
          thumb,
          pickButtons,
          codeEl,
          noteEl,
        });
      }

      dInner.appendChild(hunkList);
      drawer.appendChild(dInner);
      rowEl.appendChild(drawer);

      head.addEventListener('click', () => {
        if (state.mode !== 'pro') return;
        if (!['conflict', 'resolving', 'ready'].includes(state.phase)) return;
        toggleRowDrawer(row.id);
      });
    }

    clip.appendChild(rowEl);
    wrap.appendChild(clip);
    rowsHost.appendChild(wrap);

    rowRefs.set(row.id, {
      row,
      wrap,
      rowEl,
      gutter,
      node,
      nodeGlyph,
      rowTitle,
      branchPill,
      badge,
      badgeNum,
      expandHint,
      metaCol,
      hashEl,
      metaTextEl,
      drawer,
    });
  }

  // CI Checks / Verification Pills Drawer
  const checksDrawer = el('div', 'checks-drawer');
  const checksInner = el('div', 'checks-inner');
  const checksRow = el('div', 'checks-row');
  const checkRefs = [];

  for (const ck of config.checks) {
    const pWrap = el('div', 'check-pill-wrap');
    const pill = el('button', 'check-pill', '');
    pill.type = 'button';
    const iconSlot = el('span', 'cp-icon');
    iconSlot.appendChild(createCheckCircleSvg());
    const nameEl = el('strong', '', ck.name);
    const valEl = el('span', 'blur-swap', ck.value);
    pill.append(iconSlot, nameEl, valEl);

    const tip = el('div', 'check-tooltip');
    const tipText = el('span', '', ck.detail);
    const tipTime = el('span', 'tt-time tabular', ck.time);
    tip.append(tipText, tipTime);

    pWrap.append(pill, tip);
    checksRow.appendChild(pWrap);
    checkRefs.push({ ck, pWrap, pill, iconSlot, valEl, tipText, tipTime });
  }
  checksInner.appendChild(checksRow);
  checksDrawer.appendChild(checksInner);
  card.appendChild(checksDrawer);

  // Footer
  const footer = el('div', 'gc-footer');
  const footerLeft = el('div', 'gc-footer-left');
  const footerIcon = el('span', 'footer-icon');
  const footerText = el('span', 'footer-text blur-swap', '');
  footerLeft.append(footerIcon, footerText);

  const actionBtn = el('button', 'gc-action-btn tone-blue', '');
  actionBtn.type = 'button';
  const actionIconSlot = el('span', 'action-btn-icon');
  const actionLabel = el('span', '', '');
  actionBtn.append(actionIconSlot, actionLabel);

  actionBtn.addEventListener('click', () => {
    callbacks.onAction?.(state.phase, state.mode);
  });

  footer.append(footerLeft, actionBtn);
  card.appendChild(footer);

  container.appendChild(card);

  // ==================== Helpers ====================
  function allHunks() {
    const list = [];
    for (const ref of hunkRefs.values()) list.push(ref);
    return list;
  }

  function unresolvedCount() {
    return allHunks().filter((h) => state.picks[h.hunk.id] === undefined).length;
  }

  function warningCount() {
    return allHunks().filter((h) => {
      const idx = state.picks[h.hunk.id];
      return idx !== undefined && h.hunk.options[idx].tone === 'warn';
    }).length;
  }

  function setFooterIcon(kind) {
    footerIcon.className = 'footer-icon';
    while (footerIcon.firstChild) footerIcon.removeChild(footerIcon.firstChild);
    if (kind === 'spinner') {
      footerIcon.classList.add('spinner');
    } else if (kind === 'amber') {
      footerIcon.classList.add('tone-amber');
      footerIcon.appendChild(createAlertSvg());
    } else if (kind === 'green') {
      footerIcon.classList.add('tone-green');
      footerIcon.appendChild(createCheckCircleSvg());
    } else if (kind === 'purple') {
      footerIcon.classList.add('tone-purple');
      footerIcon.appendChild(createMergeIconSvg());
    }
  }

  function setActionButton(visible, label, tone, iconKind) {
    actionBtn.className = `gc-action-btn ${tone || 'tone-blue'}${visible ? '' : ' hidden'}`;
    while (actionIconSlot.firstChild) actionIconSlot.removeChild(actionIconSlot.firstChild);
    if (iconKind === 'spinner') {
      actionIconSlot.appendChild(el('span', 'btn-spinner'));
    } else if (iconKind === 'merge') {
      actionIconSlot.appendChild(createMergeIconSvg());
    } else if (iconKind === 'github') {
      actionIconSlot.appendChild(createRepoIconSvg());
    } else if (iconKind === 'doc') {
      actionIconSlot.appendChild(createDocIconSvg());
    }
    actionIconSlot.style.display = iconKind ? 'inline-flex' : 'none';
    actionLabel.textContent = label || '';
  }

  function renderHunks() {
    for (const ref of hunkRefs.values()) {
      const pickedIdx = state.picks[ref.hunk.id];
      const hasPick = pickedIdx !== undefined;
      ref.card.classList.remove('tone-safe', 'tone-warn', 'tone-neutral');
      ref.impactPill.classList.remove('tone-safe', 'tone-neutral');

      if (!hasPick) {
        ref.thumb.classList.remove('visible');
        ref.pickButtons.forEach((b) => b.classList.remove('active'));
        ref.undoBtn.classList.remove('visible');
        blurSwapText(ref.impactPill, config.labels.needsPick || 'Conflict');
        blurSwapText(ref.codeEl, ref.hunk.conflictSnippet);
        blurSwapText(ref.noteEl, ref.hunk.conflictNote);
      } else {
        const opt = ref.hunk.options[pickedIdx];
        ref.card.classList.add(`tone-${opt.tone}`);
        if (opt.tone === 'safe') ref.impactPill.classList.add('tone-safe');
        else if (opt.tone === 'neutral') ref.impactPill.classList.add('tone-neutral');

        ref.thumb.classList.add('visible');
        ref.thumb.style.transform = `translateX(calc(${pickedIdx} * (100% + 2px)))`;
        ref.pickButtons.forEach((b, i) => b.classList.toggle('active', i === pickedIdx));
        ref.undoBtn.classList.add('visible');

        blurSwapText(ref.impactPill, opt.badge);
        blurSwapText(ref.codeEl, opt.result);
        blurSwapText(ref.noteEl, opt.impact);
      }
    }

    // Update row badges & dots
    for (const ref of rowRefs.values()) {
      if (!ref.row.hunks || ref.row.hunks.length === 0) continue;
      const showConflictMeta = ['conflict', 'resolving', 'ready'].includes(state.phase);
      const isMerged = state.phase === 'merged';
      const remaining = state.mode === 'original'
        ? Math.max(0, ref.row.hunks.length - Math.max(0, state.originalResolvedCount - (ref.row.resolveOffset || 0)))
        : ref.row.hunks.filter((h) => state.picks[h.id] === undefined).length;

      if (!showConflictMeta || isMerged) {
        ref.badge.classList.add('is-hidden');
        ref.node.classList.remove('node-amber');
        ref.rowTitle.classList.remove('amber-text');
        ref.rowTitle.classList.toggle('muted', ref.row.muted);
        ref.rowEl.classList.remove('has-resolved');
        if (ref.expandHint) ref.expandHint.style.display = 'none';
      } else {
        ref.badge.classList.remove('is-hidden');
        if (remaining === 0) {
          ref.badge.classList.add('is-resolved');
          ref.node.classList.remove('node-amber');
          ref.rowTitle.classList.remove('amber-text');
          ref.rowTitle.classList.add('muted');
          ref.rowEl.classList.add('has-resolved');
          if (ref.expandHint) {
            ref.expandHint.style.display = state.mode === 'pro' ? 'inline-flex' : 'none';
            ref.expandHint.textContent = state.expandedRows.has(ref.row.id) ? 'Hide' : 'Edit / Undo';
          }
        } else {
          ref.badge.classList.remove('is-resolved');
          ref.badgeNum.textContent = String(remaining);
          ref.node.classList.add('node-amber');
          ref.rowTitle.classList.add('amber-text');
          ref.rowEl.classList.remove('has-resolved');
          if (ref.expandHint) {
            ref.expandHint.style.display = state.mode === 'pro' ? 'inline-flex' : 'none';
            ref.expandHint.textContent = state.expandedRows.has(ref.row.id) ? 'Hide' : 'Inspect';
          }
        }
      }

      if (ref.drawer) {
        const shouldOpen = state.mode === 'pro' && state.expandedRows.has(ref.row.id) && showConflictMeta && !isMerged;
        ref.drawer.classList.toggle('open', shouldOpen);
        ref.rowEl.classList.toggle('is-expanded', shouldOpen);
      }
    }

    // Update live Check Pills based on warnings
    const warns = warningCount();
    const firstCheck = checkRefs[0];
    if (firstCheck) {
      if (warns > 0 && state.mode === 'pro') {
        firstCheck.pill.classList.add('tone-warn');
        blurSwapText(firstCheck.valEl, `${warns} risk${warns > 1 ? 's' : ''}`);
        firstCheck.tipText.textContent = firstCheck.ck.warnDetail || `${warns} semantic risk flagged`;
        firstCheck.tipTime.textContent = 'review';
      } else {
        firstCheck.pill.classList.remove('tone-warn');
        blurSwapText(firstCheck.valEl, firstCheck.ck.value);
        firstCheck.tipText.textContent = firstCheck.ck.detail;
        firstCheck.tipTime.textContent = firstCheck.ck.time;
      }
    }
  }

  function renderPhase(prevPhase) {
    card.classList.remove(
      'state-committing',
      'state-pushing',
      'state-checking',
      'state-conflict',
      'state-resolving',
      'state-ready',
      'state-merged'
    );
    card.classList.add(`state-${state.phase}`);

    const topRef = rowRefs.get(config.topRowId);
    const mergeBranchRef = config.mergeBranchRowId ? rowRefs.get(config.mergeBranchRowId) : null;
    const featHeadRef = config.featHeadRowId ? rowRefs.get(config.featHeadRowId) : null;
    const mainRows = (config.mainArrivalRowIds || []).map((id) => rowRefs.get(id)).filter(Boolean);
    const totalHunks = allHunks().length;
    const remaining = state.mode === 'original'
      ? Math.max(0, totalHunks - state.originalResolvedCount)
      : unresolvedCount();
    const warns = warningCount();

    const prOpened = ['checking', 'conflict', 'resolving', 'ready', 'merged'].includes(state.phase);
    refEl.classList.toggle('hidden', !prOpened);
    statusWrap.classList.toggle('hidden', !prOpened);
    statusWrap.classList.toggle('tone-merged', state.phase === 'merged');
    statusWrap.classList.toggle('tone-amber', false);

    // Main branch arrival rows reveal when checking+
    mainRows.forEach((r) => r.wrap.classList.toggle('collapsed', !prOpened));

    // Merge-into-feature commit appears during resolving/ready/merged
    if (mergeBranchRef) {
      const showMergeCommit = ['resolving', 'ready', 'merged'].includes(state.phase);
      mergeBranchRef.wrap.classList.toggle('collapsed', !showMergeCommit);
      if (featHeadRef?.branchPill) {
        featHeadRef.branchPill.classList.toggle('hidden', showMergeCommit);
      }
      if (showMergeCommit) {
        if (state.phase === 'resolving' && remaining > 0) {
          mergeBranchRef.metaTextEl.textContent = `${totalHunks - remaining}/${totalHunks}`;
          if (mergeBranchRef.hashEl) mergeBranchRef.hashEl.style.display = 'none';
        } else {
          mergeBranchRef.metaTextEl.textContent = mergeBranchRef.row.meta;
          if (mergeBranchRef.hashEl) mergeBranchRef.hashEl.style.display = 'inline';
        }
      }
    }

    // Header status & top row styling
    if (state.phase === 'committing') {
      blurSwapText(topRef.rowTitle, config.labels.committingRow || 'Uncommitted changes');
      topRef.metaTextEl.textContent = config.labels.committingMeta || '4 files';
      if (topRef.branchPill) topRef.branchPill.classList.add('hidden');
      topRef.metaCol.className = 'row-meta tabular';
      setFooterIcon('spinner');
      footerText.className = 'footer-text';
      footerText.textContent = config.labels.committingFooter || 'Committing the last changes';
      setActionButton(false);
      checksDrawer.classList.remove('open');
    } else if (state.phase === 'pushing') {
      blurSwapText(topRef.rowTitle, config.labels.topTitleDefault || 'Merge into main');
      topRef.metaTextEl.textContent = '';
      if (topRef.branchPill) topRef.branchPill.classList.add('hidden');
      topRef.metaCol.className = 'row-meta tabular';
      setFooterIcon('spinner');
      footerText.className = 'footer-text';
      footerText.textContent = config.labels.pushingFooter || 'Pushing 3 commits to origin';
      setActionButton(false);
      checksDrawer.classList.remove('open');
    } else if (state.phase === 'checking') {
      blurSwapText(statusLabel, config.labels.open || 'Open');
      blurSwapText(topRef.rowTitle, config.labels.topTitleDefault || 'Merge into main');
      topRef.metaTextEl.textContent = config.labels.checkingMeta || 'checking';
      if (topRef.branchPill) topRef.branchPill.classList.add('hidden');
      topRef.metaCol.className = 'row-meta tabular';
      setFooterIcon('spinner');
      footerText.className = 'footer-text';
      footerText.textContent = config.labels.checkingFooter || 'Checking it merges cleanly';
      setActionButton(false);
      checksDrawer.classList.remove('open');
    } else if (state.phase === 'conflict') {
      blurSwapText(statusLabel, config.labels.open || 'Open');
      topRef.nodeGlyph.textContent = '!';
      blurSwapText(topRef.rowTitle, config.labels.topTitleDefault || 'Merge into main');
      topRef.metaTextEl.textContent = `${remaining} ${remaining === 1 ? (config.labels.unitSingular || 'conflict') : (config.labels.unitPlural || 'conflicts')}`;
      topRef.metaCol.className = 'row-meta tabular tone-amber';
      if (topRef.branchPill) topRef.branchPill.classList.add('hidden');

      setFooterIcon('amber');
      footerText.className = 'footer-text';
      while (footerText.firstChild) footerText.removeChild(footerText.firstChild);
      const countStrong = el('strong', 'tabular', `${remaining} ${remaining === 1 ? (config.labels.unitSingular || 'conflict') : (config.labels.unitPlural || 'conflicts')}`);
      footerText.append(countStrong, document.createTextNode(` ${config.labels.withTarget || 'with main'}`));

      setActionButton(
        true,
        state.mode === 'pro' && state.expandedRows.size > 0
          ? (config.labels.autoPick || 'Auto-pick best')
          : (config.labels.resolveBtn || 'Resolve conflicts'),
        'tone-blue',
        null
      );
      checksDrawer.classList.remove('open');
    } else if (state.phase === 'resolving') {
      blurSwapText(statusLabel, config.labels.open || 'Open');
      topRef.nodeGlyph.textContent = '!';
      topRef.metaTextEl.textContent = remaining > 0
        ? `${remaining} ${remaining === 1 ? (config.labels.unitSingular || 'conflict') : (config.labels.unitPlural || 'conflicts')}`
        : 'resolved';
      topRef.metaCol.className = 'row-meta tabular tone-amber';
      if (topRef.branchPill) topRef.branchPill.classList.add('hidden');
      setFooterIcon('spinner');
      footerText.className = 'footer-text';
      footerText.textContent = remaining > 0
        ? `Resolving ${config.labels.unitSingular || 'conflict'} ${Math.min(totalHunks, totalHunks - remaining + 1)} of ${totalHunks}`
        : (config.labels.pushingMerge || 'Pushing the merge');
      setActionButton(true, config.labels.resolvingBtn || 'Resolving', 'tone-muted', 'spinner');
      checksDrawer.classList.remove('open');
    } else if (state.phase === 'ready') {
      blurSwapText(statusLabel, config.labels.open || 'Open');
      topRef.nodeGlyph.textContent = '✓';
      blurSwapText(topRef.rowTitle, config.labels.topTitleDefault || 'Merge into main');
      topRef.metaTextEl.textContent = config.labels.readyMeta || 'ready';
      topRef.metaCol.className = 'row-meta tabular tone-green';
      if (topRef.branchPill) topRef.branchPill.classList.add('hidden');

      setFooterIcon(warns > 0 && state.mode === 'pro' ? 'amber' : 'green');
      footerText.className = 'footer-text tone-ready';
      footerText.textContent = warns > 0 && state.mode === 'pro'
        ? `${config.labels.readyWarn || 'Ready with'} ${warns} ${warns > 1 ? 'warnings' : 'warning'}`
        : (config.labels.readyFooter || 'Ready to merge');

      setActionButton(
        true,
        config.labels.mergeBtn || 'Merge',
        warns > 0 && state.mode === 'pro' ? 'tone-warn' : 'tone-blue',
        'merge'
      );
      checksDrawer.classList.add('open');
    } else if (state.phase === 'merged') {
      blurSwapText(statusLabel, config.labels.mergedStatus || 'Merged');
      topRef.nodeGlyph.textContent = '';
      topRef.metaTextEl.textContent = config.labels.mergedMeta || 'merged';
      topRef.metaCol.className = 'row-meta tabular tone-purple';
      if (topRef.branchPill) topRef.branchPill.classList.remove('hidden');

      if (prevPhase !== 'merged') {
        scrambleTo(topRef.rowTitle, config.labels.mergedTitle || 'Merged into main', 520);
        topRef.node.classList.remove('burst');
        void topRef.node.offsetWidth;
        topRef.node.classList.add('burst');
        card.classList.remove('sheen-fire');
        void card.offsetWidth;
        card.classList.add('sheen-fire');
      } else {
        topRef.rowTitle.textContent = config.labels.mergedTitle || 'Merged into main';
      }

      setFooterIcon('purple');
      footerText.className = 'footer-text tone-merged';
      footerText.textContent = config.labels.mergedFooter || 'Merged into main';
      setActionButton(
        true,
        config.labels.finalBtn || 'GitHub',
        'tone-dark',
        config.finalBtnIcon === 'doc' ? 'doc' : 'github'
      );
      checksDrawer.classList.remove('open');
    }

    renderHunks();
    callbacks.onStateChange?.({ phase: state.phase, mode: state.mode, remaining, warns, totalHunks });
  }

  function setPhase(nextPhase) {
    const prev = state.phase;
    state.phase = nextPhase;
    renderPhase(prev);
  }

  function setMode(nextMode) {
    state.mode = nextMode;
    if (nextMode === 'original') {
      state.expandedRows.clear();
    }
    renderPhase(state.phase);
  }

  function toggleRowDrawer(rowId) {
    if (state.expandedRows.has(rowId)) state.expandedRows.delete(rowId);
    else state.expandedRows.add(rowId);
    renderPhase(state.phase);
  }

  function openFirstUnresolvedRow() {
    for (const ref of rowRefs.values()) {
      if (ref.row.hunks && ref.row.hunks.some((h) => state.picks[h.id] === undefined)) {
        state.expandedRows.add(ref.row.id);
        renderPhase(state.phase);
        return ref.row.id;
      }
    }
    return null;
  }

  function selectHunkOption(hunkId, optionIndex) {
    state.picks[hunkId] = optionIndex;
    const rem = unresolvedCount();
    if (rem === 0 && (state.phase === 'conflict' || state.phase === 'resolving')) {
      setPhase('ready');
    } else {
      renderPhase(state.phase);
    }
  }

  function undoHunk(hunkId) {
    delete state.picks[hunkId];
    const hRef = hunkRefs.get(hunkId);
    if (hRef) state.expandedRows.add(hRef.rowId);
    if (state.phase === 'ready' || state.phase === 'merged') {
      setPhase('conflict');
    } else {
      renderPhase(state.phase);
    }
  }

  function setOriginalResolved(count) {
    state.originalResolvedCount = count;
    renderPhase(state.phase);
  }

  function forceTooltip(checkIndex) {
    checkRefs.forEach((c, i) => {
      c.pWrap.classList.toggle('force-tip', i === checkIndex);
      c.pill.classList.toggle('hovered', i === checkIndex);
    });
  }

  function reset(targetPhase = 'conflict') {
    state.picks = {};
    state.originalResolvedCount = 0;
    state.expandedRows.clear();
    forceTooltip(null);
    setPhase(targetPhase);
  }

  function expandRow(rowId, open = true) {
    if (open) state.expandedRows.add(rowId);
    else state.expandedRows.delete(rowId);
    renderPhase(state.phase);
  }

  function autoPickAllBest() {
    for (const ref of hunkRefs.values()) {
      const best = ref.hunk.recommendedIndex ?? 2;
      state.picks[ref.hunk.id] = best;
    }
    setPhase('ready');
  }

  // Initial paint
  renderPhase(state.phase);

  return {
    el: card,
    getState: () => ({ ...state, remaining: unresolvedCount(), warns: warningCount() }),
    setPhase,
    setMode,
    setOriginalResolved,
    toggleRowDrawer,
    expandRow,
    openFirstUnresolvedRow,
    selectHunkOption,
    undoHunk,
    autoPickAllBest,
    forceTooltip,
    reset,
  };
}
