import { createGraphCard } from './graph-engine.js';

// ==================== Reusable Curve Paths (54x27 gutter, l0=11, l1=24, l2=37) ====================
const CURVE_TOP_MERGE = { d: 'M11 13.5 C16 13.5, 24 18, 24 27', cls: 'curve-top-link curve-dashed' };
const CURVE_BRANCH_FROM_MAIN = { d: 'M24 13.5 C18 13.5, 11 18, 11 27', cls: 'curve-main' };
const CURVE_BASE_FORK_FEAT = { d: 'M11 13.5 C11 7, 24 8, 24 0', cls: 'curve-feat' };
const CURVE_BASE_FORK_SIDE = { d: 'M11 13.5 C11 5.5, 37 8.5, 37 0', cls: 'curve-side' };

// ==================== Case 004 Data: Reproduction (1:1 @pitus_ PR #128) ====================
const REPRO_CONFIG = {
  title: 'Refresh sessions in the auth middleware',
  ref: '#128',
  topRowId: 'merge-main',
  mergeBranchRowId: 'merge-branch',
  featHeadRowId: 'feat-tests',
  mainArrivalRowIds: ['main-read', 'main-rotate'],
  initialPhase: 'conflict',
  initialMode: 'pro',
  labels: {
    open: 'Open',
    mergedStatus: 'Merged',
    topTitleDefault: 'Merge into main',
    mergedTitle: 'Merged into main',
    committingRow: 'Uncommitted changes',
    committingMeta: '4 files',
    committingFooter: 'Committing the last changes',
    pushingFooter: 'Pushing 3 commits to origin',
    checkingMeta: 'checking',
    checkingFooter: 'Checking it merges cleanly',
    unitSingular: 'conflict',
    unitPlural: 'conflicts',
    withTarget: 'with main',
    resolveBtn: 'Resolve conflicts',
    autoPick: 'Apply best',
    resolvingBtn: 'Resolving',
    pushingMerge: 'Pushing the merge',
    readyMeta: 'ready',
    readyFooter: 'Ready to merge',
    readyWarn: 'Ready with',
    mergeBtn: 'Merge',
    mergedMeta: 'merged',
    mergedFooter: 'Merged into main',
    finalBtn: 'GitHub',
    needsPick: 'Conflict',
    undo: 'Undo',
    inspectHint: 'Inspect',
  },
  rows: [
    {
      id: 'merge-main',
      lane: 0,
      isTop: true,
      title: 'Merge into main',
      muted: true,
      branch: 'main',
      branchTone: 'main',
      branchHiddenInitially: true,
      rails: [{ lane: 0, seg: 'bottom' }],
      curves: [CURVE_TOP_MERGE],
    },
    {
      id: 'merge-branch',
      lane: 1,
      hollow: true,
      collapsedByDefault: true,
      title: 'Merge main into feat/session-refresh',
      branch: 'feat/session-refresh',
      branchTone: 'feat',
      hash: '7e0c3b',
      meta: 'You · now',
      rails: [
        { lane: 0, seg: 'full' },
        { lane: 1, seg: 'full' },
      ],
      curves: [CURVE_BRANCH_FROM_MAIN],
    },
    {
      id: 'feat-tests',
      lane: 1,
      title: 'Add session refresh tests',
      branch: 'feat/session-refresh',
      branchTone: 'feat',
      hash: 'd29f50',
      meta: 'You · now',
      rails: [
        { lane: 0, seg: 'full' },
        { lane: 1, seg: 'full' },
      ],
    },
    {
      id: 'main-read',
      lane: 0,
      muted: true,
      title: 'Read sessions with the current key',
      branch: 'main',
      branchTone: 'main',
      hash: '5be27d',
      meta: 'Lena · 6m',
      resolveOffset: 0,
      rails: [
        { lane: 0, seg: 'full' },
        { lane: 1, seg: 'full' },
      ],
      hunks: [
        {
          id: 'h1',
          file: 'src/auth.ts',
          lines: 'L42–49',
          recommendedIndex: 2,
          conflictSnippet: '<<<<<<< HEAD vs main (key rotation)',
          conflictNote: 'Semantic overlap: session signing secret lookup',
          options: [
            {
              label: 'Keep Yours',
              tone: 'warn',
              badge: '2 tests fail',
              result: 'const key = env.SESSION_SECRET;',
              impact: 'Drops Lena\'s active key rotation check',
            },
            {
              label: 'Take Main',
              tone: 'neutral',
              badge: 'Safe · partial',
              result: 'const key = getActiveKey();',
              impact: 'Preserves rotation, drops refresh grace window',
            },
            {
              label: 'Combine Both',
              tone: 'safe',
              badge: 'Impact safe',
              result: 'const key = getActiveKey({ allowRefresh: true });',
              impact: 'Rotation intact · 42/42 auth specs pass',
            },
          ],
        },
      ],
    },
    {
      id: 'main-rotate',
      lane: 0,
      muted: true,
      title: 'Rotate session keys',
      hash: 'a3f9c1',
      meta: 'Lena · 18m',
      resolveOffset: 1,
      rails: [
        { lane: 0, seg: 'full' },
        { lane: 1, seg: 'full' },
      ],
      hunks: [
        {
          id: 'h2',
          file: 'src/auth.ts',
          lines: 'L88–95',
          recommendedIndex: 2,
          conflictSnippet: '<<<<<<< HEAD vs main (ttl expiry)',
          conflictNote: 'Semantic overlap: rotated token TTL ceiling',
          options: [
            {
              label: 'Keep Yours',
              tone: 'warn',
              badge: 'Stale TTL',
              result: 'ttl = 1800; // fixed 30m window',
              impact: 'Old keys stay valid up to 30m past rotation',
            },
            {
              label: 'Take Main',
              tone: 'neutral',
              badge: 'Strict logout',
              result: 'ttl = nextRotationMs();',
              impact: 'Drops silent refresh for idle tabs',
            },
            {
              label: 'Combine Both',
              tone: 'safe',
              badge: 'Impact safe',
              result: 'ttl = Math.min(refreshCap, nextRotationMs());',
              impact: 'Zero idle drops · rotation SLA compliant',
            },
          ],
        },
        {
          id: 'h3',
          file: 'src/middleware.ts',
          lines: 'L19–27',
          recommendedIndex: 2,
          conflictSnippet: '<<<<<<< HEAD vs main (kid verify)',
          conflictNote: 'Semantic overlap: expired token guard order',
          options: [
            {
              label: 'Keep Yours',
              tone: 'warn',
              badge: 'Skips kid',
              result: 'if (isExpired(tok)) return refresh(tok);',
              impact: 'Bypasses kid header check on edge requests',
            },
            {
              label: 'Take Main',
              tone: 'neutral',
              badge: 'Safe · strict',
              result: 'if (!verifyKid(tok)) return deny(401);',
              impact: 'Secure check, triggers visible sign-in prompt',
            },
            {
              label: 'Combine Both',
              tone: 'safe',
              badge: 'Impact safe',
              result: 'if (!verifyKid(tok)) return tryRotateRefresh(tok);',
              impact: 'Key-checked edge guard · silent refresh kept',
            },
          ],
        },
      ],
    },
    {
      id: 'feat-refresh',
      lane: 1,
      title: 'Refresh sessions near expiry',
      hash: 'c70a92',
      meta: 'You · 25m',
      rails: [
        { lane: 0, seg: 'full' },
        { lane: 1, seg: 'full' },
      ],
    },
    {
      id: 'side-banner',
      lane: 2,
      muted: true,
      title: 'Add analytics consent banner',
      branch: 'feat/checkout-analytics',
      branchTone: 'side',
      hash: 'e83c51',
      meta: 'Sam · 32m',
      rails: [
        { lane: 0, seg: 'full' },
        { lane: 1, seg: 'full' },
        { lane: 2, seg: 'bottom' },
      ],
    },
    {
      id: 'feat-read',
      lane: 1,
      title: 'Read session expiry from the token',
      hash: '1f8e3b',
      meta: 'You · 40m',
      rails: [
        { lane: 0, seg: 'full' },
        { lane: 1, seg: 'full' },
        { lane: 2, seg: 'full' },
      ],
    },
    {
      id: 'side-track',
      lane: 2,
      muted: true,
      title: 'Track checkout funnel events',
      hash: '62b0e4',
      meta: 'Sam · 2h',
      rails: [
        { lane: 0, seg: 'full' },
        { lane: 1, seg: 'full' },
        { lane: 2, seg: 'full' },
      ],
    },
    {
      id: 'base',
      lane: 0,
      muted: true,
      title: 'Bump next to 16.3',
      hash: '9c2d4a',
      meta: 'Sam · 3h',
      rails: [{ lane: 0, seg: 'top' }, { lane: 0, seg: 'stub' }],
      curves: [CURVE_BASE_FORK_FEAT, CURVE_BASE_FORK_SIDE],
    },
  ],
  checks: [
    { name: 'Tests', value: '42 passed', detail: 'vitest · 42 passed, 0 failed', warnDetail: 'vitest · auth specs flagged risk', time: '38s' },
    { name: 'Lint', value: 'passed', detail: 'eslint · no problems', time: '9s' },
    { name: 'Types', value: 'passed', detail: 'tsc --noEmit · 0 errors', time: '6s' },
    { name: 'Preview', value: 'ready', detail: 'session-refresh.preview.acme.dev', time: '1m 4s' },
  ],
};

