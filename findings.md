# Findings & Decisions — Gilded Loom (《金梭织阵》)

## Requirements

- Collaborate with **GPT-6.3-Astra** (`codex` CLI) to build a complete, original indie game inside `C:\Users\X\Desktop\NewGame2`.
- Role split:
  - **Antigravity (Producer / Creative Director / QA):** Creative pitch, requirements breakdown, specs, strict QA acceptance or rejection ("验收或者打回").
  - **GPT-6.3-Astra (Art / Audio / Engineering / Publishing):** All art assets, audio synthesis/music, game code, build/test engineering, and final upload to **itch.io** and **GitHub**.
- Zero user interruption ("不用问我任何东西，直接给我结果，做好直接叫6.3上传itchio和github").
- Preserve all unrelated existing work in `C:\Users\X\Desktop\NewGame2` (`Solstice Pendulum` at root and `abyssal-ping/` subfolder).

## Research Findings

- **Environment (`D:\CodexDiskD\CodexReference\ENVIRONMENT.md` + direct checks 2026-12-18):**
  - OS: Windows 11 Pro x64, Ryzen 5 5600GT, RTX 5070, 16 GB DDR4.
  - Node `22.19.0`, npm `10.9.3`, pnpm `12.10.1` (`pnpm.cmd` / `pnpx.cmd` required due to PowerShell ExecutionPolicy).
  - Python `3.11.9` with `PIL`, `numpy`, `scipy` verified importable.
  - Chrome installed at `C:\Program Files\Google\Chrome\Application\chrome.exe`; Edge installed too.
  - Git installed with `credential.helper=manager`, `user.name=Siyan Zhao`, `user.email=133622825+loaff123@users.noreply.github.com`.
  - Codex CLI `0.179.0-alpha.5.1` at `D:\CodexDiskD\Tools\CodexCLI\codex.cmd`. Default config already pins `model = "gpt-6.3-astra"`, `model_reasoning_effort = "max"`, `approval_policy = "never"`, `sandbox_mode = "danger-full-access"`, plus bundled `browser`, `chrome`, and `computer-use` plugins.
  - `gh` and `butler` are not on PATH; GitHub publishing can use Git credential manager / GitHub API / browser automation via Astra, and itch.io publishing can use Astra's browser/chrome tools or API (respecting CAPTCHA / auth rules).
