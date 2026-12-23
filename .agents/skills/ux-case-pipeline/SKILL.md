---
name: ux-case-pipeline
description: End-to-end AI UX & Design Engineering curation, primary-source traceback, 5-layer deep teardown, interactive Web reproduction (with production fix A/B toggle), 3 cross-domain interactive extrapolations, and X + GitHub distribution kit generator. Use whenever the user shares an X/Twitter UI demo URL, video, or asks to run the curation-to-reproduction pipeline on a new case.
---

# UX Case Pipeline Skill

> 对标并升级 `@guanmo_ai` 策展工作流：输入任意一条 X/Twitter 交互 Demo 链接，产出 **一手溯源 + 5 层深度拆解 + 1:1 可交互 Web 复现（含原版/生产修复版对比 + X-Ray 透视） + 3 个跨场景可交互举一反三原型 + X/GitHub 双线发布包**。

## Before Starting

Read the repository governance docs:
- `AGENTS.md`
- `docs/DISCOVERY.md`
- `docs/QUALITY.md`
- `docs/TEARDOWN_FRAMEWORK.md`

## Stage 1 — Primary Source Traceback (`signal` → `sourced`)

1. **Penetrate secondary reposts**: If the input link is a Chinese/English repost or embedded video (`From <Author>`), trace all the way back to the original creator's X post.
2. **Capture verified metrics & context**:
   - Original author display name, `@handle`, bio/studio, post URL, exact timestamp.
   - Engagement snapshot: views, likes, reposts, replies, bookmarks, and **Bookmark-to-Like ratio** (`bookmarks / likes`).
   - High-signal replies: specifically harvest **critical UX feedback** (e.g., Fitts's Law issues, accessibility flaws, scale limits) and **audience demand** ("where is the link/code?").
3. **Frame-by-frame timeline audit**: Break the interaction video into 4–6 sequential states with exact copy, visual tokens (colors, radii, shadows, typography, `tabular-nums`), motion cadence, error/retry states, and final convergence layout.
4. **Quality Gate (`docs/QUALITY.md`)**: Verify the case is NOT Dribbble-ware, pure filter art, or live-action marketing. Confirm it yields a transferable **UX Primitive**.

## Stage 2 — 5-Layer Deep Teardown (`sourced` → documented)

Create `cases/<id>-<slug>/TEARDOWN.md` strictly covering all 5 layers from `docs/TEARDOWN_FRAMEWORK.md`:
1. **Surface & Choreography** (visual tokens, typography anti-jitter, stagger & collapse timing).
2. **Finite State Machine** (states, transitions, allowed user actions per state).
3. **Cognitive UX & Information Architecture** (why bookmark/like ratio is high; anxiety reduction mechanisms).
4. **Production Engineering & Critical Gotchas** (at least 2 concrete flaws in the original design when shipped to production + concrete fixes + copy-ready code primitives).
5. **UX Primitive Abstraction** (1-sentence domain-agnostic formula) + 3 cross-domain extrapolation designs, each solving one production blind spot of the original.

## Stage 3 — Interactive Web Reproduction Lab (`sourced` → `reproduced`)

Implement inside `web/cases/<id>-<slug>/` (permanent non-breaking URL `https://junjamrk.github.io/ai-ux-lab/cases/<id>-<slug>/`, using relative `./` imports only, zero broken CDN dependencies) and run `node scripts/sync-pages.mjs` so root `web/` mirrors the active case cleanly while old published case links never break:
1. **1:1 Faithful Mode**: Reproduce exact visual hierarchy, states, timers, error/retry micro-states, collapsible branches (actually clickable to inspect sub-steps!), and streaming synthesis.
2. **Original vs Production-Fixed A/B Toggle**: Let visitors directly *feel* the original UX bug (e.g., moving `Stop` button) vs the anchored production fix side-by-side.
3. **Interactive Control Deck**: Replay, Pause/Step, Speed (`0.5x / 1x / 2x`), Inject Error/Retry, and **X-Ray State Machine Overlay** showing active FSM state, elapsed timing, and CSS/layout primitives live.
4. **Physics & Motion Tweaker**: Sliders for stagger delay, collapse duration, and spring feel.

## Stage 4 — 3 Interactive Cross-Domain Extrapolations (`reproduced` → `extrapolated`)

Build **3 genuinely interactive pure-English Apple-minimalist Web prototypes** applying the extracted UX primitive to 3 distinct domains:
- **Motion Parity Rule (MANDATORY)**: NEVER re-render `container.innerHTML = ...` on user clicks! Mount persistent DOM once per variation and mutate classes/attributes so every pill morph, sliding segmented thumb, blur-slide token swap, CSS Grid `0fr → 1fr` drawer, SVG stroke checkmark draw, specular sheen sweep, and ambient glow fade plays smoothly at 60/120fps.
- **Public Showcase Hygiene**: Keep `web/` 100% pure English with only `[Logo] AI UX Lab` + `Reproduction | Variations` (no Chinese copy, no internal ops panels). Keep all Chinese publishing copy, MP4 audit, and 1-click publish controls strictly inside the localhost-only `workbench/`.

## Stage 5 — Auto-Record, Public Deploy & Zero-Risk Distribution (`extrapolated` → `published`)

Follow `docs/SAFE_PUBLISHING.md` strictly so the user's primary X account NEVER triggers anti-bot risk controls or link throttling:

1. **Sync & Auto-Record 1080p MP4**:
   - Ensure `web/` supports `?demo=1` Auto-Director choreography.
   - Run `node scripts/record-demo.mjs --out cases/<id>-<slug>/demo.mp4` to auto-generate an X-compliant H.264 High / `yuv420p` / 30fps / `+faststart` MP4 with unique metadata hash.
   - Visually inspect generated video frames via `read_file` before publishing.
2. **Deploy Public Live URL**:
   - Sync `data/*.json` into `web/data/` and push `main` to GitHub (`git push -u origin main`) so `.github/workflows/pages.yml` publishes the real HTTPS GitHub Pages link.
3. **Zero-Risk X Publish Prep**:
   - **Never** use CDP/Playwright DOM clicking to auto-submit "Post" on X's web UI.
   - Split copy per 2026 anti-throttling rules: **Main Quote Tweet has ZERO external links** (hook + quote original tweet + native `demo.mp4`); **Reply 1 (delayed 1–3 min)** carries the live public Web Lab URL + GitHub repo URL.
   - Run `node scripts/workflow.mjs --skip-record --skip-deploy --open` to highlight `demo.mp4` in Finder and open the official `https://x.com/intent/tweet?...` Quote Composer so the user simply drops in the video and clicks Post (or use `scripts/publish-x-api.mjs --execute` when official X API v2 `X_ACCESS_TOKEN` is configured).
