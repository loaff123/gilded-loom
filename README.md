# Gilded Loom · 金梭织阵

**Circle a swarm and cinch it into a flower. Leave the thread open and play it like a harp.**

**绕敌成环，收针成花。留一根弦，冲刺拨响。**

**[Play in your browser · 在线试玩](https://roguevariable.itch.io/gilded-loom)** · [Local play · 本地游玩](#play) · [Controls · 操作](#controls) · [Gallery · 画廊](#gallery) · [HTML5 ZIP](release/gilded-loom-html5-v1.0.0.zip) · [Cover · 封面](release/itch_cover.png)

![The Golden Shuttle above the campaign and Endless Loom buttons · 金梭织阵主画面](docs/screenshots/01_title.png)

## One shuttle, two moves · 一梭两用

Your shuttle trails gold across midnight velvet. When a Shear Moth sights your thread, finish the loop before it dives or pin a string and dash back through it.

在靛蓝丝绒绣绷上，金梭走过的地方会留下一道金线。等剪羽蛾瞄准丝线时，你可以赶在它扑来之前收针，也可以松手定弦，转身冲刺反击。

| How it works | 玩法 |
| --- | --- |
| **Loop-Cinch**　Cross your thread or return to the pin. The loop strikes foes and converts shots into silk. A finishing blow or Grand Brocade leaves a bloom on your tapestry. | **成环收针**　交叉金线或绕回起点，绞击圈内敌人，把飞针化为丝线。击杀或大收针会在绣面留下花纹。 |
| **Pin-Pluck**　Release a long strand to pin it, then dash across it to fire a fan of needles. Shorter strings play higher notes. | **定弦拨弦**　拉开距离后松手定弦。冲刺穿弦，射出一扇金针。弦越短，音越高。 |
| **Five acts**　Pick one of three medallions after each of the first four acts. Build a combination from nine Embroidery Relics and defeat the Crimson Shears to stitch the Imperial Peony. | **五幕战役**　前四幕结束后各选一件遗物，九种织法任你搭配。击败绯红剪皇，让牡丹在绣面绽放。 |
| **Endless Loom**　Choose a relic every two waves and face a smaller pair of Shears every fifth wave. | **无尽织梦**　每两波选一次遗物，每五波迎战小剪皇。 |
| **Adaptive music**　Three layers share a 112 BPM pulse. Guzheng arpeggios, bowed strings and brass percussion join the loom beat as combat intensifies. | **三层配乐**　织机律动、古筝琶音、弓弦与铜击随战况渐入，共用每分钟 112 拍的节奏。 |

<a id="controls"></a>

## Controls · 操作

| Action · 动作 | Mouse and keyboard · 键鼠 | Keyboard only · 纯键盘 |
| --- | --- | --- |
| Move · 移动 | WASD / ↑ ↓ ← → | WASD / ↑ ↓ ← → |
| Hold to weave, release to pin · 按住织线，松开定弦 | Left mouse · 鼠标左键 | J / Z |
| Dash · 冲刺 | Right mouse · 鼠标右键 | Space / Shift / K / X |
| Draft a relic · 择一遗物 | Click a card · 点击卡片 | 1 / 2 / 3 |
| Pause and settings · 暂停与设置 | Top right · 右上角 | Esc / P |
| Change language · 切换语言 | EN / 中 | L |
| Mute · 静音 | Speaker · 扬声器 | M |

**First stitch**　Hold the weave button, circle a beetle and release when the pin glows. To try a pluck, pin a horizontal string, move below it and dash upward. You dash in the direction you’re moving. At rest, the shuttle aims at the cursor if it’s over the canvas. Otherwise it follows its nose.

**第一针**　按住织线键，绕过甲虫再回到发光的起针处松手。想试拨弦时，先留一根横弦，走到弦下再向上冲刺。移动时按行进方向冲刺，静止时优先朝向绣绷内的指针，否则沿梭头方向。

**Reduced motion** disables shake, hit-stop and menu transitions. The game also follows your system motion preference. When browser storage is available, it remembers settings, best campaign score and fastest clear time, and Endless score and wave records.

设置中的「减少动态效果」可关闭震屏、顿帧与界面过渡。游戏也遵循系统的减少动态效果偏好。浏览器允许本地存储时，会记住设置、战役最高分与最快通关时间，以及无尽模式的最高分与最高波次。

<a id="gallery"></a>

## Gallery · 绣面拾景

| Grand Brocade · 成环收针 | Harmonic needles · 定弦拨弦 |
| --- | --- |
| ![Five projectiles turn to silk · 化弹为丝](docs/screenshots/02_cinch_tapestry.png) | ![A dash sets the string vibrating · 冲刺穿弦](docs/screenshots/03_pluck_wave.png) |
| **Act IV, the moth takes aim · 第四幕** | **Relic draft · 择一遗物** |
| ![Shear Moth, Spool Weaver and Thimble Wardens · 剪羽蛾瞄准金线](docs/screenshots/04_combat_enemies.png) | ![Three cloisonné medallions · 三枚珐琅遗物](docs/screenshots/05_relic_draft.png) |

**Act V, the Crimson Shears · 第五幕，绯红剪皇**

![Twin blades split around the exposed pivot · 双刃与宝石轴心](docs/screenshots/06_boss_battle.png)

<a id="play"></a>

## Local play · 本地游玩

The Windows source build was tested with Node.js 22.19 and pnpm 12. For the first run, open PowerShell in the project folder and run the commands below. After that, double-click `play.bat`.

Windows 源码版使用 Node.js 22.19 和 pnpm 12 验证。首次运行请在项目目录打开 PowerShell，执行以下命令。以后可直接双击 `play.bat`。

```powershell
pnpm.cmd install --frozen-lockfile
.\play.bat
```

The launcher builds the game if `dist/index.html` is missing, starts a local server and opens the default browser. Keep the window open and press Ctrl+C to stop. Rebuild after source changes or use the development server.

启动器在缺少 `dist/index.html` 时自动构建，在本机启动服务并打开默认浏览器。保持窗口开启，按 Ctrl+C 停止。修改源码后请重新构建或使用开发服务器。

## Development and verification · 开发与验证

| Command · 命令 | Purpose · 用途 |
| --- | --- |
| `pnpm.cmd run dev` | Start Vite with live updates · 开发服务器 |
| `pnpm.cmd run typecheck` | Run strict TypeScript checks · 严格类型检查 |
| `pnpm.cmd test` | Run combat, campaign, audio, motion and language tests · 战斗、战役、音频、动态效果与双语测试 |
| `pnpm.cmd run generate:cover` | Render a 630×500 cover from the game art · 从游戏原画生成 630×500 封面 |
| `python -B scripts/verify_assets.py` | Verify all 28 sprites · 检查 28 张精灵图 |
| `pnpm.cmd run build` | Build into `dist/` · 生成生产版 |
| `pnpm.cmd run capture:qa` | After building, audit both languages and regenerate the gallery and QA stills · 构建后运行，检查双语布局并生成截图 |
| `pnpm.cmd run package:release` | Rebuild, ZIP, extract and boot the game in Chrome · 重建、压缩、解压并启动验证 |

Capture and packaging use installed Chrome. Set `CHROME_PATH` to use a custom executable. Packaging uses the Python 3.11 standard library. Art tools also use Pillow and NumPy. The cover uses Windows KaiTi and Times New Roman Bold. All game assets and fonts ship locally.

截图与打包使用已安装的 Chrome，可用 `CHROME_PATH` 指定路径。打包使用 Python 3.11 标准库。美术工具另需 Pillow 与 NumPy，封面使用 Windows 楷体和 Times New Roman Bold。游戏运行时无需下载素材或字体。

**[HTML5 ZIP · 网页版压缩包](release/gilded-loom-html5-v1.0.0.zip)**

Extract `gilded-loom-html5-v1.0.0.zip` and serve the root directory over HTTP. The archive has a root-level `index.html` and relative asset URLs for hosting under a subpath. The recommended viewport is 1280×720.

解压 `gilded-loom-html5-v1.0.0.zip` 后，通过 HTTP 服务打开根目录的 `index.html`。资源使用相对路径，支持子路径托管。建议使用 1280×720 画框。

## Co-created by · 联合创作

- **Antigravity** — Creative direction, design, specifications and quality reviews · 创意指导、设计、规格与质量验收
- **GPT-6.3-Astra** — Art pipeline, audio synthesis and engineering · 美术流程、音频合成与工程实现