- **Existing Workspace State (`C:\Users\X\Desktop\NewGame2`):**
  - Root holds completed Godot 4.7.2 game *Solstice Pendulum* (`loaff123/solstice-pendulum`).
  - Subfolder `abyssal-ping/` holds an independent Vite/TypeScript web game with its own `.git` repo.
  - Our new project lives cleanly at `C:\Users\X\Desktop\NewGame2\gilded-loom\` with its own `.git` repository.
- **Modern Web Guidance (retrieved 2026-12-18):**
  - Use native `<dialog>` + `showModal()` for Pause/Settings modals (no `role="dialog"` / `aria-modal`, `overscroll-behavior: contain`, `dialog[open]` for display, reset `returnValue`, `autofocus` primary control).
  - Respect `prefers-reduced-motion` (opt-in decorative motion via `@media (prefers-reduced-motion: no-preference)`, cap flashes <= 3/sec, offer screen-shake toggle).
  - Use `100dvw` / `100dvh`, `aspect-ratio`, and `clamp()` typography (`max <= 2.5 * min`) so itch.io iframe embeds stay crisp with zero scrollbars or clipping.

## Technical Decisions

| Decision | Rationale |
|----------|-----------|
| HTML5 Web Game (Vite + TypeScript + Canvas2D + Web Audio + Vitest) | Instant click-to-play inside itch.io browser iframe (`base: './'` static ZIP), fast 5s build/test/screenshot iteration loops with Astra, zero Windows SmartScreen/SharedArrayBuffer friction. |
| Offline-rendered/supersampled PNG sprites + runtime procedural living tapestry canvas | Combines hand-crafted museum-grade texture/sprite crispness (verifiable via Python/visual audit) with dynamic real-time embroidered battle blooms stamped permanently onto the velvet hoop. |
| Persistent Codex thread (`codex exec` + `codex exec resume <thread_id>`) | Maintains Astra's full architectural and visual memory across Milestones 1–3, QA rejection cycles, and final publishing. |

## Issues Encountered

| Issue | Resolution |
|-------|------------|
| `pnpx` PowerShell shim blocked by ExecutionPolicy | Used `pnpx.cmd` / `pnpm.cmd` directly without changing system policy. |

## Resources

- Project root: `C:\Users\X\Desktop\NewGame2\gilded-loom`
- Producer specs: `docs/GDD.md`, `docs/ART_AUDIO_SPEC.md`, `docs/TECH_AND_MILESTONES.md`
- Astra Codex Thread ID: `01a28657-c23a-76a3-b6ba-a09bbbbdaee9`

## Visual/Browser Findings

- **QA Gate 1 (2026-12-18 — APPROVED):** All 28 sprites (`m1_sprites_contact.png`) and 4 live Chrome renders (`m1_title.png`, `m1_weaving.png`, `m1_cinch_tapestry.png`, `m1_pluck_wave.png`) audited directly via `read_file`; `m1_audition.wav` directly auditioned. Zero console/layout errors across ZH/EN & `1280×720`/`960×600`. Forwarded 3 minor tickets (`M1-P1..P3`) into Milestone 2.
- **QA Gate 2 Round 1 (2026-12-18 — REJECTED / 打回):** Audited all 7 M2 PNGs, `m2_audition.wav` (3-layer adaptive music + SFX), 80/80 Vitest tests, and `loom.ts`/`relics.ts`/`waves.ts`. Art, Boss phases, Relic cards, and music are outstanding, but rejected on 3 concrete tickets (`QA2-BLOCKER-1` shotgun-pluck + uncapped chain-pluck refund exploit melting 5-Act campaign in 59s with 3 loops; `QA2-MAJOR-2` Victory title overlapping bright Peony upper petals; `QA2-MINOR-3` missing EN & `960×600` visual captures). Resumed Astra for fixes.
- **QA Gate 2 Round 2 (2026-12-18 — APPROVED):** Verified all 3 tickets resolved: 91/91 Vitest tests, 64 Chrome checks with 0 errors, seed-9 pluck spammer now defeated in Act III while mixed play wins in `127.58 s` (44 Cinches, 20 Plucks, 111 conversions), Victory Peony title gap cleanly verified (`8.74 px` / `6.31 px`), EN Relic Draft & Boss Phase 2 visually spotless.
- **QA Gate 3 (2026-12-18 — APPROVED FOR v1.0.0 RELEASE):** Independent full run passed 99/99 Vitest tests, 28/28 sprites, 76 bilingual Chrome checks (`1280×720` & `960×600`, 0 errors), and verified `release/gilded-loom-html5-v1.0.0.zip` (`3,146,585` bytes, root `index.html`, sandboxed Chrome iframe boot). Visually inspected `release/itch_cover.png` (`630×500`), all 6 `docs/screenshots/*.png`, and all M3 UI stills (`m3_title_records_en.png`, `m3_pause_dialog.png`, `m3_defeat.png`, `m3_title_960.png`, `m3_ribbon_boss.png`).
- **Phase 5 Publication Independently Verified (2026-12-18):**
  - itch.io (Play in Browser): `https://roguevariable.itch.io/gilded-loom` — HTTP 200, Public, `1280×720` fullscreen click-to-run HTML5 embed + 630×500 cover + 6 screenshots + midnight-indigo theme.
  - GitHub Repository: `https://github.com/loaff123/gilded-loom` — HTTP 200, Public.
  - GitHub Release `v1.0.0`: `https://github.com/loaff123/gilded-loom/releases/tag/v1.0.0` — HTTP 200, `gilded-loom-html5-v1.0.0.zip` (`3,146,585` bytes) verified via GitHub API.
