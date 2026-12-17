# Engineering Architecture, Milestones & QA Gate Spec — GILDED LOOM (《金梭织阵》)

**Project Root:** `C:\Users\X\Desktop\NewGame2\gilded-loom`  
**Producer / QA Owner:** Antigravity  
**Art, Audio, Code & Publishing Owner:** GPT-6.3-Astra  

---

## 1. Tech Stack & Project Structure

- **Runtime:** Vite 6+ + TypeScript (strict mode) + HTML5 High-DPI Canvas2D + Web Audio API + Modern Semantic HTML/CSS (`<dialog>`, `clamp()`, `100dvh`/`100dvw`, `prefers-reduced-motion`).
- **Package Manager:** `pnpm` (`pnpm.cmd` on Windows PowerShell).
- **Testing & Visual Verification:**
  - `vitest` for fast deterministic unit, geometry, combat simulation, relic, progression, localization, and audio synthesis tests.
  - Headless Chrome / Playwright visual verification harness (`scripts/capture_qa.mjs` or `scripts/qa_capture.ts`) that launches the built app on a local Vite preview/static server, drives real game states (via a clean debug/QA hook `window.__GILDED_LOOM_QA__` exposed ONLY for deterministic screenshot staging & state inspection—never affecting normal play!), asserts **0 console errors & 0 uncaught page errors**, checks viewport bounds / zero overflow at both `1280×720` and `960×600`, and captures high-resolution PNG screenshots to `qa/screenshots/`.
- **itch.io Build Compatibility:**
  - `vite.config.ts` MUST set `base: './'` so `dist/index.html` works identically inside itch.io HTML5 iframe sandboxes, GitHub Pages subpaths, and local static servers.
  - Zero external CDN fonts/scripts/assets required at runtime (100% self-contained offline bundle!). Use rich local CJK + Serif font stacks (`"Noto Serif SC", "Songti SC", "STSong", "Microsoft YaHei", Georgia, serif` for display; `"Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif` for crisp UI).
  - Package `release/gilded-loom-html5-v1.0.0.zip` containing `index.html` directly at ZIP root (standard itch.io HTML5 format!) + include `play.bat` in repo root for easy local desktop launch.

### Clean Modular Architecture
```text
gilded-loom/
├── docs/
│   ├── GDD.md                  # Producer owned
│   ├── ART_AUDIO_SPEC.md       # Producer owned
│   ├── TECH_AND_MILESTONES.md  # Producer owned
│   ├── DELIVERY_LOG.md         # Astra owned (updated per milestone)
│   ├── QA_REVIEW_M1..M3.md     # Producer owned (accept / reject logs)
│   └── screenshots/            # Final showcase screenshots for README & itch.io
├── scripts/
│   ├── generate_assets.py      # Reproducible supersampled art + itch cover generator (Pillow/NumPy)
│   ├── verify_assets.py        # Verifies sprite integrity, dimensions, alpha, non-blank bounds
│   ├── capture_qa.mjs          # Automated Chromium screenshot + console-error + layout QA script
│   └── package_release.mjs     # Builds dist/, creates itch.io HTML5 ZIP & verifies ZIP root
├── public/
│   └── assets/sprites/         # Generated supersampled PNG art assets (loaded cleanly at boot)
├── src/
│   ├── main.ts                 # Bootstrap, canvas DPR management, modal/UI binding
│   ├── i18n/                   # Complete ZH/EN dictionary + live locale switcher
│   ├── core/                   # Fixed-timestep loop, seeded RNG, vector/polygon/segment geometry
│   ├── game/                   # Simulation state, shuttle, silk thread, harp strings, enemies, boss, relics, waves, scoring
│   ├── render/                 # Velvet fabric, persistent tapestry canvas, hoop frame, sprite renderer, braided silk, VFX
│   ├── audio/                  # Web Audio engine, Karplus-Strong pluck, guzheng glissando, SFX, 3-layer adaptive BGM
│   ├── ui/                     # HUD controller, native <dialog> Pause/Settings, Relic Draft cards, Victory/Defeat
│   └── styles/                 # Modern responsive CSS (`100dvh`, `clamp()`, `dialog:modal`, `prefers-reduced-motion`)
├── tests/                      # Vitest deterministic suites (geometry, combat, boss, relics, i18n, audio, save)
├── release/                    # Packaged `gilded-loom-html5-v1.0.0.zip` + `itch_cover.png`
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── play.bat
└── README.md
```

---

## 2. Modern Web Guidance Compliance Checklist (Audited at Gate 3)

