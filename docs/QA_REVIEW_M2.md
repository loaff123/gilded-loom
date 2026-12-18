# QA Gate 2 Review — GILDED LOOM (《金梭织阵》)

**Date:** 2026-12-18  
**Reviewer:** Antigravity (Creative Director & QA Gatekeeper)  
**Builder:** GPT-6.3-Astra (Thread `01a28657-c23a-76a3-b6ba-a09bbbbdaee9`)  
**Verdict:** **REJECTED (打回整改)** — Outstanding art, Boss mechanics, Relic visuals, and 3-layer adaptive music, but 1 high-severity gameplay balance exploit and 1 Victory UI visual overlap must be resolved before Gate 2 approval.

---

## 1. Independent Verification Summary

| Check | Result | Notes |
|---|---|---|
| `pnpm.cmd run typecheck` & `build` | **PASS** | 0 TS errors, clean 30.84 kB gzipped production bundle |
| `pnpm.cmd test` | **PASS** | 80/80 tests passed across 7 suites |
| `python -B scripts/verify_assets.py` | **PASS** | 28/28 unique PNG sprites verified |
| `pnpm.cmd run capture:qa` | **PASS** | 64 layout/scene checks passed, 0 console/page/request errors |
| Direct Audio Audition (`m2_audition.wav`) | **PASS** | Crisp snip/shatter/clink SFX + genuinely lush, seamless 3-layer 112 BPM adaptive soundtrack |
| Visual Inspection (`m2_*.png`) | **CONDITIONAL** | Combat, Snip, Shatter, Relic Draft, Boss Phase 1 & Phase 2 look extraordinary; Victory screen has Peony-behind-title contrast overlap (`QA2-MAJOR-2`) |
| Balance & Telemetry Audit (`loom.ts` + campaign run) | **FAIL** | Shotgun-pluck + uncapped chain-pluck cooldown exploit trivializes Campaign in 59s (`QA2-BLOCKER-1`) |

---

## 2. Mandatory Rejection Tickets (Must Resolve Before Gate 2 Re-Check)

### Ticket `QA2-BLOCKER-1` (High — Balance & Core Loop Integrity)
- **Observed Defect:** In `src/game/loom.ts`, every Harp String pluck fires 5 needles (8 with `koto_harmonics`) at `26 dmg` each with zero per-target diminishing returns inside a single volley (`130–208 dmg`, up to `332 dmg` on Boss Phase 2 Critical), AND `resonant_loom` chain-plucks refund `25%` Dash cooldown *per chained string* (`75%` instant cooldown reset!). Combined with `quicksilver_bobbin`, an automated input-only run cleared the entire 5-Act Campaign (including the 950 HP Boss) in **59.1 s** using **71 plucks and only 3 loops**, completely overshadowing the signature Loop-Cinch gameplay.
- **Required Fix:**
  1. **Per-Volley Same-Target Diminishing Returns:** Assign each pluck volley a `volleyId`. The first needle from a volley hitting a target (enemy or Boss) deals full damage (`22 dmg`), while subsequent needles from the *same* volley hitting the *same* target deal `45%` damage (`~10 dmg`). Spreading needles across multiple enemies still deals full `22 dmg` to each!
  2. **Cap Dash Cooldown Refund & Chain Scaling:** Cap pluck Dash cooldown refund to **at most once per Dash** (`25%` max per `dashId`, never `75%` from chain-plucks). Secondary chain-plucked strings triggered by `resonant_loom` fire `3` needles (`5` with `koto_harmonics`) at `70%` damage.
  3. **Reaffirm Cinch as King of Burst & Campaign Pacing:** Tune base Cinch damage to `56` (`+25%` per extra enemy, max `+150%`), raise Act V Boss HP from `950` → `1200` (Phase 2 split at `600`, and scale Endless mini-boss proportionally), and slightly enrich Acts II–IV wave counts (`Act II: 5 & 7`, `Act III: 6 & 8`, `Act IV: 6 & 9`) so an aggressive human/bot campaign has meaty, dramatic pacing where Loop-Cinch + Pin-Pluck work in true tandem.
  4. Update/expand Vitest balance & simulation tests to verify: (a) per-volley diminishing returns on multi-needle single-target hits, (b) Dash cooldown refund capped to once per Dash even with `resonant_loom`, (c) Boss Phase 2 split at `600 / 1200`, and (d) full seeded campaign run remains cleanly winnable while engaging BOTH loops and plucks!

