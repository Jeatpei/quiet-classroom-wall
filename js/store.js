// js/store.js — 多班級存檔、12 隻台灣校園神獸孵蛋圖鑑、班級獎勵券與情境預設

export const STORAGE_KEY = 'quiet_classroom_wall_v1';

export const PRESETS = {
  nap: {
    id: 'nap',
    label: '🤫 午休極靜',
    short: '午休',
    desc: '極致安靜模式，微聲即提醒，建議開啟靜音避免吵醒同學',
    warnOffset: 7,     // dB above ambient floor
    loudOffset: 15,    // dB above ambient floor
    defaultMuted: true,
    drainRate: 1.3
  },
  study: {
    id: 'study',
    label: '📖 自習／看影片',
    short: '自習',
    desc: '講解規則、自習、看教學影片專用，濾掉翻書與電風扇聲',
    warnOffset: 13,
    loudOffset: 22,
    defaultMuted: false,
    drainRate: 1.0
  },
  group: {
    id: 'group',
    label: '🗣️ 小組討論／整隊',
    short: '討論',
    desc: '允許輕聲細語討論或整隊，只有大吼尖叫才會倒扣進度',
    warnOffset: 20,
    loudOffset: 30,
    defaultMuted: false,
    drainRate: 0.85
  }
};

export const DRAIN_MODES = {
  gentle: { id: 'gentle', label: '溫和', mult: 0.55, desc: '吵鬧時緩慢倒扣，給低年級較多緩衝' },
  normal: { id: 'normal', label: '標準', mult: 1.15, desc: '防調皮鬼標準強度：吵 1 秒倒扣約 1.15 秒進度' },
  strict: { id: 'strict', label: '嚴格', mult: 2.0,  desc: '高年級整隊衝刺專用：一吵就快速扣分！' }
};

export const DURATION_OPTIONS = [
  { sec: 10,  label: '⚡ 10秒試玩' },
  { sec: 60,  label: '1 分鐘' },
  { sec: 180, label: '3 分鐘' },
  { sec: 300, label: '5 分鐘' },
  { sec: 900, label: '15 分鐘' }
];

export const DEFAULT_REWARDS = [
  '🎮 體感小遊戲加玩 3 分鐘',
  '⏰ 提早 2 分鐘下課休息',
  '⭐ 全班每人加蓋 1 顆榮譽章',
  '🎵 播一首老師原創歌放鬆聽',
  '🏀 下節體育課自由選球類對抗',
  '🥤 班級點數存進期末同樂會寶箱'
];

export const CREATURES = [
  {
    id: 'cloud_dino',
    name: '玉山薄荷小睡龍',
    emoji: '🦕',
    rarity: '常見',
    color: '#5eead4',
    bg: '#134e4a',
    lore: '最喜歡聽著教室安靜的翻書聲打呼，一聽到尖叫就會把尾巴捲起來睡不著！'
  },
  {
    id: 'black_bear',
    name: '台灣小黑熊勇士',
    emoji: '🐻',
    rarity: '常見',
    color: '#fbbf24',
    bg: '#451a03',
    lore: '胸口有白色 V 字徽章，專門守護守秩序又會互相提醒的棒棒班級。'
  },
  {
    id: 'blue_magpie',
    name: '山林藍鵲星靈',
    emoji: '🐦',
    rarity: '常見',
    color: '#60a5fa',
    bg: '#1e3a8a',
    lore: '拖著長長寶藍色尾羽，只有在全班聲音比微風還輕的時候才會降臨教室。'
  },
  {
    id: 'boba_slime',
    name: '黑糖珍奶麻糬怪',
    emoji: '🧋',
    rarity: '常見',
    color: '#f59e0b',
    bg: '#422006',
    lore: '全身 Q 彈散發黑糖香，安靜能量越滿，肚子裡的珍珠就會越亮越香甜！'
  },
  {
    id: 'turbo_turtle',
    name: '操場閃電綠蠵龜',
    emoji: '🐢',
    rarity: '稀有',
    color: '#34d399',
    bg: '#064e3b',
    lore: '平常慢吞吞，但只要全班整隊超安靜，牠就能幫大家開啟操場加速 Buff！'
  },
  {
    id: 'harbor_jelly',
    name: '海港極光水母王',
    emoji: '🪼',
    rarity: '稀有',
    color: '#c084fc',
    bg: '#3b0764',
    lore: '從台灣海港漂來的發光水母，在安靜午休的教室裡會散發治癒的紫色極光。'
  },
  {
    id: 'leopard_cat',
    name: '苗栗石虎守護神',
    emoji: '🐆',
    rarity: '稀有',
    color: '#fb923c',
    bg: '#431407',
    lore: '耳朵後面有招牌白點，聽覺超靈敏，最佩服能控制說話音量的厲害小隊！'
  },
  {
    id: 'jump_rabbit',
    name: '彩虹跳繩月光兔',
    emoji: '🐇',
    rarity: '稀有',
    color: '#f472b6',
    bg: '#500724',
    lore: '據說能一分鐘跳繩 180 下的傳說兔子，最愛獎勵準時集合安靜的體育課班級。'
  },
  {
    id: 'sika_deer',
    name: '墾丁梅花鹿星官',
    emoji: '🦌',
    rarity: '史詩',
    color: '#fcd34d',
    bg: '#422006',
    lore: '鹿角上掛著微光星辰，每次成功孵化都會替全班帶來一整週的幸運與專注力。'
  },
  {
    id: 'alishan_dragon',
    name: '阿里山雲海小火車龍',
    emoji: '🐉',
    rarity: '史詩',
    color: '#38bdf8',
    bg: '#0c4a6e',
    lore: '在雲海裡輕聲穿梭的森林神龍，從不鳴笛吵鬧，只載著專心的小旅人看日出。'
  },
  {
    id: 'jade_owl',
    name: '夜間圖書館貓頭鷹博士',
    emoji: '🦉',
    rarity: '史詩',
    color: '#a78bfa',
    bg: '#2e1065',
    lore: '戴著小眼鏡的知識守護者，最喜歡自習課鴉雀無聲時偷偷灑下靈感星粉。'
  },
  {
    id: 'golden_phoenix',
    name: '傳說黃金太陽鳳凰',
    emoji: '🦅',
    rarity: '傳說',
    color: '#fde047',
    bg: '#713f12',
    lore: '班級最高榮譽神獸！只有默契滿分、全班互助靜心才能召喚出的黃金奇蹟！'
  }
];

