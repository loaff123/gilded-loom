# Art & Audio Direction Spec — GILDED LOOM (《金梭织阵》)

**Aesthetic Pillar:** *Illuminated Midnight-Velvet & Gold-Leaf Embroidery (夜绒金绣 · 景泰蓝织艺)*  
**Owner:** GPT-6.3-Astra (produces ALL art assets, canvas shaders/rendering, audio synthesis, and verification diagnostics)  
**Reviewer:** Antigravity (visually inspects rendered screenshots and audits audio output at every QA gate)

---

## 1. Color Palette & Visual Hierarchy

Every color has a strict gameplay readability role so high-action scenes stay instantaneously scannable:

| Role | Hex Palette | Usage |
|---|---|---|
| **Deep Fabric Ground** | `#0E1324` (outer rim) → `#162038` (center glow), subtle twill `#1D2946` | Midnight-indigo linen-velvet embroidery cloth; calm dark low-frequency canvas so glowing threads pop effortlessly. |
| **Embroidery Hoop Frame** | Warm walnut `#4A2E1B` / `#6E4629`, burnished brass `#D8A84E` / `#F3D382`, cast shadow `#070A14` | Outer circular frame, engraved millimeter/stitch notches, top brass tightening screw clasp. |
| **Player & Golden Silk** | Pure gold `#F7C948`, sunlit silk core `#FFF3C4`, warm amber glow `#E08E2B` | Shuttle body, live weaving silk thread, magnetic snap halo, harmonic needles, cinch filigree flash. |
| **Pinned Harp Strings** | Luminous champagne-jade `#7CE8C8` → `#FFE58F` shimmer | Immediately distinguishes *pinned pluckable Harp Strings* from *live weaving gold thread*! |
| **Permanent Battle Tapestry** | Muted antique gold `#B88F3E` at `16%–26%` opacity + subtle teal/rose silk accents | Stamped onto persistent offscreen fabric canvas after Grand Loops — rich visual storytelling that NEVER competes with live bullets or threats! |
| **Hostile / Danger / Snip** | Vermilion crimson `#F0445B`, hot coral `#FF7A8A`, sharp silver steel `#DCE6F5` | Shear Moth scissor blades, snip telegraph sightlines, Boss Crimson Shears, damage flashes. |
| **Enemy Projectiles** | High-contrast luminous orchid-magenta `#E86BFF` with bright `#FFF0FF` core | Instantly distinguishable from golden player needles and dark velvet floor! |
| **Armor / Thimble Brass** | Antique bronze `#C48F44` with emerald eye `#43E59C` (cracked glow `#FFAE42`) | Thimble Warden carapace; visibly fractures with glowing golden seams when cinched! |

---

## 2. Procedural & Supersampled Art Pipeline

GPT-6.3-Astra MUST build a clean, reproducible art pipeline (either pre-generated high-DPI PNG sprite atlas / individual sprites via Python Pillow/NumPy stored in `public/assets/sprites/` AND/OR crisp 2× supersampled offscreen canvas sprites with deterministic asset verification) covering EVERY visual asset below:

