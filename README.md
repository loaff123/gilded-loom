# 金梭织阵 · GILDED LOOM

**绕敌成环，收针成花。留一根弦，冲刺拨响。**

**Circle a swarm and cinch it into a flower. Leave the thread open and play it like a harp.**

![金梭织阵主画面 · The Golden Shuttle above the campaign and Endless Loom buttons](docs/screenshots/01_title.png)

[开始游玩 · Local play](#play) · [操作 · Controls](#controls) · [画廊 · Gallery](#gallery) · [HTML5 ZIP](release/gilded-loom-html5-v1.0.0.zip) · [封面 · Cover](release/itch_cover.png)

## 一梭两用 · One shuttle, two moves

在靛蓝丝绒绣绷上，金梭走过的地方会留下一道金线。等剪羽蛾瞄准丝线时，你可以赶在它扑来之前收针，也可以松手定弦，转身冲刺反击。

Your shuttle trails gold across midnight velvet. When a Shear Moth sights your thread, finish the loop before it dives or pin a string and dash back through it.

| 玩法 | How it works |
| --- | --- |
| **成环收针**　交叉金线或绕回起点，绞击圈内敌人，把飞针化为丝线。击杀或大收针会在绣面留下花纹。 | **Loop-Cinch**　Cross your thread or return to the pin. The loop strikes foes and converts shots into silk. A finishing blow or Grand Brocade leaves a bloom on your tapestry. |
| **定弦拨弦**　拉开距离后松手定弦。冲刺穿弦，射出一扇金针。弦越短，音越高。 | **Pin-Pluck**　Release a long strand, then dash across it to fire a fan of needles. Shorter strings play higher notes. |
| **五幕战役**　前四幕结束后各选一件遗物，九种织法任你搭配。击败绯红剪皇，让牡丹在绣面绽放。 | **Five acts**　Pick one of three medallions after each of the first four acts. Build a combination from nine Embroidery Relics and defeat the Crimson Shears to stitch the Imperial Peony. |
| **无尽织梦**　每两波选一次遗物，每五波迎战小剪皇。 | **Endless Loom**　Draft every two waves and face a smaller pair of Shears every fifth wave. |
| **三层配乐**　织机律动、古筝琶音、弓弦与铜击随战况渐入，共用每分钟 112 拍的节奏。 | **Adaptive music**　Three layers share a 112 BPM pulse. Guzheng arpeggios, bowed strings and brass percussion join the loom beat as combat intensifies. |

<a id="controls"></a>

## 操作 · Controls

| 动作 · Action | 键鼠 · Mouse + keyboard | 纯键盘 · Keyboard only |
| --- | --- | --- |
| 移动 · Move | WASD / ↑ ↓ ← → | WASD / ↑ ↓ ← → |
| 按住织线，松开定弦 · Hold to weave, release to pin | 鼠标左键 · Left mouse | J / Z |
| 冲刺 · Dash | 鼠标右键 · Right mouse | Space / Shift / K / X |
| 择一遗物 · Draft | 点击卡片 · Click a card | 1 / 2 / 3 |
| 暂停与设置 · Pause and settings | 右上角 · Top right | Esc / P |
| 切换语言 · Change language | EN / 中 | L |
| 静音 · Mute | 扬声器 · Speaker | M |

**第一针**　按住织线键，绕过甲虫再回到发光的起针处松手。想试拨弦时，先留一根横弦，走到弦下再向上冲刺。移动时按行进方向冲刺，静止时优先朝向绣绷内的指针，否则沿梭头方向。

**First stitch**　Hold weave, circle a beetle and release when the pin glows. To try a pluck, pin a horizontal string, move below it and dash upward. Movement sets dash direction. At rest the shuttle aims toward the cursor over the canvas, or follows its nose with keyboard alone.

设置中的「减少动态效果」可关闭震屏、顿帧与界面过渡。游戏也遵循系统的减少动态效果偏好。浏览器允许本地存储时，会记住设置、战役最高分与最快通关时间，以及无尽模式的最高分与最高波次。

**Reduced motion** disables shake, hit-stop and menu transitions. The game also follows your system motion preference. When browser storage is available, it remembers settings, best campaign score and clear time, and Endless score and wave records.

<a id="gallery"></a>

## 绣面拾景 · Gallery

| 成环收针 · Grand Brocade | 定弦拨弦 · Harmonic needles |
| --- | --- |
| ![化弹为丝 · Five projectiles turn to silk](docs/screenshots/02_cinch_tapestry.png) | ![冲刺穿弦 · A dash sets the string vibrating](docs/screenshots/03_pluck_wave.png) |
| **第四幕 · The moth takes aim** | **择一遗物 · Relic draft** |
| ![剪羽蛾瞄准金线 · Shear Moth, Spool Weaver and Thimble Wardens](docs/screenshots/04_combat_enemies.png) | ![三枚珐琅遗物 · Three cloisonné medallions](docs/screenshots/05_relic_draft.png) |

**第五幕 · The Crimson Shears**

![双刃与宝石轴心 · Twin blades split around the exposed pivot](docs/screenshots/06_boss_battle.png)

<a id="play"></a>

## 本地游玩 · Local play

Windows 源码版使用 Node.js 22.19 和 pnpm 12 验证。首次运行请在项目目录打开 PowerShell，执行以下命令。以后可直接双击 `play.bat`。

The Windows source build was tested with Node.js 22.19 and pnpm 12. For the first run, open PowerShell in the project folder and run the commands below. After that, double-click `play.bat`.

```powershell
pnpm.cmd install --frozen-lockfile
.\play.bat
```

启动器在缺少 `dist/index.html` 时自动构建，在本机启动服务并打开默认浏览器。保持窗口开启，按 Ctrl+C 停止。修改源码后请重新构建或使用开发服务器。

The launcher builds a missing `dist/index.html`, starts a loopback server and opens the default browser. Keep the window open and press Ctrl+C to stop. Rebuild after source changes or use the development server.

## 开发与验证 · Development and verification

| 命令 · Command | 用途 · Purpose |
| --- | --- |
| `pnpm.cmd run dev` | 开发服务器 · Start Vite with live updates |
| `pnpm.cmd run typecheck` | 严格类型检查 · Check strict TypeScript |
| `pnpm.cmd test` | 战斗、战役、音频、动态效果与双语测试 · Run simulation, audio, motion and language tests |
| `pnpm.cmd run generate:cover` | 从游戏原画生成 630×500 封面 · Render the storefront cover from the game art |
| `python -B scripts/verify_assets.py` | 检查 28 张精灵图 · Verify all 28 sprites |
| `pnpm.cmd run build` | 生成生产版 · Build into `dist/` |
| `pnpm.cmd run capture:qa` | 构建后运行，检查双语布局并生成截图 · After building, audit both languages and regenerate the gallery and QA stills |
| `pnpm.cmd run package:release` | 重建、压缩、解压并启动验证 · Rebuild, ZIP, extract and boot the game in Chrome |

截图与打包使用已安装的 Chrome，可用 `CHROME_PATH` 指定路径。打包使用 Python 3.11 标准库。美术工具另需 Pillow 与 NumPy，封面使用 Windows 楷体和 Times New Roman Bold。游戏运行时无需下载素材或字体。

Capture and packaging use installed Chrome, with `CHROME_PATH` available for a custom executable. Packaging uses the Python 3.11 standard library. Art tools also use Pillow and NumPy. The cover uses Windows KaiTi and Times New Roman Bold. All game assets ship locally.

**HTML5** · [gilded-loom-html5-v1.0.0.zip](release/gilded-loom-html5-v1.0.0.zip) 将 `index.html` 置于压缩包根目录，支持子路径托管。建议使用 1280×720 画框。The archive has a root-level `index.html` and relative asset URLs for hosting under a subpath. Recommended viewport is 1280×720.

## 联合创作 · Co-created by

- **Antigravity** — 创意指导、设计、规格与质量验收 · Creative Direction, Design, Specs & QA Gating
- **GPT-6.3-Astra** — 美术流程、音频合成与工程实现 · Art Pipeline, Audio Synthesis & Engineering