function createDefaultClass(id, name) {
  return {
    id,
    name,
    stars: 0,
    totalQuietSeconds: 0,
    hatches: 0,
    dex: {}, // { creatureId: count }
    rewardIdx: 0
  };
}

function createDefaultState() {
  return {
    activeClassId: 'class-1',
    classes: [
      createDefaultClass('class-1', '三年一班'),
      createDefaultClass('class-2', '四年二班'),
      createDefaultClass('class-3', '五年甲班')
    ],
    rewards: [...DEFAULT_REWARDS],
    settings: {
      theme: 'dino',
      preset: 'study',
      durationSec: 180,
      sensitivity: 50,     // 0..100 (50 = neutral)
      ambientFloorDb: 34,  // calibrated room noise floor
      drainMode: 'normal',
      muted: false,
      warnSound: false
    }
  };
}

export class ClassroomStore {
  constructor() {
    this.data = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const base = createDefaultState();
      return {
        ...base,
        ...parsed,
        settings: { ...base.settings, ...(parsed.settings || {}) },
        classes: Array.isArray(parsed.classes) && parsed.classes.length
          ? parsed.classes
          : base.classes,
        rewards: Array.isArray(parsed.rewards) && parsed.rewards.length
          ? parsed.rewards
          : base.rewards
      };
    } catch {
      return createDefaultState();
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // ignore storage quota errors
    }
  }

  getActiveClass() {
    const found = this.data.classes.find((c) => c.id === this.data.activeClassId);
    if (found) return found;
    this.data.activeClassId = this.data.classes[0].id;
    return this.data.classes[0];
  }

  setActiveClass(id) {
    if (this.data.classes.some((c) => c.id === id)) {
      this.data.activeClassId = id;
      this.save();
    }
  }

  addClass(name) {
    const clean = (name || '').trim().slice(0, 16);
    if (!clean) return null;
    const id = 'class-' + Date.now();
    const cls = createDefaultClass(id, clean);
    this.data.classes.push(cls);
    this.data.activeClassId = id;
    this.save();
    return cls;
  }

  deleteClass(id) {
    if (this.data.classes.length <= 1) return false;
    this.data.classes = this.data.classes.filter((c) => c.id !== id);
    if (this.data.activeClassId === id) {
      this.data.activeClassId = this.data.classes[0].id;
    }
    this.save();
    return true;
  }

  updateSetting(key, value) {
    this.data.settings[key] = value;
    this.save();
  }

  getCurrentReward() {
    const cls = this.getActiveClass();
    const list = this.data.rewards.length ? this.data.rewards : DEFAULT_REWARDS;
    const idx = (cls.rewardIdx || 0) % list.length;
    return list[idx];
  }

  cycleReward() {
    const cls = this.getActiveClass();
    const list = this.data.rewards.length ? this.data.rewards : DEFAULT_REWARDS;
    cls.rewardIdx = ((cls.rewardIdx || 0) + 1) % list.length;
    this.save();
    return list[cls.rewardIdx];
  }

  setRewards(lines) {
    const clean = lines.map((s) => s.trim()).filter(Boolean).slice(0, 20);
    if (clean.length) {
      this.data.rewards = clean;
      this.save();
    }
  }

  recordHatch(quietSecondsAdded) {
    const cls = this.getActiveClass();
    cls.stars = (cls.stars || 0) + 1;
    cls.hatches = (cls.hatches || 0) + 1;
    cls.totalQuietSeconds = (cls.totalQuietSeconds || 0) + Math.round(quietSecondsAdded);

    // Favor unlocking uncollected creatures first (78% chance if any locked)
    const unlockedIds = Object.keys(cls.dex || {});
    const locked = CREATURES.filter((c) => !unlockedIds.includes(c.id));
    let picked;
    if (locked.length > 0 && Math.random() < 0.82) {
      // Save golden_phoenix for >= 5 hatches if possible, else weighted pool
      const pool = locked.length > 1 && cls.hatches < 5
        ? locked.filter((c) => c.id !== 'golden_phoenix')
        : locked;
      picked = pool[Math.floor(Math.random() * pool.length)] || locked[0];
    } else {
      picked = CREATURES[Math.floor(Math.random() * CREATURES.length)];
    }

    const isNew = !cls.dex[picked.id];
    cls.dex[picked.id] = (cls.dex[picked.id] || 0) + 1;
    const reward = this.getCurrentReward();
    this.save();
    return { creature: picked, isNew, reward, stars: cls.stars };
  }

  addQuietSeconds(sec) {
    const cls = this.getActiveClass();
    cls.totalQuietSeconds = (cls.totalQuietSeconds || 0) + sec;
  }
}
