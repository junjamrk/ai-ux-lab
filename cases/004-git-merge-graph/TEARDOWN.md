# Case #004 — Generative UI #2: Interactive Git Merge Conflict Graph (`#128`) 5-Layer Deep Teardown

- **Original Creator**: Phil Pitus (`@pitus_`)
- **Primary Source**: https://x.com/pitus_/status/2111519352503873866
- **Published**: 2026-10-18 02:06 (+08:00) / `2026-10-17T18:06:58.000Z`
- **Metrics Snapshot**: 144,511 views · 2,521 likes · 2,069 bookmarks (**82.1% Bookmark:Like**) · 119 reposts · 68 replies
- **High-Signal Community Replies**:
  - `@rsms` (Rasmus Andersson): *"Pls"*
  - `@VonderVuflya`: *"@theo we need this in T3 Code!"*
  - `@thehungrybird_`: *"Wish GitHub had this!"*
  - `@aleforsure1`: *"the graph doing the explaining instead of another wall of agent text… yes"*
  - `@MyLunch24`: *"Doing code work is this heathy for context?"* → `@pitus_`: *"yup it’s just the ui representation of what would normally be a wall of text"*
  - `@AnkitDas_98`: *"Is this open-sourced?"* → `@pitus_`: *"no"*
  - `@Chaobo8484`: *"I love it,how can I use it?"* → `@pitus_`: *"Soon 👀"*
  - `@Sathvik_48`: *"Which app is this?"* → `@pitus_`: *"This isn’t an app sir, but will be available soon (hopefully)"*
- **Permanent Live Lab URL**: https://junjamrk.github.io/ai-ux-lab/cases/004-git-merge-graph/

---

## Layer 1 — Surface & Choreography

1. **Inline Commit-Graph Card Inside Agent Chat**: Instead of dumping `<<<<<<< HEAD` / `>>>>>>> main` raw conflict text into a chat bubble, the entire PR lifecycle lives inside a crisp `#FFFFFF` rounded-18px card (`1px solid rgba(0,0,0,0.068)`) flanked by a quiet `Create PR` prompt pill, a collapsible `Worked for 5s` reasoning disclosure, a compact status chip (`#128 3 conflicts` + `+482 -37 ▪▪▪▪▪`), and an understated bottom composer.
2. **3-Lane Color-Coded SVG Graph Rail**:
   - **Lane 0 (gray `#d1d1d6`)**: `main` branch (`Bump next to 16.3`, `Rotate session keys`, `Read sessions with the current key`, `Merge into main`).
   - **Lane 1 (blue `#3b82f6` → merged purple `#7c3aed`)**: `feat/session-refresh` (`Read session expiry from the token`, `Refresh sessions near expiry`, `Add session refresh tests`, `Merge main into feat/session-refresh`).
   - **Lane 2 (teal `#14b8a6`)**: `feat/checkout-analytics` (`Track checkout funnel events`, `Add analytics consent banner`).
3. **Typography & Anti-Jitter (`tabular-nums`)**: Every commit hash (`5be27d`, `a3f9c1`, `c70a92`), relative timestamp (`6m`, `18m`, `25m`), conflict counter (`3 conflicts → 2 → 1 → resolved`), and diff metric (`+482 -37`) uses monospace/tabular numerals so counters never wobble horizontally during rapid resolution.
4. **Signature State Transitions**:
   - **Conflict arrival**: Dashed Bezier curve from `Merge into main` bends amber (`#d97706`) with `!` badge; Lena's two upstream commits slide smoothly into the timeline carrying numeric conflict pills `(1)` and `(2)`.
   - **CI Check reveal & hover tooltips**: `Tests 42 passed`, `Lint passed`, `Types passed`, `Preview ready` expand into a clean row with crisp spring-elevated tooltips (`vitest · 42 passed, 0 failed · 38s`, `eslint · no problems · 9s`, `tsc --noEmit · 0 errors · 6s`, `session-refresh.preview.acme.dev · 1m 4s`).
   - **Convergence Scramble (`Merged`)**: Clicking `Merge` fires a purple halo burst on the top node, runs a monospace glyph scramble into `Merged into main [main]`, sweeps a specular sheen across the card, and cross-fades the entire blue feature lane to GitHub merged purple (`#7c3aed`).

---

## Layer 2 — Finite State Machine (FSM)

`committing` → `pushing` → `checking` → `conflict(n=3)` ⇄ `resolving(k/3)` → `ready(warnings)` → `merged`

| State | Entry Condition | Visual Feedback | Allowed Actions |
| :--- | :--- | :--- | :--- |
| `committing` | User sends `Create PR` | Spinner on top node, `Uncommitted changes · 4 files` | Wait / Expand reasoning |
| `pushing` | Changes committed | `Pushing 3 commits to origin` | Wait |
| `checking` | Pushed to origin | `#128 Open` green dot, Lena's `main` commits slide in, dashed blue arc | Wait |
| `conflict(n)` | Overlap detected on `auth.ts` & `middleware.ts` | Amber `!` node, amber dashed curve, `(1)` `(2)` pills, summary text | **Original**: auto-resolve · **Studio Pro**: expand inline Semantic Conflict Card, pick branch, view live impact, **Undo** |
| `resolving(k/n)` | Resolution running | `Merge main into feat/session-refresh` (`1/3..3/3`), numeric badges morph to green SVG `✓` | Wait / Undo single hunk in Studio Pro |
| `ready(warns)` | All hunks resolved (`n=0`) | Green `✓` node (or amber warning count if risky pick), CI pills + tooltips | Click `Merge` / Hover CI pills / Re-open & **Undo** any hunk |
| `merged` | User confirms `Merge` | Halo burst + glyph scramble `Merged into main` + purple lane cross-fade | Open `GitHub` / Reset |

