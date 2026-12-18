# Task Plan: Gilded Loom (《金梭织阵》) — Antigravity × GPT-6.3-Astra Collaboration

Use this file as the durable roadmap for the task. Create it before complex work and keep it current as phases change.

## Goal

Collaborate with GPT-6.3-Astra (`codex exec -m gpt-6.3-astra`, persistent thread inside `C:\Users\X\Desktop\NewGame2\gilded-loom`) to design, build, iteratively QA-audit/reject/refine, and publish a high-craft HTML5 action roguelite (*Gilded Loom / 《金梭织阵》*) to GitHub and itch.io without interrupting the user.

## Next Step

Commit approved Milestone 2 baseline, then resume GPT-6.3-Astra persistent thread `01a28657-c23a-76a3-b6ba-a09bbbbdaee9` for Milestone 3 (final polish, bilingual parity, itch.io cover `630×500`, curated showcase screenshots, verified itch.io HTML5 ZIP, `play.bat`, and bilingual `README.md`).

## Current Phase

Phase 4

## Phases

### Phase 1: Creative Pitch, Spec Authoring & Workspace Setup

- [x] Verify local environment (`ENVIRONMENT.md`, Node 22, pnpm 12, Python 3.11 PIL/NumPy/SciPy, Chrome, Codex CLI `0.179.0-alpha.5.1` with `gpt-6.3-astra`)
- [x] Preserve existing projects in `NewGame2` (`Solstice Pendulum` root & `abyssal-ping/`) by isolating new game in `C:\Users\X\Desktop\NewGame2\gilded-loom` with its own Git repo
- [x] Consult `modern-web-guidance` for modal dialogs, motion/reduced-motion, and responsive viewport sizing
- [x] Author `docs/GDD.md`, `docs/ART_AUDIO_SPEC.md`, and `docs/TECH_AND_MILESTONES.md` and commit baseline
- **Status:** complete

### Phase 2: Milestone 1 — Foundation, Art/Audio Pipeline & Playable Core Loop (Astra Build + QA Gate 1)

- [x] Launch persistent GPT-6.3-Astra session in `gilded-loom` for Milestone 1
- [x] Run independent build, typecheck, Vitest unit/geometry tests, audio synthesis verification, and headless Chrome screenshots
- [x] Visually inspect every Milestone 1 screenshot via `read_file` and write `docs/QA_REVIEW_M1.md`
- [x] Approve Gate 1 or reject ("打回") and resume Astra until all Gate 1 criteria pass
- **Status:** complete

### Phase 3: Milestone 2 — Full Enemy Roster, 5-Act Campaign, Boss & 9 Relics (Astra Build + QA Gate 2)

- [x] Resume persistent GPT-6.3-Astra session for Milestone 2
- [x] Audit all 4 enemy types, The Crimson Shears 2-phase Boss, all 9 Embroidery Relics, Endless mode, and automated combat simulations
- [x] Capture and visually inspect combat, loop-cinch, string-pluck, Relic Draft, and Boss screenshots; write `docs/QA_REVIEW_M2.md`
- [x] Approve Gate 2 or reject ("打回") and resume Astra until all Gate 2 criteria pass
- **Status:** complete

### Phase 4: Milestone 3 — Bilingual UI, Game Feel Polish, Adaptive Audio, Release Packaging & QA Gate 3

- [ ] Resume persistent GPT-6.3-Astra session for Milestone 3
- [ ] Audit full ZH/EN live toggle, `<dialog>` Pause/Settings, `prefers-reduced-motion`, adaptive 3-layer BGM, zero console errors, responsive viewport (`1280x720` + `960x600`), itch.io HTML5 ZIP (`base: './'`), itch cover (`630x500`), and showcase screenshots
- [ ] Write `docs/QA_REVIEW_M3.md` and reject/refine until Ship-Readiness Gate passes cleanly
- **Status:** in_progress

### Phase 5: Publish via GPT-6.3-Astra to GitHub and itch.io & Final Delivery

- [ ] Instruct GPT-6.3-Astra to create/push GitHub repo (`gilded-loom`), create GitHub Release + Pages (if applicable), and upload/publish playable HTML5 build + cover + screenshots to itch.io
- [ ] Independently verify live GitHub repository/release and itch.io publishing status
- [ ] Deliver concise structured Chinese summary to user with links, play instructions, and QA collaboration audit trail
- **Status:** pending

## Key Questions

1. Where should the new game live inside `C:\Users\X\Desktop\NewGame2`?
   - **Resolved:** Dedicated subdirectory `C:\Users\X\Desktop\NewGame2\gilded-loom` with its own `.git` repository, preserving both existing projects (`Solstice Pendulum` at root and `abyssal-ping/`).
2. Which engine/runtime delivers the highest visual/audio quality and frictionless itch.io + GitHub playability?
   - **Resolved:** HTML5 Web Game (Vite + TypeScript + High-DPI Canvas2D with offscreen supersampled art & persistent embroidered tapestry canvas + Web Audio API 3-layer adaptive music & physical plucked-string synthesis + Vitest + headless Chromium visual verification). Runs directly inside itch.io browser iframe with zero download friction and zero SharedArrayBuffer issues.
3. How should GPT-6.3-Astra be invoked and resumed?
   - **Resolved:** `codex exec -C "C:\Users\X\Desktop\NewGame2\gilded-loom" -m gpt-6.3-astra --json ...` captures the `thread_id`; subsequent milestones, QA rejections, and publishing instructions use `codex exec resume <THREAD_ID> ...` to preserve full codebase/art/engineering context.

## Decisions Made

| Decision | Rationale |
|----------|-----------|
| Concept: **Gilded Loom (《金梭织阵》)** — Illuminated Velvet Embroidery Hoop Arena Action-Roguelite | Visually unmistakable (permanent golden botanical battle tapestry embroidered onto midnight-indigo velvet), instant 3-second dual-beat core mechanic (Loop-Cinch + Pin-and-Pluck Guzheng Strings), deep enemy/boss interplay, and naturally musical audio. |
| Strict Producer vs. Builder separation | Obeys user mandate verbatim: Antigravity owns concept, specs, QA audits, acceptance/rejection; GPT-6.3-Astra owns all art, audio, code, build engineering, and GitHub/itch.io upload. |
| Native `<dialog>`, `prefers-reduced-motion`, `dvh`/`dvw`, and `clamp()` typography | Incorporates Modern Web Guidance best practices for accessible, itch.io-iframe-safe UI overlays. |

## Errors Encountered

| Error | Attempt | Resolution |
|-------|---------|------------|
| `pnpx` blocked by Windows PowerShell ExecutionPolicy | 1 | Used `pnpx.cmd` / `pnpm.cmd` per user Windows rules without modifying execution policy. |

## Notes

- Producer owns `task_plan.md`, `findings.md`, `progress.md`, `docs/GDD.md`, `docs/ART_AUDIO_SPEC.md`, `docs/TECH_AND_MILESTONES.md`, and `docs/QA_REVIEW_M*.md`.
- GPT-6.3-Astra owns all source code (`src/`, `index.html`, `package.json`, `vite.config.ts`, `tsconfig.json`), art/audio generators & assets (`public/`, `assets/`, `scripts/`), tests (`tests/`), `README.md`, `release/`, and `docs/DELIVERY_LOG.md`.
- Never fabricate test results or bypass CAPTCHAs; every QA approval must cite fresh command output and inspected screenshots.
