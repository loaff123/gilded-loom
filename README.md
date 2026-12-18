# Gilded Loom

**English** · [简体中文](README.zh-CN.md)

**Circle a swarm and cinch it into a flower. Leave the thread open and play it like a harp.**

**[Play in your browser](https://roguevariable.itch.io/gilded-loom)** · [Local play](#play) · [Controls](#controls) · [Gallery](#gallery) · [HTML5 ZIP](release/gilded-loom-html5-v1.0.0.zip) · [Cover](release/itch_cover.png)

![The Golden Shuttle above the campaign and Endless Loom buttons](docs/screenshots/01_title.png)

## One shuttle, two moves

Your shuttle trails gold across midnight velvet. When a Shear Moth sights your thread, finish the loop before it dives or pin a string and dash back through it.

| Feature | How it works |
| --- | --- |
| **Loop-Cinch** | Cross your thread or return to the pin. The loop strikes foes and converts shots into silk. A finishing blow or Grand Brocade leaves a bloom on your tapestry. |
| **Pin-Pluck** | Release a long strand to pin it, then dash across it to fire a fan of needles. Shorter strings play higher notes. |
| **Five acts** | Pick one of three medallions after each of the first four acts. Build a combination from nine Embroidery Relics and defeat the Crimson Shears to stitch the Imperial Peony. |
| **Endless Loom** | Choose a relic every two waves and face a smaller pair of Shears every fifth wave. |
| **Adaptive music** | Three layers share a 112 BPM pulse. Guzheng arpeggios, bowed strings and brass percussion join the loom beat as combat intensifies. |

<a id="controls"></a>

## Controls

| Action | Mouse and keyboard | Keyboard only |
| --- | --- | --- |
| Move | WASD / ↑ ↓ ← → | WASD / ↑ ↓ ← → |
| Hold to weave, release to pin | Left mouse | J / Z |
| Dash | Right mouse | Space / Shift / K / X |
| Draft a relic | Click a card | 1 / 2 / 3 |
| Pause and settings | Top right | Esc / P |
| Change language | EN / 中 | L |
| Mute | Speaker | M |

**First stitch** Hold the weave button, circle a beetle and release when the pin glows. To try a pluck, pin a horizontal string, move below it and dash upward. You dash in the direction you’re moving. At rest, the shuttle aims at the cursor if it’s over the canvas. Otherwise it follows its nose.

**Reduced motion** disables shake, hit-stop and menu transitions. The game also follows your system motion preference. When browser storage is available, it remembers settings, best campaign score and fastest clear time, and Endless score and wave records.

<a id="gallery"></a>

## Gallery

| Grand Brocade | Harmonic needles |
| --- | --- |
| ![Five projectiles turn to silk](docs/screenshots/02_cinch_tapestry.png) | ![A dash sets the string vibrating](docs/screenshots/03_pluck_wave.png) |
| **Act IV, the moth takes aim** | **Relic draft** |
| ![Shear Moth, Spool Weaver and Thimble Wardens](docs/screenshots/04_combat_enemies.png) | ![Three cloisonné medallions](docs/screenshots/05_relic_draft.png) |

**Act V, the Crimson Shears**

![Twin blades split around the exposed pivot](docs/screenshots/06_boss_battle.png)

<a id="play"></a>

## Local play

The Windows source build was tested with Node.js 22.19 and pnpm 12. For the first run, open PowerShell in the project folder and run the commands below. After that, double-click `play.bat`.

```powershell
pnpm.cmd install --frozen-lockfile
.\play.bat
```

The launcher builds the game if `dist/index.html` is missing, starts a local server and opens the default browser. Keep the window open and press Ctrl+C to stop. Rebuild after source changes or use the development server.

## Development and verification

| Command | Purpose |
| --- | --- |
| `pnpm.cmd run dev` | Start Vite with live updates |
| `pnpm.cmd run typecheck` | Run strict TypeScript checks |
| `pnpm.cmd test` | Run combat, campaign, audio, motion and language tests |
| `pnpm.cmd run generate:cover` | Render a 630×500 cover from the game art |
| `python -B scripts/verify_assets.py` | Verify all 28 sprites |
| `pnpm.cmd run build` | Build into `dist/` |
| `pnpm.cmd run capture:qa` | After building, audit both languages and regenerate the gallery and QA stills |
| `pnpm.cmd run package:release` | Rebuild, ZIP, extract and boot the game in Chrome |

Capture and packaging use installed Chrome. Set `CHROME_PATH` to use a custom executable. Packaging uses the Python 3.11 standard library. Art tools also use Pillow and NumPy. The cover uses Windows KaiTi and Times New Roman Bold. All game assets and fonts ship locally.

**[HTML5 ZIP](release/gilded-loom-html5-v1.0.0.zip)**

Extract `gilded-loom-html5-v1.0.0.zip` and serve the root directory over HTTP. The archive has a root-level `index.html` and relative asset URLs for hosting under a subpath. The recommended viewport is 1280×720.

## Co-created by

- **Antigravity** — Creative direction, design, specifications and quality reviews
- **GPT-6.3-Astra** — Art pipeline, audio synthesis and engineering
