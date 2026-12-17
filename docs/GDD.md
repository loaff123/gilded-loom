# Game Design Document — GILDED LOOM (《金梭织阵》)

**Version:** 1.0  
**Creative Director / Producer:** Antigravity  
**Art, Audio & Engineering Lead:** GPT-6.3-Astra  
**Genre:** 2D Top-Down Tactical Action-Roguelite / Silk-Weaving Arena Battler  
**Platform:** HTML5 Web (Play-in-Browser on itch.io, GitHub Pages & Local Desktop Browser)  
**Target Session Length:** 6–10 minutes for the 5-Act Campaign + Endless Loom score-chase mode  
**Languages:** 简体中文 (default) + English (instant live toggle via `L` or HUD/Settings)

---

## 1. High Concept & Core Hook

> **Weave glowing golden silk across a midnight-velvet embroidery hoop: close loops to cinch enemies and bullets into gilded floral bursts, or pin taut silk strings and dash through them to pluck piercing guzheng needle volleys.**
>
> **在深夜天鹅绒绣绷上飞梭织金：成环收针绞杀群敌并化弹幕为锦绣金花，或松手定弦、飞梭拨弦激射五声音阶金针浪潮。**

### Why This Stands Out
1. **Unmistakable Visual Signature:** The battlefield is a living circular embroidery hoop lined with woven midnight-indigo velvet and framed by a warm engraved wooden-brass tension ring. Every Grand Loop you cinch **permanently embroiders a golden botanical motif** (lotus, ginkgo, chrysanthemum, rosette) onto the fabric floor—so by Act V, the arena has become a bespoke museum tapestry authored by your own combat choreography.
2. **Two Interlocking Beats, Zero Bloat:** One hold/release button (`LMB` / `J`) + one dash button (`Space` / `Shift` / `RMB`) drive two deeply synergistic actions:
   - **Loop & Cinch (成环收针):** Close your silk path around enemies and bullets to shear everything inside, crack armored shells, convert enemy projectiles into golden silk, and build Resonance.
   - **Pin & Pluck (定弦拨弦):** Release a stretched line to anchor a taut **Harp String** between two brass pins; Dash across any anchored string to **pluck** it physically and musically, launching a directional volley of piercing harmonic needles!
3. **High-Tension Counterplay:** Ordinary enemies do not clumsily snap your silk, keeping weaving joyful and fluid—only **Shear Moths** and **The Crimson Shears Boss** telegraph sharp silver scissor lunges aimed directly at your open thread, turning every greedy mega-loop into an electrifying chicken-game.

---

## 2. Arena & Controls

### Arena Geometry
- **Circular Embroidery Hoop:** Logical center `(0, 0)`, playable fabric radius `R = 390` logical units, fitted cleanly inside a `1280×720` logical canvas (with responsive scaling to `960×600` and itch.io iframes while preserving aspect and sharp DPR rendering).
- **Subtle Spatial Reference:** Faint stitched golden-thread concentric guide rings at `0.35R`, `0.68R`, and `0.93R`, plus 12 tiny stitched compass ticks around the inner rim and a decorative brass tension screw clasp at the top (`12 o'clock`) of the wooden-brass outer hoop.
- **Boundary Behavior:** Smooth circular containment for Shuttle and enemies (never stuck in corners); projectiles dissipate into silk embers on hitting the brass rim.