// ==================== Variation 1: Config Center Diff Approval ====================
const CONFIG_VAR = {
  title: 'auth-gateway.json rollout',
  ref: 'v48',
  topRowId: 'c-top',
  mergeBranchRowId: null,
  featHeadRowId: 'c-feat',
  mainArrivalRowIds: [],
  initialPhase: 'conflict',
  initialMode: 'pro',
  finalBtnIcon: 'doc',
  summary: 'Production config drifted while canary-eu tuned burst limits. Pick per-key values with live traffic blast-radius checks before publishing v48.',
  chipDefault: 'v48 · 3 key conflicts',
  metaChip: { a: '14 nodes', b: '240k req/s', blocks: ['blk-g', 'blk-g', 'blk-a', 'blk-g'] },
  labels: {
    open: 'Pending',
    mergedStatus: 'Live',
    topTitleDefault: 'Publish to prod',
    mergedTitle: 'Published to prod',
    unitSingular: 'drift',
    unitPlural: 'drifts',
    withTarget: 'with prod',
    resolveBtn: 'Review drifts',
    autoPick: 'Apply safe',
    readyMeta: 'verified',
    readyFooter: 'Safe to publish',
    readyWarn: 'Publish with',
    mergeBtn: 'Publish',
    mergedMeta: 'live',
    mergedFooter: 'Published to prod',
    finalBtn: 'Snapshot',
    needsPick: 'Drift',
    undo: 'Undo',
    inspectHint: 'Review',
  },
  rows: [
    {
      id: 'c-top',
      lane: 0,
      isTop: true,
      title: 'Publish to prod',
      muted: true,
      branch: 'prod',
      branchTone: 'main',
      branchHiddenInitially: true,
      rails: [{ lane: 0, seg: 'bottom' }],
      curves: [CURVE_TOP_MERGE],
    },
    {
      id: 'c-feat',
      lane: 1,
      title: 'Raise EU token cache TTL',
      branch: 'canary-eu',
      branchTone: 'feat',
      hash: 'rev48c',
      meta: 'Maya · 4m',
      rails: [{ lane: 0, seg: 'full' }, { lane: 1, seg: 'full' }],
    },
    {
      id: 'c-ttl',
      lane: 0,
      muted: true,
      title: 'session.ttl_sec changed',
      branch: 'prod',
      branchTone: 'main',
      hash: 'rev47b',
      meta: 'SRE · 11m',
      rails: [{ lane: 0, seg: 'full' }, { lane: 1, seg: 'full' }],
      hunks: [
        {
          id: 'cfg1',
          file: 'auth-gateway.json',
          lines: 'session.ttl_sec',
          recommendedIndex: 2,
          conflictSnippet: 'prod: 900  vs  canary-eu: 2400',
          conflictNote: 'Blast radius: 240k active EU sessions',
          options: [
            { label: 'Keep Prod', tone: 'neutral', badge: 'Conservative', result: '"ttl_sec": 900', impact: 'No drift · +12% token refresh traffic' },
            { label: 'Take Canary', tone: 'warn', badge: 'High blast', result: '"ttl_sec": 2400', impact: 'Extends revoked window by +25m' },
            { label: 'Merge Safe', tone: 'safe', badge: '0 drops', result: '"ttl_sec": 1200, "grace_sec": 180', impact: 'Cuts refresh QPS 18% · revocation SLA safe' },
          ],
        },
      ],
    },
    {
      id: 'c-rate',
      lane: 0,
      muted: true,
      title: 'rate_limit & cors updated',
      hash: 'rev47a',
      meta: 'Ops · 26m',
      rails: [{ lane: 0, seg: 'full' }, { lane: 1, seg: 'full' }],
      hunks: [
        {
          id: 'cfg2',
          file: 'auth-gateway.json',
          lines: 'rate_limit.burst',
          recommendedIndex: 2,
          conflictSnippet: 'prod: 1200  vs  canary-eu: 3200',
          conflictNote: 'Peak surge tolerance per edge POP',
          options: [
            { label: 'Keep Prod', tone: 'warn', badge: 'Throttles EU', result: '"burst": 1200', impact: 'Flags 4.2% 429 spikes during checkout peaks' },
            { label: 'Take Canary', tone: 'neutral', badge: 'Watch CPU', result: '"burst": 3200', impact: 'Clears 429s · +14% peak CPU headroom' },
            { label: 'Merge Safe', tone: 'safe', badge: 'Balanced', result: '"burst": 2200, "adaptive": true', impact: '0 throttles · CPU stays below 68%' },
          ],
        },
        {
          id: 'cfg3',
          file: 'auth-gateway.json',
          lines: 'cors.allowed_origins',
          recommendedIndex: 2,
          conflictSnippet: 'prod: 2 origins  vs  canary-eu: 3 origins',
          conflictNote: 'Cross-origin allowlist verification',
          options: [
            { label: 'Keep Prod', tone: 'warn', badge: 'Blocks EU', result: '["app.acme.dev", "admin.acme.dev"]', impact: 'Blocks eu-preview.acme.dev sign-in calls' },
            { label: 'Take Canary', tone: 'safe', badge: 'Allowlisted', result: '[...prod, "eu.acme.dev"]', impact: 'All 3 verified TLS origins active' },
            { label: 'Merge Safe', tone: 'safe', badge: 'Scoped EU', result: '[...prod, "eu.acme.dev:region=eu"]', impact: 'Zero global exposure · EU flows green' },
          ],
        },
      ],
    },
    {
      id: 'c-side',
      lane: 2,
      muted: true,
      title: 'Enable OTLP trace sampling',
      branch: 'hotfix-obs',
      branchTone: 'side',
      hash: 'rev46f',
      meta: 'Sam · 1h',
      rails: [{ lane: 0, seg: 'full' }, { lane: 1, seg: 'full' }, { lane: 2, seg: 'bottom' }],
    },
    {
      id: 'c-base',
      lane: 0,
      muted: true,
      title: 'Baseline schema v4',
      hash: 'rev460',
      meta: 'SRE · 3h',
      rails: [{ lane: 0, seg: 'top' }, { lane: 0, seg: 'stub' }],
      curves: [CURVE_BASE_FORK_FEAT, CURVE_BASE_FORK_SIDE],
    },
  ],
  checks: [
    { name: 'Schema', value: 'valid', detail: 'jsonschema · 0 violations', warnDetail: 'blast-radius warning flagged', time: '0.4s' },
    { name: 'Canary', value: '99.98%', detail: 'eu-west · 14m soak passed', time: '14m' },
    { name: 'Policy', value: 'passed', detail: 'OPA · secret rotation ok', time: '1.1s' },
    { name: 'Rollback', value: 'ready', detail: 'snapshot rev47b pinned', time: 'instant' },
  ],
};

