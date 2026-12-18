import type { Loom } from '../game/loom'
import { ACTS } from '../game/waves'

// One entry per message, in the same [Simplified Chinese, English] order as ACTS.
// Static markup uses data-copy keys. Canvas labels and dynamic overlays use copy().
const messages = {
  title: ['金梭织阵', 'Gilded Loom'],
  play: ['开始织阵', 'Play campaign'],
  endless: ['无尽织梦', 'Endless Loom'],
  guide: ['玩法说明', 'How to play'],
  records: ['最佳纪录', 'Records'],
  campaignScore: ['五幕得分', 'Campaign'],
  bestAct: ['最高幕次', 'Best act'],
  fastest: ['最快通关', 'Fastest'],
  endlessScore: ['无尽得分', 'Endless'],
  bestWave: ['最高波次', 'Best wave'],

  language: ['语言', 'Language'],
  languageName: ['中文', 'English'],
  languageShort: ['中', 'EN'],
  mute: ['静音', 'Mute'],
  unmute: ['取消静音', 'Unmute'],
  pause: ['暂停', 'Pause'],
  settings: ['设置', 'Settings'],
  master: ['总音量', 'Master'],
  music: ['音乐', 'Music'],
  effects: ['音效', 'Effects'],
  reduce: ['减少动态效果，关闭震屏与顿帧', 'Reduced motion (no shake or hit-stop)'],
  resume: ['继续织阵', 'Resume'],
  back: ['返回', 'Back'],
  restart: ['重新开始', 'Restart'],
  home: ['返回标题', 'Title screen'],
  movement: [
    '用 WASD 或方向键移动金梭。避开敌人和紫色飞针。静止时可用鼠标瞄准冲刺方向。',
    'Move with WASD or arrows. Dodge foes and violet pins. When still, aim your dash with the cursor.',
  ],
  weaving: [
    '按住鼠标左键、J 或 Z 织线。绕住敌人与飞针，交叉丝线或回到起点收针。起点发亮时也可松手成环。',
    'Hold LMB, J or Z to weave. Circle foes and shots, then cross your thread or return to the pin. Release near a glowing pin to close early.',
  ],
  plucking: [
    '拉开距离后松手定弦。用空格、Shift、右键、K 或 X 冲刺穿弦，发射五枚金针。每根弦可拨两次。',
    'Release a long strand to pin a string. Dash across with Space, Shift, RMB, K or X for five piercing needles. Each string plays twice.',
  ],

  act: ['第{n}幕', 'Act {n}'],
  wave: ['第 {n} 波', 'Wave {n}'],
  waveLabel: ['波次', 'Wave'],
  score: ['得分', 'Score'],
  resonance: ['共鸣', 'Resonance'],
  snipped: ['断丝', 'Snipped'],
  silk: ['金线', 'Silk'],
  dash: ['冲刺', 'Dash'],
  loop: ['成环收针', 'Loop & cinch'],
  moveHint: ['用 WASD 或方向键移动', 'Move with WASD or arrows.'],
  loopHint: ['按住 J 或左键，绕敌一圈', 'Hold J or LMB to circle a foe.'],
  pluck: ['定弦拨弦', 'Pin & pluck'],
  pinHint: ['松开 J 或左键定弦', 'Release J or LMB to pin.'],
  dashHint: ['按空格冲刺，穿弦发针', 'Dash across with Space.'],
  brocade: ['锦绣', 'BROCADE'],
  conversion: ['化弹为丝', 'SILK'],

  phaseOne: ['壹 · 御剪裁锦', 'I · Royal Pattern'],
  phaseTwo: ['贰 · 断丝狂潮', 'II · Unraveling Frenzy'],
  critical: ['断锦暴击 ×1.6', 'Critical Unravel ×1.6'],
  seam: ['同圈剪刃与轴心，或拨弦击缝', 'Loop a blade and the core\nor pluck through the seam.'],
  corridor: ['避开剪影，提防断丝', 'Dodge the scissor lane'],
  recovery: ['剪刃僵直，趁机收针', 'Cinch while it rests'],
  bossHint: ['圈住剪皇，化弹为丝', 'Cinch the shears and shots'],

  relics: ['织法遗物', 'Relics'],
  choose: ['择一遗物', 'Choose a relic'],
  draftHint: ['点击遗物，或按数字键 1、2、3 选择', 'Click a relic or press 1, 2 or 3'],
  actClear: ['{stage}完成 · 回复两瓣', '{stage} clear · Heal 2 petals'],
  waveClear: ['{stage}完成', '{stage} clear'],
  repeatRelic: [
    '已有此物。得 500 分并回复一瓣。满血时改得护盾，最多两层。',
    'Owned. Gain 500 points and heal 1 petal, or gain a ward at full life (max 2).',
  ],
  complete: ['五幕通关', 'Campaign complete'],
  victory: ['锦绣天成', 'Victory'],
  defeat: ['金线已尽', 'Out of petals'],
  elapsed: ['用时', 'Time'],
  kills: ['击败', 'Defeated'],
  cinches: ['收针', 'Cinches'],
  plucks: ['拨弦', 'Plucks'],
  converted: ['化弹', 'Converted'],
  continueEndless: ['进入无尽', 'Endless Loom'],
  replay: ['重玩五幕', 'Replay campaign'],
  retry: ['再织一局', 'Try again'],
} as const satisfies Record<string, readonly [string, string]>

export type CopyKey = keyof typeof messages

// Compile once. Text lookup in the render loop does not allocate a new dictionary.
function dictionary(index: 0 | 1) {
  return Object.fromEntries(Object.entries(messages).map(([key, pair]) => [key, pair[index]])) as Readonly<Record<CopyKey, string>>
}
const chinese = dictionary(0)
const english = dictionary(1)
export const copy = (zh: boolean) => zh ? chinese : english

type Stage = Pick<Loom, 'mode' | 'act' | 'wave'>

export function actNumber(act: number, zh: boolean) {
  return (zh ? '一二三四五' : ['I', 'II', 'III', 'IV', 'V'])[act - 1]
}

export function progress(g: Stage, zh: boolean) {
  return g.mode === 'endless'
    ? copy(zh).wave.replace('{n}', String(g.wave))
    : copy(zh).act.replace('{n}', actNumber(g.act, zh))
}

export function stageName(g: Stage, zh: boolean) {
  const stage = progress(g, zh)
  return g.mode === 'endless' ? copy(zh).endless + ' · ' + stage : stage + ' · ' + ACTS[g.act - 1][zh ? 0 : 1]
}