---

## Layer 3 — Cognitive UX & Why It Earned 82.1% Bookmark:Like

1. **Spatial Ownership Over Text Walls**: Reading raw `git status` + conflict markers forces developers to mentally reconstruct *who moved what branch and why*. Placing conflict pills `(1)` `(2)` directly on Lena's two commits answers ownership, timeline order, and blast radius in a single glance.
2. **Progressive Disclosure + Operational Transparency**: Only the 1-line summary and status pills sit on the surface; deep diagnostics (`vitest`, `eslint`, `tsc`, preview URL) stay tucked behind zero-latency hover tooltips.
3. **Closure Bias (Zeigarnik Effect)**: Ticking amber conflict counters `(3 → 2 → 1 → ✓)` and flipping the entire branch lane from cool blue to GitHub purple delivers undeniable emotional closure compared to closing a terminal buffer.

---

## Layer 4 — Production Engineering Gotchas & Studio Pro Fixes

### Gotcha #1 — Black-Box Auto-Resolution Hides Semantic Regressions
- **Original behavior**: Clicking `Resolve conflicts` triggers an opaque `1 of 3 → 2 of 3 → 3 of 3` timer and jumps straight to `Ready to merge` with zero visibility into *which branch won* or whether a silent key-rotation or security check was dropped.
- **Studio Pro Fix**: Expanding any conflicting commit row opens a persistent-DOM **Semantic Conflict Card** (`CSS Grid 0fr → 1fr`, zero `innerHTML` redraw) with a 3-way **Tactile Pick** sliding capsule (`Keep Yours | Take Main | Combine Both`). Selecting a choice immediately highlights **downstream semantic impact** — choosing `Keep Yours` on `src/auth.ts:42` flags `2 tests fail · Drops Lena's active key rotation check` in amber, shifts the `Tests` check pill to a warning state, and changes `Merge` into an amber-tinted warning gate!

### Gotcha #2 — Zero Per-Hunk Rollback After Resolution
- **Original behavior**: Once the agent marks all conflicts green, there is no granular way to revert a single decision without blowing away the entire merge commit.
- **Studio Pro Fix**: Every resolved hunk displays an inline `Undo` pill (spring-revealed on pick). Reverting `h1` flips **only that hunk** back to amber, smoothly reverts the row's SVG check `✓` back to `(1)`, collapses CI checks cleanly back to `0fr`, switches the top lane back from green `ready` to amber `1 conflict`, and keeps the other resolved hunks intact.

### Copy-Ready Core Primitive (CSS Grid Smooth Drawer + Continuous Lane Rail)
```css
/* Continuous rail spans full row height — stays pixel-locked when drawers animate */
.row-gutter { position: absolute; top: 0; bottom: 0; left: 0; width: 54px; }
.lane-rail.seg-full { top: 0; bottom: 0; }

/* Zero-JS height animation with persistent DOM */
.hunk-drawer {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition: grid-template-rows 360ms cubic-bezier(0.32, 0.72, 0, 1), opacity 240ms ease;
}
.hunk-drawer.open { grid-template-rows: 1fr; opacity: 1; }
.hunk-drawer-inner { overflow: hidden; min-height: 0; }
```

---

## Layer 5 — Abstract UX Primitive & 3 Cross-Domain Interactive Variations

**Abstract UX Primitive**:
`Raw Diff Noise → Semantic Conflict Card → Tactile Pick & Instant Convergence`

1. **`Config Diff` (`auth-gateway.json v48`) — Cloud Config Center Diff Approval**
   - Tracks `prod`, `canary-eu`, and `hotfix-obs` lanes across 3 drifted keys (`session.ttl_sec`, `rate_limit.burst`, `cors.allowed_origins`).
   - Inline picks (`Keep Prod | Take Canary | Merge Safe`) show live traffic **blast-radius telemetry** (`240k active EU sessions`, `4.2% 429 spikes`, `0 drops`) + single-key `Undo` + final purple `Live` snapshot publish.
2. **`Agent Debate` (`Q4 pricing synthesis #42`) — Multi-Agent Viewpoint Arbitration**
   - Visualizes `Researcher`, `Finance`, and `Risk` lanes colliding on 3 disputed claims (`Free Tier Quota`, `Enterprise SLA`, `Launch Date`).
   - Inline picks (`Accept A | Accept B | Synthesize`) display live **margin & liability impact** (`-6.4%` vs `+4.2% margin`) + per-claim `Undo` + verification check pills (`Citations`, `Math`, `Policy`, `Tone`) → purple `Consensus ratified`.
3. **`Redline Sync` (`Acme Enterprise MSA v3.2`) — Legal Contract Clause Revision**
   - Maps `legal-draft`, `counsel`, and `sales-ops` lanes over 3 redlined clauses (`§8.2 Liability Cap`, `§6.4 Model Outputs & IP`, `§11.1 Termination Notice`).
   - Inline picks (`Keep Draft | Accept Redline | Balanced`) surface real **legal risk scoring** (`Risk: High` amber vs `Risk: Low` green) + per-clause `Undo` + compliance check pills (`SOC2`, `GDPR`, `Cap`, `Audit`) → purple `Executed clean copy`.