1. **Native `<dialog>` Modals:** Pause/Settings modal uses `<dialog>` opened via `showModal()`, NEVER sets redundant `role="dialog"` or `aria-modal`, scopes flex/grid layout to `dialog[open]`, sets `overscroll-behavior: contain` on both `dialog:modal` and `dialog::backdrop` (with `overflow: hidden` on `::backdrop`), puts `autofocus` on the safe primary button (`Resume`), and resets `dialog.returnValue = ''` on close.
2. **Motion & Accessibility:** Decorative CSS animations opt in via `@media (prefers-reduced-motion: no-preference)` or gently adjust inside `@media (prefers-reduced-motion: reduce)`; in-game canvas reads `matchMedia('(prefers-reduced-motion: reduce)')` + user Settings toggle; zero rapid flashing (`<= 3/s`).
3. **Responsive Viewport & Typography:** Root viewport uses `100dvw` / `100dvh` (with `100vw`/`100vh` fallback), no unwanted page scrollbars, fluid `clamp()` typography (`max <= 2.5 * min`) so browser zoom & `960×600` itch.io iframes remain spotless.

---

## 3. Milestones & Strict QA Gate Criteria

**Collaboration Protocol:**
- GPT-6.3-Astra executes each Milestone inside `C:\Users\X\Desktop\NewGame2\gilded-loom`, runs its own checks, updates `docs/DELIVERY_LOG.md`, and reports back.
- Antigravity independently runs builds, tests, audio diagnostics, and Chromium screenshot captures, inspects EVERY PNG screenshot with `read_file`, and writes `docs/QA_REVIEW_M*.md` with either **APPROVED** or **REJECTED (打回)** + concrete numbered defects that Astra MUST fix before advancing!

### Milestone 1: Foundation, Art/Audio Pipeline & Playable Core Loop
**Astra Deliverables:**
1. Project scaffolding (`package.json`, `vite.config.ts` with `base: './'`, `tsconfig.json`, Vitest, `index.html`, responsive layout).
2. Reproducible art generator (`scripts/generate_assets.py`) + verification (`scripts/verify_assets.py`) generating supersampled PNG sprites for: velvet tile, brass hoop clasp/frame accents, Golden Shuttle, Brass Pins, Burr Beetle, Shear Moth, Spool Weaver, Thimble Warden, Boss parts (blades + pivot), and all 9 Relic medallions (`public/assets/sprites/`).
3. Core simulation (`src/core/`, `src/game/`): Shuttle movement (`WASD`/Arrows), Silk Thread weaving (`LMB`/`J`), exact segment self-intersection + magnetic Start-Pin snap closure, Cinch AoE damage + bullet conversion, Pin Harp String (`LMB` release), Shuttle Dash (`Space`/`Shift`/`RMB`) + Resonant Pluck with harmonic needle fan & damped string oscillation, Burr Beetles + practice spawner, persistent **Tapestry Canvas** stamping embroidered botanical motifs on Grand Loops.
4. Web Audio core (`src/audio/`): Pin drop, weaving glide, magnetic snap, guzheng cinch glissando, physical plucked-string harmonic note (length-pitched!), dash whoosh, plus Layer 1 ambient loom beat + automated offline audio diagnostic test!
5. Automated Vitest suite for geometry (polygon intersection, point-in-polygon, shoelace area, Harp String intersection), cinch & pluck mechanics, and audio buffer sanity + `scripts/capture_qa.mjs` capturing live Chromium screenshots (Title preview, Active Weaving, Mid-Cinch with embroidered tapestry, Harp String Pluck wave).

**QA Gate 1 Acceptance Criteria:**
- `pnpm.cmd run typecheck`, `pnpm.cmd run build`, `pnpm.cmd test`, and `python scripts/verify_assets.py` ALL pass with 0 errors.
- Visual inspection of generated sprites AND live Chromium screenshots confirms museum-grade midnight-velvet & gold aesthetic, readable braided silk, clear Harp String vs live thread contrast, visible embroidered floor flowers, and zero layout clipping or console errors.