### Controls (Dual Mouse+Keyboard AND Pure-Keyboard Friendly)
| Action | Primary Input | Alternate Input | Feel / Notes |
|---|---|---|---|
| Move Shuttle | `WASD` | Arrow Keys | Top speed `325 u/s`, responsive acceleration `2600 u/s²`, crisp drag `1850 u/s²`. |
| Weave Silk Thread | Hold `LMB` | Hold `J` or `Z` | Plants glowing Brass Start Pin & trails taut golden thread behind Shuttle. |
| Cinch Loop | Cross own trail OR enter Start Pin magnetic snap ring while weaving | Release `LMB` inside extended snap ring (`56 u`) | Automatic instant cinch! Triggers hit-stop, gold fill contraction, AoE damage & bullet conversion. |
| Pin Harp String | Release `LMB` without closing (straight span `>= 90 u`) | Release `J` / `Z` | Anchors a taut glowing Harp String between two Brass Pins (`max 3` active, `4.8 s` lifetime, `2` pluck charges). |
| Shuttle Dash & Pluck | `Space` | `Shift`, `RMB`, `K`, `X` | `160 u` burst over `0.15 s`, `0.21 s` i-frames, `0.85 s` cooldown. Dashing across any Harp String **PLUCKS** it! |
| Draft Relic | Click card | `1` / `2` / `3` | Active only during inter-Act Relic Draft overlay. |
| Pause / Settings | `Esc` | `P` | Opens native `<dialog>` modal; pauses sim & ducks music. |
| Quick Toggle Language | `L` | HUD / Pause toggle | Live-switches all text between 简体中文 and English with zero state loss. |

---

## 3. Core Mechanics & Exact Tuning

### 3.1 Silk Thread Weaving & Loop Closure
- **Thread Spool Capacity:** Base max length `1200 u` (displayed cleanly as a radial/bar silk spool gauge). Moving while holding Weave appends vertices every `16 u`.
- **Self-Intersection Detection:** When appending vertex `P[n]`, test segment `(P[n-1], P[n])` against every non-adjacent earlier segment `(P[i], P[i+1])` for `0 <= i <= n - 4`. On first intersection `X`, form closed simple polygon `[X, P[i+1], ..., P[n-1]]`.
- **Magnetic Start-Pin Snap:** Once vertex count `>= 6` and path length `>= 115 u`:
  - Entering `36 u` of `P[0]` automatically closes the loop `[P[0], P[1], ..., P[n-1]]`.
  - Entering `56 u` lights up a pulsing white-gold halo around `P[0]` so releasing Weave inside `56 u` also completes the loop cleanly!
- **Auto-Close on Spool Full:** If thread reaches `100%` max length and Shuttle is within `95 u` of `P[0]`, auto-close; otherwise cleanly pin a Harp String from start to current position (never feels like a wasted punishment).
- **Minimum Valid Loop Area:** `>= 1800 u²` (calculated by exact shoelace formula). Sub-threshold loops gently unravel with a soft puff and zero cooldown penalty.

### 3.2 Cinch Resolution (收针绞杀)
- **Enclosure Test:** An entity at `(x, y)` with collision radius `r` is considered enclosed if:
  1. `(x, y)` is strictly inside the polygon (ray-casting / winding test), **OR**
  2. Its center is within `r * 0.50` of any polygon edge (generous forgiving boundary!).
- **Damage Formula:**
  - Base Cinch Damage = `52`
  - Multi-Target Escalation: `+22%` per additional enemy caught in the same loop (up to `+132%` for 7+ enemies).
  - Compact Craft Bonus: Loops with area `<= 28,000 u²` (tight skillful lassos) gain `+15%` precision bonus.
  - Armor Piercing: Cinch **ALWAYS pierces/shatters** Thimble Warden's brass armor and bypasses directional shields.
- **Bullet Conversion (化弹为丝):** Every enemy projectile enclosed in the cinched loop is immediately erased and converted into a glittering Golden Silk Spark:
  - Restores `10%` Dash cooldown per converted bullet (capped at instant refresh),
  - Awards `+15 × Resonance` bonus score per bullet,
  - Counts toward Grand Brocade threshold (`5+` bullets converted OR `3+` enemies hit OR boss/kill finish!).
- **Grand Brocade (锦绣连爆):**
  - Triggers richer pentatonic guzheng glissando, `60 ms` hit-stop (scaled down/off cleanly under reduced motion), golden floating calligraphy banner (`锦绣 ×3` / `BROCADE ×3`), `+2` Resonance surge, and stamps a permanent gilded embroidered floral motif at the loop's centroid on the persistent **Tapestry Canvas**!

