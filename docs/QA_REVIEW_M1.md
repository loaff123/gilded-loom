# QA Gate 1 Review — GILDED LOOM (《金梭织阵》)

**Date:** 2026-12-18  
**Reviewer:** Antigravity (Creative Director & QA Gatekeeper)  
**Builder:** GPT-6.3-Astra (Thread `01a28657-c23a-76a3-b6ba-a09bbbbdaee9`)  
**Verdict:** **APPROVED** (with 3 minor forward-carried polish tickets for Milestone 2)

---

## 1. Independent Verification Results

| Check | Command | Result |
|---|---|---|
| Asset pipeline & determinism | `python -B scripts/verify_assets.py` | **PASS** — 28/28 unique PNG sprites verified (`size, alpha, luminance, chroma, seams`) + contact sheet `qa/screenshots/m1_sprites_contact.png` |
| TypeScript strict check | `pnpm.cmd run typecheck` | **PASS** — 0 errors |
| Production bundle (`base: './'`) | `pnpm.cmd run build` | **PASS** — clean 362 ms Vite bundle (`dist/index.html`, JS 38.31 kB / 16.64 kB gzip) |
| Vitest deterministic suite | `pnpm.cmd test` | **PASS** — 24/24 tests across `geometry.test.ts`, `combat.test.ts`, `audio.test.mjs` |
| Audio PCM & Chrome mix stress | `tests/audio.test.mjs` + `capture_qa.mjs` | **PASS** — 29 PCM voices finite & bounded (`minRms=0.0144`, `maxPeak=0.6084`), Karplus-Strong pitch tuned inversely (`880.7 Hz` short → `293.6 Hz` long), 12-voice Chrome `OfflineAudioContext` peak `0.859` |
| Headless Chrome live QA | `pnpm.cmd run capture:qa` | **PASS** — 0 console, page, network, or layout errors across `zh`/`en` × `1280×720` & `960×600` |

## 2. Direct Visual & Audio Audit

- **Sprite Contact Sheet (`qa/screenshots/m1_sprites_contact.png`):** Exceptional museum-grade cloisonné and velvet embroidery quality across all 28 assets — machined brass tension clasp, crimson X-stitched Burr Beetle, silver scissor-winged Shear Moth, walnut/violet Spool Weaver, dimpled Thimble Warden + molten-gold cracked variant, baroque articulated Crimson Shears Boss blades + jeweled pivot, all 9 cloisonné Relic Medallions, and 4 embroidered floral stamps.
- **Title Screen (`qa/screenshots/m1_title.png`):** Gorgeous botanical border framing, glowing animated moth crest + orbiting shuttle silk thread, crisp gilded Chinese/English calligraphy, balanced button framing, clean top-right utility circles.
- **Active Weaving (`qa/screenshots/m1_weaving.png`):** Braided golden silk contrasts cleanly against midnight velvet; champagne-jade pinned Harp String with pluck-charge pips is immediately distinct from active weaving silk; left-side illustrated onboarding diagram is ultra-clear.
- **Cinch & Persistent Tapestry (`qa/screenshots/m1_cinch_tapestry.png`):** Luminous cross-hatch cinch implosion, crisp `锦绣 ×5` / `化弹为丝 +5` callout, and subtle permanently embroidered Lotus & Ginkgo flowers on the velvet floor that add rich visual storytelling without hurting projectile readability.
- **Resonant Pluck (`qa/screenshots/m1_pluck_wave.png`):** Crisp shuttle dash afterimages, visible vibrating harmonic string wave, and 5 piercing golden harmonic needles fanning smoothly out of the string.
- **Audio Audition (`qa/audio/m1_audition.wav`):** Directly auditioned — crisp brass pin tap, silky friction glide, shimmering snap bell, lush pentatonic guzheng glissando cinch, authentic length-pitched Karplus-Strong plucks, smooth dash whoosh, and warm 112 BPM wooden-loom + bass Layer 1 pulse with zero harsh clipping.

## 3. Forward-Carried Polish Tickets (Fix in Milestone 2)

- **M1-P1 (Modern Web Guidance Accessibility):** In `index.html`, change modal `<dialog id="menu">` heading from `<h2 id="heading">` to `<h1 id="heading">`, and ensure `.primary:focus-visible` renders a visible focus indicator not clipped by `clip-path` (e.g., via `filter: drop-shadow(...)` or unclipped wrapper).
- **M1-P2 (Mouse Dash Feel):** When the Shuttle is stationary and the player presses `RMB` to Dash, aim toward the cursor position inside the hoop if the pointer has moved inside the canvas (falling back to Shuttle `facing` when using keyboard-only controls).
- **M1-P3 (HUD Clearance for Boss & Relics):** Because the hoop clasp sits cleanly right beneath top-center `共鸣 ×N`, place the Milestone 2 **Act V Boss Health Bar (`绯红剪皇`)** and **Active Relic Medallion strip** cleanly in the outer left/right wings (or top-right beneath Score) so nothing ever crowds the top brass tension clasp.
