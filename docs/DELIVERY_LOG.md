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