### Required Craft-Grade Visual Assets (No crude raw `arc()`/`fillRect()` placeholder shapes!)
1. **Woven Midnight-Velvet Fabric Tile (`512×512` seamless):** Authentic woven linen cross-hatch fibers, subtle silk nap variation, and soft warm studio lamp vignette.
2. **Embroidery Hoop Frame & Top Brass Clasp (`1024×1024` or high-DPI layered render):** Beveled hardwood ring grain, inner brass inlay, stitched degree ticks, realistic top tension bolt & split brass brackets, and soft inner drop shadow onto the fabric.
3. **Player — The Golden Shuttle (`128×128` supersampled):** Pointed tapered lacquered-gold weaving shuttle with beveled brass ribs, glowing spinning ivory-gold silk bobbin in the center eye, subtle animated silk streamer tail, and distinct dash afterimage silhouette.
4. **Brass Anchor Pins (`64×64`):** Ornate pearl-and-brass dressmaker pinheads with subtle specular glint and fabric dimple shadow.
5. **Burr Beetle (`128×128`):** Sculpted crimson-felt oval carapace with hand-stitched cream X-stitches along the dorsal seam, tiny articulated brass mandibles & legs, subtle warm rim highlight.
6. **Shear Moth (`160×160`):** Sweeping twin metallic silver scissor-blade wings that physically scissor-flap, velvet thorax with gold-thread stripes, glowing crimson pin-eyes.
7. **Spool Weaver (`160×160`):** Turned walnut-and-brass bobbin spool body wound tightly with glowing violet silk thread, 6 slender articulated needle-legs with tiny eyelets.
8. **Thimble Warden (`160×160`):** Heavy dimpled brass sewing thimble armor dome (visible honeycomb dimple pattern + metallic specular band + glowing emerald eye slit), plus a distinct **Cracked/Shattered** visual state with glowing molten-gold fracture lines!
9. **Boss — The Crimson Shears (`256×256` multi-part articulated sprites):** Separate left blade, right blade (with baroque gilded finger-bow rings and specular steel edges), jeweled brass pivot core, and orbiting Spool Sentinels so the Boss physically opens, snaps shut, and splits cleanly in Phase 2!
10. **9 Bespoke Embroidery Relic Medallions (`128×128` each):** Distinct circular gilded cloisonné-and-stitch emblems (NOT generic emojis!) for all 9 relics: Double Stitch, Gilded Barbs, Resonant Loom, Silk Magnet, Quicksilver Bobbin, Crimson Velvet, Brocade Nova, Koto Harmonics, Sovereign Thread.
11. **Permanent Tapestry Botanical Stamps (4 distinct stitched motifs):** Embroidered Lotus Blossom, Ginkgo Fan, Star-Chrysanthemum, and Grand Imperial Peony (for Boss defeat) rendered as multi-stroke satin-stitch / French-knot embroidery patterns onto the persistent fabric layer!
12. **Storefront Assets (Milestone 3):**
    - `release/itch_cover.png` (`630×500` exact): Crisp, eye-catching itch.io cover showcasing the velvet embroidery hoop, glowing golden shuttle weaving a floral loop, Crimson Shears silhouette, and crisp bilingual title badge (**GILDED LOOM / 金梭织阵**).
    - `docs/screenshots/` (5–6 crisp `1280×720` live gameplay screenshots captured directly from the running game).

---

## 3. Tactile VFX & Motion Standards

- **Braided Silk Thread Rendering:** Dual-pass rendering — soft warm golden outer bloom (`shadowBlur` or layered additive stroke) + crisp braided core with alternating light-gold stitch dashes so the thread visibly reads as **woven silk**, not a flat yellow polyline!
- **Harp String Vibration:** Real transverse standing-wave deformation `y(u, t) = A * exp(-5.5 * t) * sin(pi * u) * cos(38 * t)` sampled across 18 segments along the string, plus glowing spark dust emitted along the curve on pluck.
- **Cinch Implosion:** When a loop closes, fill interior with semi-transparent stitched cross-hatch gold wash, rapidly lerp polygon vertices toward centroid over `210 ms`, emit radial stitch sparks & floating score/combo calligraphy, and stamp the permanent embroidery motif on Grand Brocade!
- **Reduced Motion Compliance:**
  - Respect both OS `prefers-reduced-motion: reduce` AND in-game Settings toggle.
  - Under reduced motion: cap screen shake to `0`, disable hit-stop camera jolt, soften flash opacity, and keep all transitions gentle (`<= 3` luminance flashes/second globally even in full-motion mode per WCAG 2.3.1).

---

## 4. Audio Design & Adaptive 3-Layer Music (Web Audio API)

