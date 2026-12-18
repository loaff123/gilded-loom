# Gilded Loom delivery log

## Milestone 1 · Act I · 18 December 2026

Ready for independent Gate 1 review under Phase 2 of [the Producer plan](../task_plan.md). Run `pnpm.cmd run dev` for local play or `pnpm.cmd run preview` for the verified build.

The 120 Hz simulation covers two waves of three and six Beetles with slow five-shot practice fans. Press Enter to begin. Move with WASD or arrows, hold J or left mouse to weave, and cross the trail to cinch. Release a long strand to pin it and dash across with Space. L switches languages, M mutes and Esc pauses.

The art generator includes the full enemy, boss and relic inventory, four stitched stamps, the garden and the moth crest. Act I uses three stamps. The boss, other enemy behaviors, relic effects, later acts and adaptive music layers remain for Milestone 2.

Initial QA strengthened Brocade text contrast and added motion trails sampled from the previous string positions. An input-only playthrough also exposed stray practice shots after a wave ended. They now dissolve without granting conversion credit.

### Verification on Windows

| Check | Observed result |
| --- | --- |
| `python scripts/generate_assets.py` and `python scripts/verify_assets.py` | 28 unique PNGs passed. Regeneration produced identical SHA-256 hashes for all 28 with Python 3.11.9, Pillow 12.2.0, NumPy 1.26.4 and SciPy 1.17.1. |
| `pnpm.cmd run typecheck` and `pnpm.cmd run build` | Strict TypeScript and Vite passed. The build uses relative paths. |
| `pnpm.cmd test` | 24 tests passed across 3 suites, including clearing both waves and plucking through controls alone. |
| Audio diagnostics | 29 PCM cases. Minimum RMS 0.0144, maximum peak 0.6084. Short and long plucks measured 880.7 Hz and 293.6 Hz. Chrome mixed 12 simultaneous voices at peak 0.859 and RMS 0.279. |
| `node scripts/capture_qa.mjs` | Installed Chrome served the build under a nested path. All four scenes passed in Chinese and English at 1280×720 and 960×600. Zero console, page, request or layout errors. Live bindings, audio unlock, pause, restart, reduced motion and preference reload passed. |

I inspected the [title](../qa/screenshots/m1_title.png), [weave](../qa/screenshots/m1_weaving.png), [cinch](../qa/screenshots/m1_cinch_tapestry.png), [pluck](../qa/screenshots/m1_pluck_wave.png) and [sprite sheet](../qa/screenshots/m1_sprites_contact.png). The [48 kHz audition reel](../qa/audio/m1_audition.wav) plays the effects followed by the 112 BPM loom pulse. Listening quality remains for Producer review.

For reproducible stills, call `window.__GILDED_LOOM_QA__.stage(name)` with `title`, `weaving`, `cinch` or `pluck`. The same helper exposes `inspect()` for a snapshot and `play()` for a fresh live run. Staging is opt-in. No commits, pushes or publishing.

## Milestone 2 · Campaign and Endless Loom · 18 December 2026

Ready for Producer QA Gate 2 under [Phase 3](../task_plan.md). Run `pnpm.cmd run preview` to play the verified build. Select campaign or Endless on the title screen. Click a relic or press 1–3 to draft. Victory opens a fresh Endless run on request. Scores, best Act and wave, and fastest campaign victory persist locally.

All four enemies, the 950 HP two-phase Crimson Shears, nine relics and three synchronized 112 BPM music layers are active. Gate 1 fixes cover the modal H1 and unclipped focus, stationary cursor dash with movement priority, and separate left relic and right boss panels.

| Check | Observed result |
| --- | --- |
| `pnpm.cmd run typecheck` and `pnpm.cmd run build` | Passed. Production JavaScript is 30.84 kB gzipped. |
| `pnpm.cmd test` | 80 tests passed across seven suites. Includes all nine relics, the 475 HP split, critical hits, victory and an Endless simulation through wave 20 into wave 21 with ten drafts and four mini-bosses. |
| `python -B scripts/verify_assets.py` | All 28 unique sprites passed dimension, alpha, luminance, chroma and seam checks. |
| `pnpm.cmd run capture:qa` | 16 scenes × two languages × two viewports (1280×720 and 960×600). Zero console, page, request or layout errors. Live checks included letterboxed RMB targeting, draft choice, pause focus, audio unlock, records and reload. |
| Audio | 60 M2 PCM cases, minimum RMS 0.01079 and maximum peak 0.62566. Chrome mixed 12 effects and three stems at peak 0.859. The [48 kHz reel](../qa/audio/m2_audition.wav) plays 12 cues followed by eight bars of adaptive music from 15.3 s. |

Reviewed staged stills of [combat](../qa/screenshots/m2_combat_snip_spool.png), [snip](../qa/screenshots/m2_snip.png), [shatter and four-shot conversion](../qa/screenshots/m2_shatter.png), [draft](../qa/screenshots/m2_relic_draft.png), [corridor](../qa/screenshots/m2_boss_phase1.png), [split blades](../qa/screenshots/m2_boss_phase2.png) and [victory](../qa/screenshots/m2_victory.png). Staged stats are fixtures. These ignored local files regenerate from the tests and capture script.

**Balance for review.** A seed-9 input-only run cleared all five acts in 59.10 simulation seconds with 45 kills, 71 plucks and two petals left. It drafted Koto, Resonant Loom, Quicksilver and Crimson Velvet. Human pacing against the 6–10 minute target remains unverified.