### 3.3 Harp Strings & Resonant Pluck (定弦拨弦)
- **Pinning:** Releasing Weave without closing when `dist(P[0], P[end]) >= 90 u` snaps a taut Harp String between those two endpoints with twin brass pins.
- **Capacity & Lifetime:** Max `3` active strings simultaneously (oldest fades smoothly if a 4th is placed). Lifetime `4.8 s` base (`7.2 s` with Koto Harmonics). Each string holds `2` pluck charges.
- **Pluck Detection:** During Shuttle Dash, test the Shuttle's frame-to-frame movement segment `(prevPos, currPos)` for intersection with each active Harp String `(A, B)` (with `0.12 s` per-string re-trigger lockout so one dash plucks each crossed string cleanly once).
- **Pluck Effect:**
  - String animates with transverse damped harmonic oscillation (`amp = 18 u`, decays over `0.55 s`).
  - Pitch selected from a D-pentatonic scale (`D4, E4, F#4, A4, B4, D5, E5, F#5, A5`) inversely mapped to string length!
  - Fires a fan of `5` piercing **Harmonic Golden Needles** (`26 dmg` each, speed `790 u/s`, range `560 u`, angular spread `±22°`) perpendicular to the string along the Shuttle's dash-cross side, with subtle aim-magnetism (`±10°`) toward the nearest hostile in that hemisphere.
  - Plucking a string refunds `25%` of Dash cooldown so skilled players can chain dash → pluck → dash → pluck rhythmically!

### 3.4 Thread Snip Risk-Reward (断丝危机)
- Only **Shear Moths** and **The Crimson Shears Boss** can snip an active open weaving thread.
- Telegraph: When a Shear Moth locks onto a segment of your live thread, a crimson-silver dashed scissor sightline + metallic glint chimes `0.55 s` before it lunges across the thread.
- Counterplay: Close the loop before impact, release to turn the thread into an armored Harp String & pluck-snipe the Moth, or Dash away.
- On Snip: Live open thread severs with dramatic metallic *SHING!* + curling broken gold strands, triggering a short `0.45 s` spool-jam (no unfair HP penalty from the snip alone; body collision still deals 1 Silk Petal damage).

### 3.5 Health, Resonance & Scoring
- **Health:** `5` **Silk Petals** (max expandable to `6` via Crimson Velvet bonus or overheal shield). Taking damage grants `1.0 s` invulnerability frames + gentle radial pushback + crimson stitch vignette pulse.
- **Resonance Multiplier:** Starts at `×1`, climbs up to `×8` on consecutive Cinches/Plucks, decays smoothly after `4.8 s` without scoring a hit. Higher Resonance enriches Layer 2 of the adaptive soundtrack!
- **Persistence (`localStorage`):** Best Campaign Score, Best Act Reached, Fastest Campaign Victory Time, Best Endless Wave/Score, Selected Language (`zh` / `en`), Audio Volumes (Master / Music / SFX), Reduced Motion / Screen Shake preference.

---

## 4. Enemy Roster & Boss Design

### Standard Enemies (4 Distinct Tactical Archetypes)
1. **Burr Beetle (绒刺甲虫)** — *HP: 52 (1 Cinch) | Speed: 95 u/s | Radius: 18 u*
   - *Visual:* Deep crimson felt shell stitched with cream cross-stitches and stubby brass legs.
   - *Behavior:* Steady pack pursuit with gentle flanking offset; leaves faint disappearing stitch tracks. Teaches multi-enemy looping immediately.
2. **Shear Moth (剪羽蛾)** — *HP: 76 (1 amplified Cinch or 1 Cinch + 1 Pluck) | Speed: 125 u/s (lunge 440 u/s) | Radius: 20 u*
   - *Visual:* Burnished silver scissor-shaped wings with obsidian velvet body and glowing ruby eye-pins.
   - *Behavior:* Orbits at medium distance; when player weaves an open thread longer than `140 u`, locks onto the midpoint, telegraphs `0.55 s` with crimson sightline, and lunges to **SNIP** the thread! Stunned for `0.65 s` after missing a lunge.