// ==================== Variation 2: Multi-Agent Viewpoint Conflict Arbitration ====================
const AGENT_VAR = {
  title: 'Q4 pricing synthesis',
  ref: '#42',
  topRowId: 'a-top',
  mergeBranchRowId: null,
  featHeadRowId: 'a-feat',
  mainArrivalRowIds: [],
  initialPhase: 'conflict',
  initialMode: 'pro',
  finalBtnIcon: 'doc',
  summary: 'Three parallel agents disagree on quota, SLA, and launch date. Arbitrate each claim inline with live consensus & margin readouts.',
  chipDefault: '#42 · 3 disputed claims',
  metaChip: { a: '67% sync', b: '3 agents', blocks: ['blk-g', 'blk-a', 'blk-a', 'blk-g'] },
  labels: {
    open: 'Debating',
    mergedStatus: 'Converged',
    topTitleDefault: 'Synthesize brief',
    mergedTitle: 'Consensus ratified',
    unitSingular: 'dispute',
    unitPlural: 'disputes',
    withTarget: 'across agents',
    resolveBtn: 'Arbitrate claims',
    autoPick: 'Synthesize all',
    readyMeta: '100% sync',
    readyFooter: 'Ready to ratify',
    readyWarn: 'Ratify with',
    mergeBtn: 'Ratify',
    mergedMeta: 'ratified',
    mergedFooter: 'Consensus ratified',
    finalBtn: 'Decision Log',
    needsPick: 'Disputed',
    undo: 'Undo',
    inspectHint: 'Weigh',
  },
  rows: [
    {
      id: 'a-top',
      lane: 0,
      isTop: true,
      title: 'Synthesize brief',
      muted: true,
      branch: 'consensus',
      branchTone: 'main',
      branchHiddenInitially: true,
      rails: [{ lane: 0, seg: 'bottom' }],
      curves: [CURVE_TOP_MERGE],
    },
    {
      id: 'a-feat',
      lane: 1,
      title: 'Growth benchmarks compiled',
      branch: 'researcher',
      branchTone: 'feat',
      hash: 'ag-r04',
      meta: 'Research · 2m',
      rails: [{ lane: 0, seg: 'full' }, { lane: 1, seg: 'full' }],
    },
    {
      id: 'a-quota',
      lane: 0,
      muted: true,
      title: 'Free tier quota conflict',
      branch: 'risk',
      branchTone: 'main',
      hash: 'ag-k09',
      meta: 'Risk · 5m',
      rails: [{ lane: 0, seg: 'full' }, { lane: 1, seg: 'full' }],
      hunks: [
        {
          id: 'ag1',
          file: 'claim/quota',
          lines: 'Research vs Finance',
          recommendedIndex: 2,
          conflictSnippet: 'Research: 1,000 runs/mo  vs  Finance: 200 runs/mo',
          conflictNote: 'Gross margin delta: -6.4% vs +4.2%',
          options: [
            { label: 'Accept A', tone: 'warn', badge: '-6.4% margin', result: '1,000 free runs/mo for all signups', impact: 'Faster activation, GPU cost overrun risk' },
            { label: 'Accept B', tone: 'neutral', badge: 'Low funnel', result: '200 free runs/mo hard cap', impact: 'Protects margin, cuts trial-to-paid 11%' },
            { label: 'Synthesize', tone: 'safe', badge: '+4.2% margin', result: '300 core + 700 burst via referral', impact: 'Viral loop preserved · payback in 3.1 mo' },
          ],
        },
      ],
    },
    {
      id: 'a-sla',
      lane: 0,
      muted: true,
      title: 'SLA & launch window split',
      hash: 'ag-f12',
      meta: 'Finance · 9m',
      rails: [{ lane: 0, seg: 'full' }, { lane: 1, seg: 'full' }],
      hunks: [
        {
          id: 'ag2',
          file: 'claim/sla',
          lines: 'Sales vs Risk',
          recommendedIndex: 2,
          conflictSnippet: 'Sales: 99.99% GA  vs  Risk: 99.9% beta',
          conflictNote: 'Credit liability exposure across enterprise tier',
          options: [
            { label: 'Accept A', tone: 'warn', badge: 'High liability', result: '99.99% uptime credit on day one', impact: 'Multi-region failover not soak-tested yet' },
            { label: 'Accept B', tone: 'neutral', badge: 'Delays deal', result: '99.9% best-effort SLA', impact: 'Stalls 2 Fortune 500 procurement reviews' },
            { label: 'Synthesize', tone: 'safe', badge: 'Verified path', result: '99.95% GA + 99.99% post-90d soak', impact: 'Unblocks deals with zero unhedged penalty' },
          ],
        },
        {
          id: 'ag3',
          file: 'claim/launch',
          lines: 'Research vs Risk',
          recommendedIndex: 2,
          conflictSnippet: 'Research: Ship Nov 4  vs  Risk: Hold Nov 18',
          conflictNote: 'Overlap with SOC2 pentest signoff',
          options: [
            { label: 'Accept A', tone: 'warn', badge: 'Audit gap', result: 'Public GA on Nov 4', impact: 'Ships 10 days before SOC2 report closes' },
            { label: 'Accept B', tone: 'neutral', badge: 'Safe · slow', result: 'Full hold until Nov 18', impact: 'Misses conference keynote window' },
            { label: 'Synthesize', tone: 'safe', badge: 'On schedule', result: 'Design partner Nov 4 · GA Nov 18', impact: 'Captures press moment · audit clean' },
          ],
        },
      ],
    },
    {
      id: 'a-side',
      lane: 2,
      muted: true,
      title: 'Competitor matrix verified',
      branch: 'finance',
      branchTone: 'side',
      hash: 'ag-c03',
      meta: 'Finance · 18m',
      rails: [{ lane: 0, seg: 'full' }, { lane: 1, seg: 'full' }, { lane: 2, seg: 'bottom' }],
    },
    {
      id: 'a-base',
      lane: 0,
      muted: true,
      title: 'Prompt brief seeded',
      hash: 'ag-001',
      meta: 'Lead · 25m',
      rails: [{ lane: 0, seg: 'top' }, { lane: 0, seg: 'stub' }],
      curves: [CURVE_BASE_FORK_FEAT, CURVE_BASE_FORK_SIDE],
    },
  ],
  checks: [
    { name: 'Citations', value: '18 linked', detail: 'primary sources verified', warnDetail: 'unhedged claim flagged', time: '100%' },
    { name: 'Math', value: 'checked', detail: 'gross margin model balanced', time: '0.8s' },
    { name: 'Policy', value: 'aligned', detail: 'SOC2 & billing constraints ok', time: '1.3s' },
    { name: 'Tone', value: 'neutral', detail: 'bias audit score 0.04', time: '0.6s' },
  ],
};