**Tuning choices.** Campaign drafts restore up to two petals. The Warden warns for 0.52 s and the breaking Cinch gets the 1.5× bonus immediately. The boss charges at 660 u/s and staggers for 0.48 s. Sovereign Thread weights area and Resonance 60/40. Endless increases standard HP by 4.5% of base per wave, adds up to six foes and uses 325 + 15 × wave HP for mini-bosses. Once fewer than three new relics remain, repeat cards offer 500 points and a petal or ward. Layer 3 enters at Act IV wave 2, Act V or Endless wave 5.

## Milestone 2 · Revision 1 · 18 December 2026

Ready for [Gate 2 re-check](QA_REVIEW_M2.md) under [Phase 3](../task_plan.md).

- **QA2-BLOCKER-1** — Each pluck volley deals 22 on its first hit per target and 9.9 on repeats. Chain volleys fire 3 needles (5 with Koto) at 70% strength. Plucks refund at most 25% per dash. Cinch starts at 56 with +25% per extra foe up to +150%. Acts II–IV now field 5/7, 6/8 and 6/9 foes. The 1,200 HP boss splits at 600. Endless mini-boss HP scales by 1,200/950, rounded to the nearest integer.
- **Seed 9** — The original 59.1 s rush now loses in Act III. A second input-only replay won in 127.58 simulation seconds with 44 Cinches, 20 plucks, 111 conversions, 55 kills and three petals left. It used both attacks in Acts II–V. Human pacing remains unverified.
- **QA2-MAJOR-2** — The Peony now sits at (0, +28) with radius 246. A midnight scrim backs the raised heading. Chrome measured at least 6.31 px between the heading and sprite box across ZH and EN at both sizes.
- **QA2-MINOR-3** — Visually checked [victory](../qa/screenshots/m2_victory.png), [compact victory](../qa/screenshots/m2_victory_960.png), [English draft](../qa/screenshots/m2_relic_draft_en.png) and [English split blades](../qa/screenshots/m2_boss_phase2_en.png). Screenshot stats are staged.

Strict typecheck, production build, 91 tests, 28 sprites and 64 Chrome scene checks passed. Zero console, page, request or layout errors. The audio source and audition reel retained their SHA-256 hashes.

## Milestone 3 · Ship-Readiness · 18 December 2026

Ready for Producer QA Gate 3 under [Phase 4](../task_plan.md). [Bilingual README](../README.md) · [Windows launcher](../play.bat) · [Cover](../release/itch_cover.png) · [HTML5 v1.0.0](../release/gilded-loom-html5-v1.0.0.zip)

- **Play and UI** — A 1.6 s ribbon follows the upper arc behind combat on Act entry and every Endless wave. Converted silk trails back to the shuttle. Reduced Motion disables recoil, hit-stop and decorative transitions. Bright hit and Cinch accents share a 350 ms interval. The native pause dialog applies autofocus on opening to avoid Chrome’s cross-origin startup restriction.
- **Verification** — Strict typecheck and production build passed. All 99 tests across nine suites passed, including 68 bilingual messages, five Act titles and nine relics. All 28 sprites passed. Chrome passed 19 scenes × two languages × two sizes with zero layout, console, page or request errors. Live checks covered focus, records, motion preferences and reload. The three-layer audio mix peaked at 0.859.
- **Visual review** — Inspected the reproducible 630×500 cover and 315×250 thumbnail, all [six showcase images](screenshots/), [records](../qa/screenshots/m3_title_records_en.png), [pause](../qa/screenshots/m3_pause_dialog.png), [defeat](../qa/screenshots/m3_defeat.png), [compact title](../qa/screenshots/m3_title_960.png) and [ribbons](../qa/screenshots/m3_ribbon_boss.png). Screenshot scores and records are fixtures.
- **Package** — Two builds produced the same 3,146,585-byte ZIP with 31 files, root-level `index.html` and relative URLs. Extraction matched `dist/` byte for byte. All 28 PNGs decoded and the campaign started and paused in a sandboxed Chrome iframe without errors. Launcher smoke tests covered a missing build and an occupied port with browser auto-open suppressed. Publishing awaits sign-off.

ZIP SHA-256 `4ab83e74b6edb4634df04da0eae329f417b4ad408e5922b6cabd4c245524b689`.

## Phase 5 · Release & Publishing · 18 December 2026

- [Public GitHub repository](https://github.com/loaff123/gilded-loom) and [v1.0.0 release](https://github.com/loaff123/gilded-loom/releases/tag/v1.0.0) both returned HTTP 200 without authentication. The annotated tag points to `da95485`. The [HTML5 ZIP](https://github.com/loaff123/gilded-loom/releases/download/v1.0.0/gilded-loom-html5-v1.0.0.zip) matched the approved 3,146,585-byte archive byte for byte. GitHub Pages is disabled.
- [Play on itch.io](https://roguevariable.itch.io/gilded-loom) — Saved as a draft, then published. The page and 1280 × 720 click-to-run embed returned anonymous HTTP 200. Chrome displayed Act I with fullscreen available. The cover, six ordered screenshots, 28 sprites, JavaScript and CSS matched the approved files. itch.io appended its own script to the hosted HTML.
- The bilingual page includes the controls, source link and AI disclosure. Removed “taut” to meet the 120-character tagline limit. Pricing is $0 or donate. The account has no payment setup.