3. **Spool Weaver (线轴蜘蛛)** — *HP: 96 | Speed: 68 u/s | Radius: 22 u*
   - *Visual:* Rotating antique mahogany-and-brass wooden spool body wrapped in luminous violet thread, 6 needle-legs.
   - *Behavior:* Keeps mid-outer ring spacing; fires rhythmic bursts of `4` glowing violet Pin-Needles (`185 u/s`) in curved arcs. High-value loop target because enclosing its bullets turns danger into golden Dash fuel!
4. **Thimble Warden (顶针守卫)** — *HP: 145 | Speed: 62 u/s | Radius: 26 u*
   - *Visual:* Heavy dimpled antique-brass sewing thimble carapace with glowing emerald eye slit and heavy golden trim.
   - *Behavior:* **Brass Carapace** reduces external Pluck Needle damage by `75%` (distinct metallic *clink!* sparks). **MUST be cinched inside a Golden Loop** to shatter its shell (`SHATTERED` state for `4.0 s` taking `1.5×` damage from everything!). Periodically slams a short telegraphed brass shock-ring (`95 u` radius) when close.

### Act V Boss: **THE CRIMSON SHEARS (绯红剪皇 · Sovereign Tailor)**
- **Total HP:** `950` (Phase 1: `950 → 475`, Phase 2 at `<= 50%` HP with dramatic transition cinch-wave!)
- **Visual:** A monumental articulated gilded pair of baroque tailor's shears (`68 u` footprint) with crimson-lacquered finger rings, razor silver-gold blades that physically open and snap shut, and a glowing jewel pivot heart!
- **Phase 1 — *Royal Pattern (御剪裁锦)*:**
  1. **Scissor Corridor:** Opens blades wide with a `0.75 s` twin golden-crimson telegraph corridor, then snaps shut and surges forward across the hoop (snips any open thread in path!). Vulnerable pause (`1.1 s`) after charge.
  2. **Bobbin Orbit:** Summons 3 orbiting Spool Pins that fire slow radial violet pin-wheels (ripe for bullet-converting Cinch loops!).
  3. **Tailor's Snip:** Briefly summons 2 Shear Moths if fewer than 2 adds are alive.
- **Phase 2 (`<= 50% HP`) — *Unraveling Frenzy (断丝狂潮)*:**
  - The Sovereign Shears **unhinges its brass pivot** — splitting into **Two Twin Dancing Blades** tethered by a crackling crimson seam, while the exposed **Jeweled Pivot Core** drifts between them!
  - Enclosing **either blade + the core** (or chaining a **Pluck volley** straight through the exposed crimson tether) deals `1.6×` **Critical Unravel** damage and briefly staggers both blades!
  - Defeating The Crimson Shears erupts into a **Grand Imperial Peony & Phoenix-Feather Golden Tapestry** permanently embroidered across the center of the velvet hoop!

---

## 5. Campaign Structure & 9 Embroidery Relics

### 5-Act Campaign (五幕锦绣)
- **Act I — 初针 · First Stitch:** 2 waves (Wave 1: 3 Burr Beetles + gentle diegetic loop/pluck visual cue that auto-clears once performed; Wave 2: 6 Burr Beetles). Clear → Relic Draft #1.
- **Act II — 银剪 · Silver Blades:** 2 waves introducing Shear Moths + Burr Beetle packs. Clear → Relic Draft #2.
- **Act III — 荆轴 · Briar Spools:** 2 waves introducing Spool Weavers + Shear Moths (bullet-conversion showcase). Clear → Relic Draft #3.
- **Act IV — 铜盾 · Brass Bastion:** 2 waves introducing Thimble Wardens + mixed Spool/Moth formations. Clear → Relic Draft #4.
- **Act V — 绯红剪皇 · The Crimson Shears:** Grand Boss Arena encounter! Defeat → Victory Screen (with tapestry keepsake snapshot, run stats, Campaign Replay, and **Enter Endless Loom** button!).

### Endless Loom Mode (无尽织梦)
- Selectable directly from Title Screen (secondary button) OR from Victory Screen!
- Escalating infinite waves with wave modifiers, Relic Draft every 2 waves, Mini-Shears Boss every 5th wave, and persistent High Score + Best Wave tracking.