Zero silent games! Everything MUST be synthesized cleanly via Web Audio API (zero external broken URLs, zero copyright risk, instant unlock on first pointer/key gesture, zero clipping/NaN samples) AND verified via deterministic offline synthesis tests + WAV sample export diagnostics!

### Sound Effects Palette (D-Pentatonic / D-Lydian Acoustic Craft)
| Event | Acoustic Synthesis Design |
|---|---|
| **Pin Drop (Start Weave)** | Crisp metallic brass tap (`1480 Hz` + `2960 Hz` short damped ping + tiny fabric thud). |
| **Weaving Glide (Looping)** | Subtle band-passed silk-on-linen friction whisper (`1800–3200 Hz`) whose gain & filter center gently rise with Shuttle speed & thread tension; cleanly silenced when idle or paused. |
| **Magnetic Snap Ready** | Soft crystalline harmonic bell twinkle (`A5` shimmer) signaling the loop is ready to close. |
| **Loop Cinch (Standard & Grand)** | Lush multi-voice **Guzheng / Harp Glissando** (`D4 → F#4 → A4 → D5 → E5`, plus shimmering `A5` + warm temple-brass bell overtone on Grand Brocade) layered with a crisp silk-pull swoosh! |
| **Pin Harp String** | Warm wooden loom latch + faint string tautness *zing*. |
| **Pluck Harp String** | Physical **Karplus-Strong plucked string** (or harmonic FM-plucked koto voice) pitched inversely to string length across `D4–A5` pentatonic scale + sparkling needle-whir transient! |
| **Shuttle Dash** | Silky airy whoosh (swept band-pass noise) + gentle golden chime accent. |
| **Shear Moth Telegraph & Snip** | Crisp high-Q metallic scissor scrape (`3200 → 5400 Hz`) on lock-on; razor *SHING-SNAP!* + detuned broken-string twang on snip. |
| **Thimble Armor Clink vs Shatter** | Dull brass *clank* when needles deflect; resonant bronze crack + golden chime when a Cinch shatters the armor! |
| **Enemy Defeat / Bullet Convert** | Tiny cascading glass-bead / silk-chime notes ascending the pentatonic scale with Combo Resonance! |
| **Player Hit** | Low damped fabric rip + warm cello thump (never harsh ear-piercing buzz). |
| **Relic Pick / Act Clear / Boss Defeat** | Celebratory ascending silk-harp arpeggio & grand imperial brass-and-guzheng fanfare! |

### Adaptive 3-Layer Procedural Music (`112 BPM`, D-Pentatonic / Dorian)
All three layers run on a single locked lookahead Web Audio scheduler (zero drift!):
1. **Layer 1 — Velvet Loom Pulse (Always active in Title & Gameplay):** Warm muted wooden-loom rhythmic pulse + gentle plucked bassostinato (`D2–A2–B2–G2`) with subtle low-pass warmth on Title/Pause.
2. **Layer 2 — Gilded Guzheng Arpeggios (Fades in smoothly during active combat / Resonance `>= ×2`):** Expressive pentatonic plucked harp/guzheng phrases that breathe with combo momentum.
3. **Layer 3 — Sovereign Tension (Fades in during Act IV climax, Boss Act V, or high Endless waves):** Expressive bowed cello/erhu harmonic swell + crisp brass-thimble percussion accents driving urgency!

### Audio Verification Requirement
- Master Compressor/Limiter on the destination bus (`DynamicsCompressorNode`) to guarantee zero digital clipping (`peak <= 0.95`).
- Separate GainNodes for **Master**, **Music**, and **SFX**, wired live to Settings sliders and Mute button (`M` or HUD icon), persisted in `localStorage`.
- Provide an automated offline audio diagnostic script/test (`scripts/verify_audio.ts` or Vitest test using deterministic buffer rendering) confirming non-zero RMS energy, peak `< 0.98`, zero NaN/Infinity samples across key SFX & music stems!