### Milestone 2: Full Enemy Roster, 5-Act Campaign, Boss & All 9 Relics
**Astra Deliverables:**
1. All 4 enemy archetypes fully implemented with distinct silhouettes, animations, telegraphs, and counterplay: **Burr Beetle**, **Shear Moth** (telegraphed thread-snip lunge + spool-jam), **Spool Weaver** (curved violet pin-needle bursts), **Thimble Warden** (75% needle armor shattered by Cinch + brass slam telegraph).
2. Act V Boss **The Crimson Shears (绯红剪皇)** with articulated opening/closing scissor blades, Phase 1 (*Scissor Corridor*, *Bobbin Orbit*, *Tailor's Snip*) and Phase 2 at `<= 50% HP` (*Split Twin Blades + Exposed Pivot Core* + Imperial Peony victory tapestry).
3. Full **5-Act Campaign** pacing + **Endless Loom** mode + inter-Act **Relic Draft (1-of-3)** implementing ALL **9 Embroidery Relics** with observable visual/mechanical effects and unit tests covering every single relic!
4. Full 3-layer adaptive Web Audio music (Layer 1 Velvet Loom, Layer 2 Guzheng Resonance, Layer 3 Sovereign Boss Tension) + all enemy/boss/relic/armor-clink/snip SFX.
5. Expanded Vitest suite covering all 4 enemies, thread snip, armor shatter, Boss Phase 1→2 transition & kill, all 9 relics, Campaign progression to Victory, Endless scaling + Chromium QA capture covering Shear Moth snip telegraph, Spool bullet conversion, Thimble Warden shatter, Relic Draft overlay, and Boss Phase 1 & Phase 2!

**QA Gate 2 Acceptance Criteria:**
- Zero console/page errors; all unit + simulation tests pass cleanly.
- Visual audit confirms distinct, crisp silhouettes for all 4 enemies & articulated Boss, readable enemy telegraphs & bullets, clear Relic Draft cards with bespoke cloisonné medallions, and balanced visual contrast without clutter.

### Milestone 3: Bilingual UI, Game Feel Polish, Modern Web Compliance & Release Packaging
**Astra Deliverables:**
1. Complete **简体中文 (default) ↔ English** localization with instant live toggle (`L` + HUD/Settings button) across Title, Diegetic Act I onboarding cue, HUD, floating callouts, Boss nameplate, all 9 Relic names/descriptions, Pause/Settings `<dialog>`, Victory (with tapestry keepsake summary), and Defeat screens — 100% key parity verified by test!
2. Modern Web Guidance compliant `<dialog>` Pause & Settings modal (Master/Music/SFX sliders, Mute, Language, Reduced Motion / Screen Shake toggle, Resume / Restart / Title), `localStorage` persistence of settings & records, responsive layout verified at BOTH `1280×720` and `960×600`.
3. Game-feel juice pass: hit-stop, subtle directional micro-shake (toggleable), floating damage/brocade calligraphy, silk-mote attraction trails, smooth screen transitions, Title screen animated velvet hoop backdrop, and clean `play.bat` launcher.
4. Storefront & Release packaging:
   - `release/itch_cover.png` (`630×500` exact) — visually stunning cover art.
   - `docs/screenshots/` (5–6 curated `1280×720` screenshots: Title ZH, Core Loop-Cinch, String Pluck / Bullet Convert, Relic Draft, Boss Battle, Victory Tapestry).
   - `release/gilded-loom-html5-v1.0.0.zip` verified via `scripts/package_release.mjs` (`index.html` at ZIP root, relative `./` assets only, clean extraction test).
   - Bilingual `README.md` with controls, features, screenshots, and local build/play instructions.

**QA Gate 3 (Ship-Readiness) Criteria:**
- Clean `pnpm.cmd run typecheck`, `pnpm.cmd run build`, `pnpm.cmd test`, asset verification, ZIP verification, and live Chromium audit at BOTH `1280×720` and `960×600` with **0 console errors, 0 page errors, 0 broken assets, 0 overflow/clipping**.
- Direct Producer visual inspection of all UI states (ZH & EN), Boss climax, Victory screen, and `release/itch_cover.png`.

### Phase 5: Publishing via GPT-6.3-Astra (GitHub + itch.io)
Once QA Gate 3 is **APPROVED**, Antigravity instructs GPT-6.3-Astra to:
1. Ensure clean Git commits on `main`, create public GitHub repository `gilded-loom` under the authenticated GitHub account (`loaff123`), push `main`, enable GitHub Pages (optional bonus if clean) and create GitHub Release `v1.0.0` attaching `release/gilded-loom-html5-v1.0.0.zip`.
2. Upload & publish **Gilded Loom (《金梭织阵》)** to **itch.io** as an HTML5 play-in-browser game (`release/gilded-loom-html5-v1.0.0.zip`, viewport `1280×720` with fullscreen button enabled, `release/itch_cover.png`, showcase screenshots, bilingual description, Public/Published visibility) using Astra's available tools/browser session — strictly respecting authentication and never bypassing CAPTCHAs or anti-bot challenges (if a human CAPTCHA/login wall blocks completion, report the exact status honestly without bypassing).