### 9 Embroidery Relics (9 种织法遗物 — Draft 1 of 3 between Acts)
| # | ID | 中文名 | English Name | Mechanical Effect (Exact & Testable) |
|---|---|---|---|---|
| 1 | `double_stitch` | 双面绣 | Double Stitch | Closing a loop stamps a glowing echo polygon that cinches a second time `0.45 s` later for `55%` damage. |
| 2 | `gilded_barbs` | 金芒丝 | Gilded Barbs | Live weaving thread scorches enemies crossing it (`14 dmg/s` + `35%` slow). |
| 3 | `resonant_loom` | 共鸣织机 | Resonant Loom | Plucking a Harp String automatically chain-plucks all other active Harp Strings within `280 u`! |
| 4 | `silk_magnet` | 引丝磁针 | Silk Magnet | Loop magnetic snap radius `+60%` (`58 u` / `90 u` release) and cinched loops vacuum nearby bullets within `+45 u` outside the rim. |
| 5 | `quicksilver_bobbin` | 水银梭芯 | Quicksilver Bobbin | Dash cooldown `-35%` (`0.55 s`) and every Dash automatically leaves a short `140 u` Harp String behind you! |
| 6 | `crimson_velvet` | 绯绒汲灵 | Crimson Velvet | Every Grand Brocade loop (`3+` enemies or `5+` bullets) restores `+1` Silk Petal (or grants `+1` temporary Gilded Ward shield up to 2 if at full HP). |
| 7 | `brocade_nova` | 云锦绽放 | Brocade Nova | Enemies slain inside a Cinch explode into `6` radial piercing golden needles (`22 dmg` each). |
| 8 | `koto_harmonics` | 古筝泛音 | Koto Harmonics | Plucked Harp Strings fire `+3` extra needles (`8` total) with stronger homing and last `7.2 s` (`+50%` duration) with `3` pluck charges. |
| 9 | `sovereign_thread` | 帝王金线 | Sovereign Thread | Max thread length `+45%` (`1740 u`), and Cinch damage gains up to `+75%` bonus scaling with enclosed area and combo Resonance! |

---

## 6. UI, Accessibility & Polish Mandates

- **Title Screen:** Renders the live glowing Midnight-Velvet Embroidery Hoop gently breathing in the background (with slow ambient silk motes & a decorative stitched crest), bold gilded typography (`金梭织阵` / `GILDED LOOM`), clear primary CTA (`开始织阵 / Play Campaign`), secondary CTA (`无尽织梦 / Endless Loom`), quick Language toggle (`中文 / EN`), Settings button, and Best Score / Best Time badge when records exist. Zero text walls!
- **Minimal Diegetic Combat HUD:**
  - Top-Left: 5 luminous Silk Petal HP pips + Shield halo + Act/Wave badge (`第一幕 · 初针 1/2`).
  - Top-Center: Boss Health Bar (only during Act V / Boss wave) OR slender subtle Resonance Streak indicator (`共鸣 ×4`).
  - Top-Right: Score + compact icon buttons for Pause (`Esc`), Mute, and Language (`L`).
  - Bottom-Center (outside the hoop rim!): Slender Silk Spool gauge + compact Dash / Active Harp Strings pip bar (never overlaps gameplay!).
  - Bottom-Left (subtle): Active Relic miniature medallion icons with crisp hover tooltips.
- **Native `<dialog>` Pause & Settings Modal:** Complies strictly with Modern Web Guidance (`showModal()`, no redundant `role="dialog"` / `aria-modal`, `overscroll-behavior: contain`, keyboard `Esc` close, Master/Music/SFX sliders, Language toggle, Reduced Motion / Screen Shake toggle, Resume / Restart / Return to Title).
- **Zero-Overflow Bilingual Guarantee:** Every UI string fits cleanly in BOTH `简体中文` and `English` at both `1280×720` and `960×600` viewports with zero truncation, zero overlap, and zero scrollbars.