// ==================== Variation 3: Legal Contract Clause Revision ====================
const CONTRACT_VAR = {
  title: 'Acme Enterprise MSA',
  ref: 'v3.2',
  topRowId: 'l-top',
  mergeBranchRowId: null,
  featHeadRowId: 'l-feat',
  mainArrivalRowIds: [],
  initialPhase: 'conflict',
  initialMode: 'pro',
  finalBtnIcon: 'doc',
  summary: 'Outside counsel redlined three commercial clauses. Resolve each redline with instant legal-risk scoring and single-clause undo before signature.',
  chipDefault: 'v3.2 · 3 open redlines',
  metaChip: { a: 'Risk: Med', b: '3 clauses', blocks: ['blk-a', 'blk-a', 'blk-g', 'blk-p'] },
  labels: {
    open: 'In Review',
    mergedStatus: 'Executed',
    topTitleDefault: 'Lock execution copy',
    mergedTitle: 'Executed clean copy',
    unitSingular: 'redline',
    unitPlural: 'redlines',
    withTarget: 'from counsel',
    resolveBtn: 'Review redlines',
    autoPick: 'Use balanced',
    readyMeta: 'cleared',
    readyFooter: 'Ready to sign off',
    readyWarn: 'Sign off with',
    mergeBtn: 'Sign Off',
    mergedMeta: 'signed',
    mergedFooter: 'Executed clean copy',
    finalBtn: 'Clean PDF',
    needsPick: 'Redline',
    undo: 'Undo',
    inspectHint: 'Redline',
  },
  rows: [
    {
      id: 'l-top',
      lane: 0,
      isTop: true,
      title: 'Lock execution copy',
      muted: true,
      branch: 'final',
      branchTone: 'main',
      branchHiddenInitially: true,
      rails: [{ lane: 0, seg: 'bottom' }],
      curves: [CURVE_TOP_MERGE],
    },
    {
      id: 'l-feat',
      lane: 1,
      title: 'Updated DPA appendix',
      branch: 'legal-draft',
      branchTone: 'feat',
      hash: 'cl-14',
      meta: 'Elena · 1h',
      rails: [{ lane: 0, seg: 'full' }, { lane: 1, seg: 'full' }],
    },
    {
      id: 'l-cap',
      lane: 0,
      muted: true,
      title: '§8.2 Liability cap redlined',
      branch: 'counsel',
      branchTone: 'main',
      hash: 'cl-13',
      meta: 'Counsel · 2h',
      rails: [{ lane: 0, seg: 'full' }, { lane: 1, seg: 'full' }],
      hunks: [
        {
          id: 'leg1',
          file: 'section/8.2',
          lines: 'Liability Cap',
          recommendedIndex: 2,
          conflictSnippet: 'Draft: 12 mo fees  vs  Counsel: Uncapped',
          conflictNote: 'Board indemnity policy threshold: 24 mo max',
          options: [
            { label: 'Keep Draft', tone: 'neutral', badge: 'Stalls close', result: 'Aggregate cap: 12 months fees paid', impact: 'Policy-compliant, counsel likely bounces' },
            { label: 'Accept Redline', tone: 'warn', badge: 'Risk: High', result: 'Uncapped consequential damages', impact: 'Exceeds D&O insurance ceiling' },
            { label: 'Balanced', tone: 'safe', badge: 'Risk: Low', result: '12 mo general · 24 mo super-cap (data)', impact: 'Inside insurance policy · closes fast' },
          ],
        },
      ],
    },
    {
      id: 'l-ip',
      lane: 0,
      muted: true,
      title: '§6 & §11 IP and notice edits',
      hash: 'cl-12',
      meta: 'Counsel · 3h',
      rails: [{ lane: 0, seg: 'full' }, { lane: 1, seg: 'full' }],
      hunks: [
        {
          id: 'leg2',
          file: 'section/6.4',
          lines: 'Model Outputs & IP',
          recommendedIndex: 2,
          conflictSnippet: 'Draft: Customer owns  vs  Counsel: Shared',
          conflictNote: 'Training exclusion & foreground IP clause',
          options: [
            { label: 'Keep Draft', tone: 'safe', badge: 'Risk: Low', result: 'Customer retains 100% output ownership', impact: 'Standard SaaS terms, zero training rights' },
            { label: 'Accept Redline', tone: 'warn', badge: 'IP dispute', result: 'Joint IP across derived prompts & weights', impact: 'Blurs core platform ownership boundaries' },
            { label: 'Balanced', tone: 'safe', badge: 'Risk: Low', result: 'Customer owns outputs; vendor keeps core IP', impact: 'Zero model training · clean mutual boundary' },
          ],
        },
        {
          id: 'leg3',
          file: 'section/11.1',
          lines: 'Termination Notice',
          recommendedIndex: 2,
          conflictSnippet: 'Draft: 60 days  vs  Counsel: 15 days',
          conflictNote: 'Revenue recognition & offboarding window',
          options: [
            { label: 'Keep Draft', tone: 'neutral', badge: 'Slow ack', result: '60-day written notice prior to renewal', impact: 'Matches ARR forecast · mild pushback' },
            { label: 'Accept Redline', tone: 'warn', badge: 'Churn risk', result: '15-day convenience termination w/ refund', impact: 'Impacts quarterly ARR lock' },
            { label: 'Balanced', tone: 'safe', badge: 'Risk: Low', result: '30-day notice · cure period for breach', impact: 'Fair exit · protects recognized revenue' },
          ],
        },
      ],
    },
    {
      id: 'l-side',
      lane: 2,
      muted: true,
      title: 'Order form pricing locked',
      branch: 'sales-ops',
      branchTone: 'side',
      hash: 'cl-09',
      meta: 'Alex · 5h',
      rails: [{ lane: 0, seg: 'full' }, { lane: 1, seg: 'full' }, { lane: 2, seg: 'bottom' }],
    },
    {
      id: 'l-base',
      lane: 0,
      muted: true,
      title: 'Standard MSA template',
      hash: 'cl-01',
      meta: 'Legal · 1d',
      rails: [{ lane: 0, seg: 'top' }, { lane: 0, seg: 'stub' }],
      curves: [CURVE_BASE_FORK_FEAT, CURVE_BASE_FORK_SIDE],
    },
  ],
  checks: [
    { name: 'SOC2', value: 'passed', detail: 'Type II addendum attached', warnDetail: 'board escalation required', time: 'ok' },
    { name: 'GDPR', value: 'signed', detail: 'EU SCCs verified', time: 'ok' },
    { name: 'Cap', value: 'insured', detail: 'within $5M cyber ceiling', time: 'ok' },
    { name: 'Audit', value: 'clean', detail: 'all edits attributed', time: 'ok' },
  ],
};

