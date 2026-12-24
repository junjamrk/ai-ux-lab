# Case #005 — Tactile Bouquet Composer (`For Mum`) 5-Layer Deep Teardown

- **Original Creator**: Satya (`@heysatya_`, `kree8.studio`)
- **Primary Source**: https://x.com/heysatya_/status/2135724730506518775
- **Published**: 2026-12-23 21:10 (+08:00) / `2026-12-23T13:10:30.000Z`
- **Metrics Snapshot (14.5h post-launch)**: 47,661 views · 820 likes · 557 bookmarks (**67.9% Bookmark:Like**) · 42 reposts · 47 replies
- **High-Signal Community Replies**:
  - `@farbood`: *"that’s super cute ... open source it and share it with the world!"*
  - `@SlopKingdom` / `@huwasm`: *"But does it work ?"* / *"is this working?"*
  - `@Raafay`: *"It would be paid if it delivers the same irl."*
  - `@Vic_x_Irem`: *"Does it eventually get connected to a service that ships the flowers?"*
  - `@Srinjoyee__bee`: *"yours have more customization option which makes it unique"*
  - `@hnshah` (Hiten Shah): *"Beautiful!"* · `@jp` (Joey Primiani): *"So cute 💐"*
- **Permanent Live Lab URL**: https://junjamrk.github.io/ai-ux-lab/cases/005-bouquet-composer/

---

## Layer 1 — Surface & Choreography

1. **Warm Editorial Paper Canvas (`#f7f6f2`)**: Rejects stark SaaS gray/white checkout tables for a tactile botanical studio surface where saturated blooms, ceramic glazes, and raw terracotta feel physically present.
2. **Spatial Zero-Chrome Staging**: Only four elements share the viewport during composition: recipient header (`For Mum · 11 stems, by noon` + black `Wrap $59` pill), the center vessel, two quiet circular utility FABs (`Dice` shuffle + `Vase` switcher), and a bottom botanical stem tray peeking upward like a real florist's counter.
3. **Organic Radial Insertion & Horizontal Vase Carousel**:
   - Tapping any stem in the bottom tray springs it upward into a curated florist slot (tall delphinium & eucalyptus framing the rear, focal peony & blush rose center, crisp white ranunculus & dark dahlia balancing the silhouette), with `tabular-nums` price increments (`$35 → $39 → $41 → $56 → $59`).
   - Entering vase-switch mode pulls adjacent vases (Cobalt Glazed Ceramic, Fluted Ivory Stoneware, Raw Terracotta Amphora) into peripheral peek slots so swiping/tapping feels like sliding physical pots across a table.
