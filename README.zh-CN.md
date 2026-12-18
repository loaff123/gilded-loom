# 金梭织阵

[English](README.md) · **简体中文**

**绕敌成环，收针成花。留一根弦，冲刺拨响。**

**[在线试玩](https://roguevariable.itch.io/gilded-loom)** · [本地游玩](#play) · [操作](#controls) · [画廊](#gallery) · [网页版压缩包](release/gilded-loom-html5-v1.0.0.zip) · [封面](release/itch_cover.png)

![金梭织阵主画面](docs/screenshots/01_title.png)

## 一梭两用

在靛蓝丝绒绣绷上，金梭走过的地方会留下一道金线。等剪羽蛾瞄准丝线时，你可以赶在它扑来之前收针，也可以松手定弦，转身冲刺反击。

| 玩法 | 说明 |
| --- | --- |
| **成环收针** | 交叉金线或绕回起点，绞击圈内敌人，把飞针化为丝线。击杀或大收针会在绣面留下花纹。 |
| **定弦拨弦** | 拉开距离后松手定弦。冲刺穿弦，射出一扇金针。弦越短，音越高。 |
| **五幕战役** | 前四幕结束后各从三件遗物中选一件，九种织法任你搭配。击败绯红剪皇，让牡丹在绣面绽放。 |
| **无尽织梦** | 每两波选一次遗物，每五波迎战小剪皇。 |
| **三层配乐** | 织机律动、古筝琶音、弓弦与铜击随战况渐入，共用每分钟 112 拍的节奏。 |

<a id="controls"></a>

## 操作

| 动作 | 键鼠 | 纯键盘 |
| --- | --- | --- |
| 移动 | WASD / ↑ ↓ ← → | WASD / ↑ ↓ ← → |
| 按住织线，松开定弦 | 鼠标左键 | J / Z |
| 冲刺 | 鼠标右键 | Space / Shift / K / X |
| 择一遗物 | 点击卡片 | 1 / 2 / 3 |
| 暂停与设置 | 右上角 | Esc / P |
| 切换语言 | EN / 中 | L |
| 静音 | 扬声器 | M |

**第一针**　按住织线键，绕过甲虫再回到发光的起针处松手。想试拨弦时，先留一根横弦，走到弦下再向上冲刺。移动时按行进方向冲刺，静止时优先朝向绣绷内的指针，否则沿梭头方向。

设置中的「减少动态效果」可关闭震屏、顿帧与界面过渡。游戏也遵循系统的减少动态效果偏好。浏览器允许本地存储时，会记住设置、战役最高分与最快通关时间，以及无尽模式的最高分与最高波次。

<a id="gallery"></a>

## 绣面拾景

| 成环收针 | 定弦拨弦 |
| --- | --- |
| ![化弹为丝](docs/screenshots/02_cinch_tapestry.png) | ![冲刺穿弦](docs/screenshots/03_pluck_wave.png) |
| **第四幕** | **择一遗物** |
| ![剪羽蛾瞄准金线](docs/screenshots/04_combat_enemies.png) | ![三枚珐琅遗物](docs/screenshots/05_relic_draft.png) |

**第五幕，绯红剪皇**

![双刃与宝石轴心](docs/screenshots/06_boss_battle.png)

<a id="play"></a>

## 本地游玩

Windows 源码版使用 Node.js 22.19 和 pnpm 12 验证。首次运行请在项目目录打开 PowerShell，执行以下命令。以后可直接双击 `play.bat`。

```powershell
pnpm.cmd install --frozen-lockfile
.\play.bat
```

启动器在缺少 `dist/index.html` 时自动构建，在本机启动服务并打开默认浏览器。保持窗口开启，按 Ctrl+C 停止。修改源码后请重新构建或使用开发服务器。

## 开发与验证

| 命令 | 用途 |
| --- | --- |
| `pnpm.cmd run dev` | 启动 Vite 开发服务器，支持实时更新 |
| `pnpm.cmd run typecheck` | 严格类型检查 |
| `pnpm.cmd test` | 战斗、战役、音频、动态效果与双语测试 |
| `pnpm.cmd run generate:cover` | 从游戏原画生成 630×500 封面 |
| `python -B scripts/verify_assets.py` | 检查 28 张精灵图 |
| `pnpm.cmd run build` | 生成生产版到 `dist/` |
| `pnpm.cmd run capture:qa` | 构建后运行，检查双语布局并生成截图 |
| `pnpm.cmd run package:release` | 重建、压缩、解压并在 Chrome 中启动验证 |

截图与打包使用已安装的 Chrome，可用 `CHROME_PATH` 指定路径。打包使用 Python 3.11 标准库。美术工具另需 Pillow 与 NumPy，封面使用 Windows 楷体和 Times New Roman Bold。游戏运行时无需下载素材或字体。

**[网页版压缩包](release/gilded-loom-html5-v1.0.0.zip)**

解压 `gilded-loom-html5-v1.0.0.zip` 后，通过 HTTP 服务打开根目录的 `index.html`。资源使用相对路径，支持子路径托管。建议使用 1280×720 画框。

## 联合创作

- **Antigravity** — 创意指导、设计、规格与质量验收
- **GPT-6.3-Astra** — 美术流程、音频合成与工程实现