// ==================== Sliding Segmented Control Helper ====================
function bindSlidingThumb(container, thumb, selector, onChange) {
  const buttons = Array.from(container.querySelectorAll(selector));
  function moveThumb(btn) {
    if (!btn || !thumb) return;
    const cRect = container.getBoundingClientRect();
    const bRect = btn.getBoundingClientRect();
    if (bRect.width === 0) return;
    thumb.style.width = `${bRect.width}px`;
    thumb.style.transform = `translateX(${bRect.left - cRect.left - 3}px)`;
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

// ==================== Boot Reproduction & Variations ====================
const reproHost = document.getElementById('repro-card-host');
const reproSummaryDrawer = document.getElementById('repro-summary-drawer');
const reproChipDot = document.getElementById('repro-chip-dot');
const reproChipText = document.getElementById('repro-chip-text');
const reasoningToggle = document.getElementById('reasoning-toggle');
const reasoningDrawer = document.getElementById('reasoning-drawer');
const reasoningLabel = document.getElementById('reasoning-label');
const reasoningTime = document.getElementById('reasoning-time');

let timers = [];
function clearTimers() {
  timers.forEach((id) => clearTimeout(id));
  timers = [];
}
function wait(ms) {
  return new Promise((resolve) => {
    const id = setTimeout(resolve, ms);
    timers.push(id);
  });
}

function updateReproChrome(snap) {
  const showSummary = ['conflict', 'resolving', 'ready', 'merged'].includes(snap.phase);
  reproSummaryDrawer.classList.toggle('open', showSummary);

  reproChipDot.className = 'chip-dot';
  reproChipText.className = 'chip-text tabular';
  if (snap.phase === 'committing' || snap.phase === 'pushing' || snap.phase === 'checking') {
    reproChipDot.classList.add('blue');
    reproChipText.textContent = snap.phase === 'checking' ? '#128 Checking' : 'Creating PR';
  } else if (snap.phase === 'conflict') {
    reproChipDot.classList.add('amber');
    reproChipText.classList.add('tone-amber');
    reproChipText.textContent = `#128 ${snap.remaining} ${snap.remaining === 1 ? 'conflict' : 'conflicts'}`;
  } else if (snap.phase === 'resolving') {
    reproChipDot.classList.add('amber');
    reproChipText.textContent = '#128 Resolving';
  } else if (snap.phase === 'ready') {
    reproChipDot.classList.add(snap.warns > 0 && snap.mode === 'pro' ? 'amber' : 'green');
    reproChipText.classList.add(snap.warns > 0 && snap.mode === 'pro' ? 'tone-amber' : 'tone-green');
    reproChipText.textContent = snap.warns > 0 && snap.mode === 'pro' ? `#128 ${snap.warns} risk` : '#128 Ready to merge';
  } else if (snap.phase === 'merged') {
    reproChipDot.classList.add('purple');
    reproChipText.classList.add('tone-purple');
    reproChipText.textContent = '#128 Merged';
  }
}

async function runOriginalResolveSequence() {
  clearTimers();
  reproCard.setPhase('resolving');
  reproCard.setOriginalResolved(0);
  await wait(700);
  reproCard.setOriginalResolved(1);
  await wait(850);
  reproCard.setOriginalResolved(2);
  await wait(850);
  reproCard.setOriginalResolved(3);
  await wait(750);
  reproCard.setPhase('ready');
}

const reproCard = createGraphCard(reproHost, REPRO_CONFIG, {
  onStateChange: updateReproChrome,
  onAction: (phase, mode) => {
    if (phase === 'conflict') {
      if (mode === 'original') {
        runOriginalResolveSequence();
      } else if (reproCard.getState().expandedRows.size === 0) {
        reproCard.openFirstUnresolvedRow();
      } else {
        reproCard.autoPickAllBest();
      }
    } else if (phase === 'ready') {
      reproCard.setPhase('merged');
    } else if (phase === 'merged') {
      reproCard.reset('conflict');
    }
  },
});

// Expandable thinking disclosure
reasoningToggle.addEventListener('click', () => {
  const open = reasoningToggle.getAttribute('aria-expanded') === 'true';
  reasoningToggle.setAttribute('aria-expanded', String(!open));
  reasoningDrawer.classList.toggle('open', !open);
});

async function playFullReproSequence() {
  clearTimers();
  reasoningLabel.textContent = 'Thinking';
  reasoningTime.textContent = '0s';
  reproCard.reset('committing');
  await wait(650);
  reasoningTime.textContent = '2s';
  reproCard.setPhase('pushing');
  await wait(750);
  reasoningTime.textContent = '5s';
  reproCard.setPhase('checking');
  await wait(900);
  reasoningLabel.textContent = 'Worked for';
  reproCard.setPhase('conflict');
  if (reproCard.getState().mode === 'original') {
    await wait(900);
    await runOriginalResolveSequence();
    await wait(1100);
    reproCard.setPhase('merged');
  }
}

reasoningLabel.textContent = 'Worked for';
reasoningTime.textContent = '5s';

// Top Navigation
const navCtrl = bindSlidingThumb(
  document.getElementById('top-nav'),
  document.getElementById('nav-seg-thumb'),
  '.nav-pill',
  (btn) => {
    const tab = btn.dataset.tab;
    document.getElementById('panel-lab').classList.toggle('active', tab === 'lab');
    document.getElementById('panel-variations').classList.toggle('active', tab === 'variations');
    if (tab === 'variations') {
      requestAnimationFrame(() => varSegCtrl.sync());
    }
  }
);

// Dock Mode Toggle (Original vs Studio Pro)
const modeSegCtrl = bindSlidingThumb(
  document.getElementById('repro-mode-seg'),
  document.getElementById('repro-mode-thumb'),
  '.mini-seg-btn',
  (btn) => {
    clearTimers();
    const nextMode = btn.dataset.mode;
    reproCard.setMode(nextMode);
    if (reproCard.getState().phase === 'conflict' && nextMode === 'pro') {
      reproCard.expandRow('main-read', true);
    }
  }
);

// Fix thumb offset for mini-seg (padding 2.5px vs 3px)
const origMiniSync = modeSegCtrl.sync;
modeSegCtrl.sync = () => {
  const seg = document.getElementById('repro-mode-seg');
  const thumb = document.getElementById('repro-mode-thumb');
  const btn = seg.querySelector('.mini-seg-btn.active');
  if (!btn) return;
  const cRect = seg.getBoundingClientRect();
  const bRect = btn.getBoundingClientRect();
  if (bRect.width === 0) return;
  thumb.style.width = `${bRect.width}px`;
  thumb.style.transform = `translateX(${bRect.left - cRect.left - 2.5}px)`;
};
requestAnimationFrame(modeSegCtrl.sync);

document.getElementById('btn-play').addEventListener('click', playFullReproSequence);
document.getElementById('btn-reset').addEventListener('click', () => {
  clearTimers();
  reasoningLabel.textContent = 'Worked for';
  reasoningTime.textContent = '5s';
  reproCard.reset('conflict');
});

// ==================== Mount All 3 Persistent Variations ====================
const varMeta = {
  config: CONFIG_VAR,
  agent: AGENT_VAR,
  contract: CONTRACT_VAR,
};
const varCards = {};
let activeVarKey = 'config';

const varSummaryEl = document.getElementById('var-summary-text');
const varChipDot = document.getElementById('var-chip-dot');
const varChipText = document.getElementById('var-chip-text');
const varMetaChip = document.getElementById('var-meta-chip');

function updateVarChrome(key) {
  if (key !== activeVarKey) return;
  const cfg = varMeta[key];
  const snap = varCards[key].getState();
  varSummaryEl.textContent = cfg.summary;

  varChipDot.className = 'chip-dot';
  varChipText.className = 'chip-text tabular';
  if (snap.phase === 'conflict') {
    varChipDot.classList.add('amber');
    varChipText.classList.add('tone-amber');
    varChipText.textContent = `${cfg.ref} · ${snap.remaining} ${snap.remaining === 1 ? cfg.labels.unitSingular : cfg.labels.unitPlural}`;
  } else if (snap.phase === 'ready') {
    varChipDot.classList.add(snap.warns > 0 ? 'amber' : 'green');
    varChipText.classList.add(snap.warns > 0 ? 'tone-amber' : 'tone-green');
    varChipText.textContent = snap.warns > 0 ? `${cfg.ref} · ${snap.warns} warning${snap.warns > 1 ? 's' : ''}` : `${cfg.ref} · ${cfg.labels.readyMeta}`;
  } else if (snap.phase === 'merged') {
    varChipDot.classList.add('purple');
    varChipText.classList.add('tone-purple');
    varChipText.textContent = `${cfg.ref} · ${cfg.labels.mergedStatus}`;
  }

  while (varMetaChip.firstChild) varMetaChip.removeChild(varMetaChip.firstChild);
  const s1 = document.createElement('span');
  s1.style.fontWeight = '550';
  const s2 = document.createElement('span');
  const resolved = 3 - snap.remaining;
  let blocks = cfg.metaChip.blocks;

  if (key === 'config') {
    s1.textContent = '14 nodes';
    s1.style.color = '#1d1d1f';
    if (snap.phase === 'merged') {
      s2.textContent = '240k req/s · safe';
      s2.style.color = '#7c3aed';
      blocks = ['blk-p', 'blk-p', 'blk-g', 'blk-g'];
    } else if (snap.warns > 0) {
      s2.textContent = `${snap.warns} blast warn`;
      s2.style.color = '#d97706';
      blocks = ['blk-g', 'blk-a', 'blk-a', 'blk-r'];
    } else {
      s2.textContent = '240k req/s';
      s2.style.color = '#5c5c63';
      blocks = resolved === 3 ? ['blk-g', 'blk-g', 'blk-g', 'blk-g'] : cfg.metaChip.blocks;
    }
  } else if (key === 'agent') {
    const syncPct = Math.round(67 + (resolved / 3) * 33);
    s1.textContent = `${syncPct}% sync`;
    s1.style.color = snap.phase === 'merged' ? '#7c3aed' : (syncPct === 100 && snap.warns === 0 ? '#16a34a' : '#1d1d1f');
    s2.textContent = '3 agents';
    blocks = snap.phase === 'merged'
      ? ['blk-p', 'blk-p', 'blk-p', 'blk-g']
      : (snap.warns > 0 ? ['blk-g', 'blk-a', 'blk-r', 'blk-g'] : (syncPct === 100 ? ['blk-g', 'blk-g', 'blk-g', 'blk-g'] : cfg.metaChip.blocks));
  } else {
    const riskText = snap.warns > 0 ? 'Risk: High' : (resolved === 3 ? 'Risk: Low' : 'Risk: Med');
    s1.textContent = riskText;
    s1.style.color = snap.warns > 0 ? '#dc2626' : (resolved === 3 ? (snap.phase === 'merged' ? '#7c3aed' : '#16a34a') : '#d97706');
    s2.textContent = '3 clauses';
    blocks = snap.phase === 'merged'
      ? ['blk-p', 'blk-p', 'blk-g', 'blk-g']
      : (snap.warns > 0 ? ['blk-r', 'blk-r', 'blk-a', 'blk-g'] : (resolved === 3 ? ['blk-g', 'blk-g', 'blk-g', 'blk-g'] : cfg.metaChip.blocks));
  }

  const blk = document.createElement('span');
  blk.className = 'diff-blocks';
  blocks.forEach((c) => {
    const i = document.createElement('i');
    i.className = c;
    blk.appendChild(i);
  });
  varMetaChip.append(s1, s2, blk);
}

for (const key of ['config', 'agent', 'contract']) {
  const host = document.getElementById(`var-host-${key}`);
  const cfg = varMeta[key];
  varCards[key] = createGraphCard(host, cfg, {
    onStateChange: () => {
      if (varCards[key]) updateVarChrome(key);
    },
    onAction: (phase) => {
      if (phase === 'conflict') {
        if (varCards[key].getState().expandedRows.size === 0) varCards[key].openFirstUnresolvedRow();
        else varCards[key].autoPickAllBest();
      } else if (phase === 'ready') {
        varCards[key].setPhase('merged');
      } else if (phase === 'merged') {
        varCards[key].reset('conflict');
      }
    },
  });
}

const varSegCtrl = bindSlidingThumb(
  document.getElementById('var-seg'),
  document.getElementById('var-seg-thumb'),
  '.var-pill',
  (btn) => {
    activeVarKey = btn.dataset.var;
    document.querySelectorAll('.var-pane').forEach((pane) => {
      pane.classList.toggle('active', pane.dataset.pane === activeVarKey);
    });
    updateVarChrome(activeVarKey);
  }
);

document.getElementById('btn-var-auto').addEventListener('click', () => {
  const c = varCards[activeVarKey];
  if (c.getState().phase === 'conflict') c.autoPickAllBest();
  else if (c.getState().phase === 'ready') c.setPhase('merged');
});

document.getElementById('btn-var-reset').addEventListener('click', () => {
  varCards[activeVarKey].reset('conflict');
});

// Pre-open first drawer gently for immediate tactile affordance in Studio Pro
requestAnimationFrame(() => {
  reproCard.expandRow('main-read', true);
  varCards.config.expandRow('c-ttl', true);
  varCards.agent.expandRow('a-quota', true);
  varCards.contract.expandRow('l-cap', true);
  updateVarChrome('config');
  modeSegCtrl.sync();
});

// ==================== Auto-Director Sequence for 1080p MP4 Capture (?demo=1) ====================
window.__playDemoDirector = async function () {
  clearTimers();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // Ensure Reproduction Studio Pro starts cleanly with conflict state visible
  navCtrl.buttons[0].click();
  modeSegCtrl.buttons[1].click();
  reproCard.reset('conflict');
  reproCard.expandRow('main-read', false);
  await sleep(950);

  // Act 1: Inspect Conflict #1, show Amber Semantic Warning -> Combine Both -> Safe Emerald Check
  reproCard.expandRow('main-read', true);
  await sleep(750);
  reproCard.selectHunkOption('h1', 0); // Keep Yours -> Amber warning
  await sleep(950);
  reproCard.selectHunkOption('h1', 2); // Combine Both -> Emerald safe
  await sleep(900);

  // Act 2: Demonstrate One-Click Per-Hunk Undo -> Re-apply
  reproCard.undoHunk('h1');
  await sleep(800);
  reproCard.selectHunkOption('h1', 2);
  await sleep(750);

  // Act 3: Resolve Hunk 2 & Hunk 3 inside Rotate session keys -> CI Pills Reveal
  reproCard.expandRow('main-read', false);
  reproCard.expandRow('main-rotate', true);
  await sleep(650);
  reproCard.selectHunkOption('h2', 2);
  await sleep(620);
  reproCard.selectHunkOption('h3', 2);
  await sleep(700);
  reproCard.expandRow('main-rotate', false);

  // Act 4: Hover CI Check Pill tooltips
  reproCard.forceTooltip(0);
  await sleep(850);
  reproCard.forceTooltip(3);
  await sleep(800);
  reproCard.forceTooltip(null);

  // Act 5: Merge -> Purple Scramble + Halo Burst + Lane Transition
  reproCard.setPhase('merged');
  await sleep(1650);

  // Act 6: Switch to Variations -> Config Diff
  navCtrl.buttons[1].click();
  varSegCtrl.buttons[0].click();
  varCards.config.reset('conflict');
  varCards.config.expandRow('c-ttl', true);
  await sleep(900);
  varCards.config.selectHunkOption('cfg1', 2);
  await sleep(700);
  varCards.config.autoPickAllBest();
  await sleep(650);
  varCards.config.setPhase('merged');
  await sleep(1100);

  // Act 7: Agent Debate
  varSegCtrl.buttons[1].click();
  varCards.agent.reset('conflict');
  varCards.agent.expandRow('a-quota', true);
  await sleep(900);
  varCards.agent.selectHunkOption('ag1', 2);
  await sleep(650);
  varCards.agent.autoPickAllBest();
  await sleep(650);
  varCards.agent.setPhase('merged');
  await sleep(1050);

  // Act 8: Redline Sync
  varSegCtrl.buttons[2].click();
  varCards.contract.reset('conflict');
  varCards.contract.expandRow('l-cap', true);
  await sleep(900);
  varCards.contract.selectHunkOption('leg1', 1); // Risk: High amber flash
  await sleep(750);
  varCards.contract.selectHunkOption('leg1', 2); // Risk: Low emerald
  await sleep(650);
  varCards.contract.autoPickAllBest();
  await sleep(750);
  varCards.contract.setPhase('merged');
  await sleep(1250);

  return 'completed';
};

// Note: Do NOT auto-fire __playDemoDirector on page load if someone visits ?demo=1 interactively;
// record-demo.mjs invokes window.__playDemoDirector() explicitly.