### Ticket `QA2-MAJOR-2` (Medium — Victory Screen Typography Contrast & Overlap)
- **Observed Defect:** In `qa/screenshots/m2_victory.png`, the golden display title **`锦绣天成`** overlaps the bright golden upper petals of the centered `r=300` Imperial Peony stamp, reducing contrast on the middle characters (`绣 天`).
- **Required Fix:**
  1. Size and position the Campaign Victory Peony stamp slightly lower/tighter (`r=246`, `y=+28` inside the hoop) so the entire upper midnight-velvet arc stays clear behind the victory header.
  2. Add a subtle dark midnight-velvet radial scrim/vignette behind `五幕通关 · 锦绣天成` (and its English equivalent) so the gilded calligraphy reads with effortless high contrast in both ZH and EN.

### Ticket `QA2-MINOR-3` (Low — Bilingual & Compact-Viewport Visual Evidence)
- **Observed Gap:** Gate 2 screenshots verified Chinese `1280×720` visually; English and `960×600` were layout-asserted in code only.
- **Required Fix:** Extend `scripts/capture_qa.mjs` to also save `qa/screenshots/m2_relic_draft_en.png`, `qa/screenshots/m2_boss_phase2_en.png`, and `qa/screenshots/m2_victory_960.png` so Producer can visually verify English typography and compact itch.io iframe fit before Gate 2 sign-off.

---

## 3. What Already Passed with Flying Colors (Preserve!)
- All 3 Gate 1 polish tickets (`M1-P1` modal `<h1>` + unclipped focus, `M1-P2` stationary cursor dash, `M1-P3` clean left-wing Relics & right-wing Boss HUD) are verified fixed and look spotless.
- Shear Moth crimson scissor sightline + curling broken-thread halves + `断丝` bar are extraordinarily expressive.
- Thimble Warden armor shatter (`78` + `化弹为丝 +4`), Relic Draft tarot cards, Boss Phase 1 Scissor Corridor, Boss Phase 2 Split Twin Blades + crimson tether, and the 3-layer 112 BPM adaptive music are all approved as-is.

---

## 4. Round 2 Re-Inspection (2026-12-18) — **APPROVED**

All three rejection tickets were independently verified resolved:
- **`QA2-BLOCKER-1` (Verified Resolved):** Per-volley same-target diminishing returns (`22` first hit / `9.9` repeat), once-per-dash cooldown refund cap (`25%` max), `70%` secondary chain volleys (`3`/`5` needles), strengthened Cinch (`56` base, `+25%` per extra target up to `+150%`), enriched Acts II–IV waves (`5/7`, `6/8`, `6/9`), and `1,200 HP` Crimson Shears Boss (split at `600`). Seed-9 pluck-spam bot now dies in Act III; mixed-strategy replay clears in `127.58 s` with `44 Cinches`, `20 Plucks`, and `111 Bullet Conversions`.
- **`QA2-MAJOR-2` (Verified Resolved):** Visually inspected revised `qa/screenshots/m2_victory.png` and `m2_victory_960.png`. Imperial Peony repositioned cleanly (`y=+28`, `r=246`) with midnight scrim behind `五幕通关 · 锦绣天成`; measured heading clearance `8.74 px` (`1280×720` ZH) / `6.31 px` (`960×600` ZH) / `26.13 px` (`1280×720` EN). Zero overlap, crisp gold contrast.
- **`QA2-MINOR-3` (Verified Resolved):** Visually inspected `m2_relic_draft_en.png`, `m2_boss_phase2_en.png`, and `m2_victory_960.png`. Zero clipping, clean typography across ZH & EN and compact `960×600`.
- **Full Independent Suite:** `tsc --noEmit` PASS, `vite build` PASS (`31.12 kB` gzip), `vitest` **91/91 PASS**, `verify_assets.py` **28/28 PASS**, `capture:qa` **64/64 checks PASS** with 0 console/page/request/layout errors.

**Final Gate 2 Verdict:** **APPROVED — Cleared for Milestone 3.**