4. **Ceremonial Wrap & Flick-to-Send Ritual**: Tapping `Wrap $59` dissolves the ceramic vase into asymmetric folded kraft paper tied with a crimson satin bow, transforms the top bar into a frameless inline note (`Write her a note` → `Happy birthday, Mum`), and prompts a physical upward flick (`⌃ Flick it up to send`) that launches the bouquet off-screen before revealing the recipient's arrival screen (`Arrived · Today, 11:42`) with warm reaction bubbles (`Oh, they're gorgeous!` / `You remembered the peonies.`) and a social loop CTA (`Send some to Maya`).

---

## Layer 2 — Finite State Machine (FSM)

`compose(stems[], vaseIdx)` ⇄ `vase_peek(vaseIdx)` → `wrap(noteText)` ⇄ `pull_tension(dy)` → `sending(undoWindow)` → `arrived(reactionBubbles)` → `compose(nextRecipient)`

| State | Entry Condition | Visual Feedback | Allowed Actions |
| :--- | :--- | :--- | :--- |
| `compose` | Default / reset | Live bouquet in sculpted vase, stem tray visible, `Wrap $XX` pill | Tap stems to add, Dice shuffle, toggle Vase peek, **Studio Pro**: tap bloom to pluck out / switch IRL vs Digital |
| `vase_peek` | Tap Vase FAB | Adjacent vases peek in horizontally + dot indicators | Click/select Cobalt, Fluted Ivory, or Terracotta |
| `wrap` | Tap `Wrap $XX` | Vase fades out, folded kraft paper + crimson bow spring in, inline note input | Edit gift note, tap `×` to unwrap, drag/flick bundle upward |
| `sending` | Flick exceeds threshold | Wrapped bouquet flies upward off-screen; **Studio Pro**: 2.4s `Undo` toast | **Studio Pro**: tap `Undo` to cancel dispatch & return to `wrap` |
| `arrived` | Dispatch completes | Header morphs to `Arrived · Today, 11:42`, staggered reaction bubbles pop in | Tap `Send some to Maya` to start next recipient loop |

---

## Layer 3 — Cognitive UX & Why It Earned 67.9% Bookmark:Like

1. **Craft Ownership (IKEA Effect) Over E-Commerce Forms**: Traditional flower sites bury gifting under dropdowns (`Bouquet Size: Deluxe`, `Add Vase +$15`, `Delivery Date`). Letting the sender physically place stems one by one transforms a `$59` transaction into an emotional act of authorship.
2. **Embodied Checkout Ceremony**: Turning the final "Pay & Order" tap into wrapping kraft paper, writing a direct card line, and physically flicking the bundle upward mimics handing flowers across a table—creating memorable kinetic delight instead of checkout friction.
3. **Closed Emotional Loop**: Ending on `Arrived` with two personal reply bubbles (*"You remembered the peonies."*) delivers immediate anticipatory warmth and naturally motivates the next-person gifting CTA (`Send some to Maya`).

---

## Layer 4 — Production Engineering Gotchas & Studio Pro Fixes

### Gotcha #1 — One-Way Stem Addition & Clipping Artifacts (Zero Individual Undo)
- **Original behavior**: Tapping stems in the bottom tray only adds flowers; there is no direct way to pluck out a single unwanted bloom, no stem-density balance guide, and stems briefly clip in front of the vase body during transitions.
- **Studio Pro Fix**:
  - **Direct Tap-to-Pluck**: Clicking any individual flower inside the bouquet plucks just that bloom out with spring physics and rolls the total price down cleanly.
  - **Proper Depth Layering + Florist Balance HUD**: Stems sit cleanly nested *inside* the vase rim, paired with a whisper-quiet status pill (`Minimal` / `Balanced` / `Lush · 11/11`) and an `IRL Florist · Noon` ↔ `Digital Card · Free` switch addressing the #1 community question.

### Gotcha #2 — Accidental Slip-Send on Upward Flick (Irreversible `$59` Dispatch)
- **Original behavior**: `Flick it up to send` sits directly above the iOS home indicator—a casual upward swipe immediately sends and charges `$59` with zero tension feedback and zero undo window.
- **Studio Pro Fix**:
  - **Drag Tension Lock**: Pulling upward fills a tactile progress bar (`Pull higher to lock` → emerald `Release to send`) requiring deliberate travel (`78px`) before arming dispatch.
  - **Recoverable `Undo` Dispatch Toast**: Launching fires a sleek dark floating toast (`Sending to Mum · Noon [Undo]`) giving a clean recovery window before locking delivery.

---

## Layer 5 — Abstract UX Primitive & 3 Cross-Domain Interactive Variations

**Abstract UX Primitive**:
`Tactile Ingredient Tray → Direct-Manipulation Vessel Staging → Ceremonial Wrap & Flick-to-Dispatch`

1. **`Matcha Bar` (`For Alex`) — Artisanal Drink & Coffee Gifting**:
   - Stack fluid layers (`Oat Milk`, `Ceremonial Matcha`, `Espresso`, `Clear Ice`, `Yuzu`, `Vanilla Cold Foam`) inside swappable vessels (`Glass` / `Ceramic` / `Flask`), tap any layer inside the cup to remove, snap on a kraft barista sleeve + lid (`Seal`), and flick up to send (`Ready at Counter` + Alex's reply).
2. **`Vinyl Mixtape` (`For Maya`) — Custom Analog Record Gift**:
   - Tap songs to etch glowing concentric groove bands onto a spinning disc (`Jet Black` / `Amber Wax` / `Cobalt Wax`), slide the pressed record into a linen jacket with crimson obi strip (`Press`), and flick up to drop (`Spinning Now` + Maya's reaction).
3. **`Care Box` (`For Leo`) — Curated Wellness Gift Parcel**:
   - Nestle tactile objects (`Cedar Candle`, `Cacao`, `Matcha Tin`, `Polaroid`, `Hand Balm`, `Chamomile`) into a 6-slot keepsake box (`Kraft` / `Sage` / `Charcoal`), close the lid tied with linen twine & crimson wax seal (`Seal`), and flick up to ship (`Delivered` + Leo's reply).
