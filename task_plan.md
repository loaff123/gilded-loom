# Task Plan: Gilded Loom (《金梭织阵》)

Use this file as the durable roadmap for the task. Create it before complex work and keep it current as phases change.

## Goal

Design, build and test *Gilded Loom (《金梭织阵》)*, an HTML5 action roguelite. Publish the source and release on GitHub and a playable build on itch.io.

## Next Step

All phases complete. Game is verified live on GitHub and itch.io and ready for final user handoff.

## Current Phase

Complete (All 5 Phases Done)

## Phases

### Phase 1: Creative Pitch, Spec Authoring & Workspace Setup

- [x] Verify local environment (`ENVIRONMENT.md`, Node 22, pnpm 12, Python 3.11 PIL/NumPy/SciPy, Chrome)
- [x] Preserve existing projects in `NewGame2` (`Solstice Pendulum` root & `abyssal-ping/`) by isolating new game in `C:\Users\X\Desktop\NewGame2\gilded-loom` with its own Git repo
- [x] Consult `modern-web-guidance` for modal dialogs, motion/reduced-motion, and responsive viewport sizing
- [x] Author `docs/GDD.md`, `docs/ART_AUDIO_SPEC.md`, and `docs/TECH_AND_MILESTONES.md` and commit baseline
- **Status:** complete

### Phase 2: Milestone 1 — Foundation, Art/Audio Pipeline & Playable Core Loop (QA Gate 1)

- [x] Build the core loop and asset pipeline
- [x] Run independent build, typecheck, Vitest unit/geometry tests, audio synthesis verification, and headless Chrome screenshots
- [x] Visually inspect every Milestone 1 screenshot and write `docs/QA_REVIEW_M1.md`
- [x] Resolve any blocking issues before approving Gate 1
- **Status:** complete

### Phase 3: Milestone 2 — Full Enemy Roster, 5-Act Campaign, Boss & 9 Relics (QA Gate 2)

- [x] Implement the five acts, enemies, boss and relics
- [x] Audit all 4 enemy types, The Crimson Shears 2-phase Boss, all 9 Embroidery Relics, Endless mode, and automated combat simulations
- [x] Capture and visually inspect combat, loop-cinch, string-pluck, Relic Draft, and Boss screenshots; write `docs/QA_REVIEW_M2.md`
- [x] Resolve all three review tickets before approving Gate 2
- **Status:** complete

### Phase 4: Milestone 3 — Bilingual UI, Game Feel Polish, Adaptive Audio, Release Packaging & QA Gate 3

- [x] Prepare the bilingual interface, adaptive soundtrack and release package
- [x] Audit full ZH/EN live toggle, `<dialog>` Pause/Settings, `prefers-reduced-motion`, adaptive 3-layer BGM, zero console errors, responsive viewport (`1280x720` + `960x600`), itch.io HTML5 ZIP (`base: './'`), itch cover (`630x500`), and showcase screenshots
- [x] Write `docs/QA_REVIEW_M3.md` and reject/refine until Ship-Readiness Gate passes cleanly
- **Status:** complete

### Phase 5: Publish to GitHub and itch.io

- [x] Publish `gilded-loom` and the release on GitHub. Upload the HTML5 build, cover and screenshots to itch.io
- [x] Independently verify live GitHub repository/release and itch.io publishing status
- [x] Provide links, play instructions and QA results in Chinese
- **Status:** complete

## Key Questions

1. Where should the new game live inside `C:\Users\X\Desktop\NewGame2`?
   - **Resolved:** Dedicated subdirectory `C:\Users\X\Desktop\NewGame2\gilded-loom` with its own `.git` repository, preserving both existing projects (`Solstice Pendulum` at root and `abyssal-ping/`).
2. Which engine/runtime delivers the highest visual/audio quality and frictionless itch.io + GitHub playability?
   - **Resolved:** HTML5 Web Game (Vite + TypeScript + High-DPI Canvas2D with offscreen supersampled art & persistent embroidered tapestry canvas + Web Audio API 3-layer adaptive music & physical plucked-string synthesis + Vitest + headless Chromium visual verification). Runs directly inside itch.io browser iframe with zero download friction and zero SharedArrayBuffer issues.

## Decisions Made

| Decision | Rationale |
|----------|-----------|
| Concept: **Gilded Loom (《金梭织阵》)** — Illuminated Velvet Embroidery Hoop Arena Action-Roguelite | Visually unmistakable (permanent golden botanical battle tapestry embroidered onto midnight-indigo velvet), instant 3-second dual-beat core mechanic (Loop-Cinch + Pin-and-Pluck Guzheng Strings), deep enemy/boss interplay, and naturally musical audio. |
| Review each milestone independently | Check the build against the design and acceptance criteria before starting the next milestone. |
| Native `<dialog>`, `prefers-reduced-motion`, `dvh`/`dvw`, and `clamp()` typography | Incorporates Modern Web Guidance best practices for accessible, itch.io-iframe-safe UI overlays. |

## Errors Encountered

| Error | Attempt | Resolution |
|-------|---------|------------|
| `pnpx` blocked by Windows PowerShell ExecutionPolicy | 1 | Used `pnpx.cmd` / `pnpm.cmd` per user Windows rules without modifying execution policy. |

## Notes

- Planning and review files include `task_plan.md`, `findings.md`, `progress.md`, `docs/GDD.md`, `docs/ART_AUDIO_SPEC.md`, `docs/TECH_AND_MILESTONES.md`, and `docs/QA_REVIEW_M*.md`.
- The release work covers all source code (`src/`, `index.html`, `package.json`, `vite.config.ts`, `tsconfig.json`), art/audio generators & assets (`public/`, `assets/`, `scripts/`), tests (`tests/`), `README.md`, `release/`, and `docs/DELIVERY_LOG.md`.
- Never fabricate test results or bypass CAPTCHAs; every QA approval must cite fresh command output and inspected screenshots.
