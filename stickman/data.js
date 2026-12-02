(() => {
  const SM = (window.SM = window.SM || {});

  // ====== 基础画布与物理常量 ======
  SM.W = 960;
  SM.H = 420;
  SM.GROUND = SM.H - 76;
  SM.GRAVITY = 2350;
  SM.JUMP_V = -835;
  SM.DJUMP_V = -735;
  SM.TJUMP_V = -690;
  SM.SPRING_V = -1060;
  SM.SLAM_BOUNCE_V = -980;
  SM.MUSHROOM_V = -940;

  // ====== 可控随机数发生器（支持每日固定种子） ======
  let _rngFn = Math.random;
  SM.setRngSeed = function (seedInt) {
    if (seedInt === null || seedInt === undefined) {
      _rngFn = Math.random;
      return;
    }
    let a = seedInt >>> 0;
    _rngFn = function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  SM.rng = () => _rngFn();
  SM.rand = (a, b) => a + SM.rng() * (b - a);
  SM.randInt = (a, b) => Math.floor(SM.rand(a, b + 1));
  SM.pick = arr => arr[Math.floor(SM.rng() * arr.length)];
  // 非核心随机（视觉粒子/抖动等不消耗地形种子，确保每日种子完全一致）
  SM.vrand = (a, b) => a + Math.random() * (b - a);
  SM.vpick = arr => arr[Math.floor(Math.random() * arr.length)];
  SM.clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ====== 当日日期与每日种子词条 ======
  SM.getTodayKey = function () {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  SM.hashDateKey = function (key) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < key.length; i++) {
      h ^= key.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };

  SM.DAILY_MODIFIERS = [
    { id: 'low_grav',    name: '🌙 月球低重力',   desc: '重力降至 66%，滞空更久、跳得更高，空中连招拉满！', gravityMul: 0.66, scoreMul: 1.2 },
    { id: 'inf_dash',    name: '⚡ 无限冲刺狂飙', desc: '冲刺极速回能、速度 +15%，尽情一路撞碎障碍！', speedMul: 1.15, dashRegenMul: 3.5, scoreMul: 1.25 },
    { id: 'sky_world',   name: '☁️ 云端高空之城', desc: '超高比例高台/弹簧/滑轨与大深坑，考验空中步法！', skyBias: true, scoreMul: 1.3 },
    { id: 'bird_storm',  name: '🦅 飞鸟空战狂潮', desc: '漫天飞鸟来袭，踩踏得分翻倍且极易连踩！', birdBias: true, stompMul: 2.0, scoreMul: 1.2 },
    { id: 'fever_rush',  name: '🔥 狂热沸腾日',   desc: '狂热值获取翻倍，享受高频无敌金身冲锋！', feverGainMul: 2.0, scoreMul: 1.2 },
    { id: 'crate_party', name: '💥 拆迁狂欢派对', desc: '可破坏木箱与栏杆翻倍，冲刺与重砸破障爽翻天！', crateBias: true, smashMul: 1.5, scoreMul: 1.2 },
    { id: 'gold_rain',   name: '🪙 黄金盛典',     desc: '道具与金币出现率大增，单局狂捞金币！', powerBias: true, coinMul: 1.5, scoreMul: 1.15 },
  ];

  SM.getTodayModifier = function () {
    const key = SM.getTodayKey();
    const seed = SM.hashDateKey(key);
    return {
      key,
      seed,
      mod: SM.DAILY_MODIFIERS[seed % SM.DAILY_MODIFIERS.length],
    };
  };

  // ====== 游戏模式配置 ======
  SM.MODES = {
    classic: { id: 'classic', name: '经典无尽', icon: '🏃', desc: '五大场景机关 · Boss拦截战 · 肉鸽三选一' },
    timed:   { id: 'timed',   name: '60秒冲分', icon: '⏱️', desc: '撞障不死改扣5秒 · 道具/Boss/狂热续时爽刷' },
    daily:   { id: 'daily',   name: '每日挑战', icon: '📅', desc: '当日固定种子地形 + 每日趣味词条冲榜' },
  };

  // ====== 难度配置 ======
  SM.DIFFS = {
    easy:   { name: '休闲', speedMul: 0.86, scoreMul: 1.0, startShield: true,  gapMul: 1.12 },
    normal: { name: '标准', speedMul: 1.00, scoreMul: 1.0, startShield: false, gapMul: 1.00 },
    turbo:  { name: '极速', speedMul: 1.22, scoreMul: 1.5, startShield: false, gapMul: 0.94 },
  };

  // ====== 角色皮肤系统（6 商店皮肤 + 2 成就限定皮肤） ======
  SM.SKINS = [
    { id: 'classic', name: '经典红巾', desc: '纯正火柴人风骨', price: 0,   body: '#191c26', scarf: '#ef4444', trail: 'rgba(239,68,68,.45)',  glow: null,      swatch: '#ef4444', icon: '🏃' },
    { id: 'cyber',   name: '苍穹疾风', desc: '霓虹蓝光 + 电子残影', price: 60,  body: '#0ea5e9', scarf: '#38bdf8', trail: 'rgba(56,189,248,.55)', glow: '#38bdf8', swatch: '#0ea5e9', icon: '⚡' },
    { id: 'ninja',   name: '暗影忍者', desc: '紫雾围巾 + 幻影身法', price: 120, body: '#1e1b4b', scarf: '#a855f7', trail: 'rgba(168,85,247,.55)', glow: '#c084fc', swatch: '#7e22ce', icon: '🥷' },
    { id: 'blaze',   name: '烈焰跑者', desc: '炽热火尾 + 火星四溅', price: 180, body: '#7c2d12', scarf: '#f97316', trail: 'rgba(249,115,22,.6)',  glow: '#fb923c', swatch: '#ea580c', icon: '🔥' },
    { id: 'gold',    name: '黄金战神', desc: '流光金身 + 星芒披风', price: 280, body: '#b45309', scarf: '#fde047', trail: 'rgba(250,204,21,.6)',  glow: '#facc15', swatch: '#eab308', icon: '👑' },
    { id: 'aurora',  name: '极光幻影', desc: '虹彩动态变色流光', price: 400, body: 'rainbow', scarf: 'rainbow', trail: 'rainbow',              glow: 'rainbow', swatch: 'linear-gradient(135deg,#ec4899,#38bdf8,#4ade80)', icon: '🌈' },
    { id: 'sky_ace', name: '苍空战尊', desc: '成就限定：空中飞人解锁', price: 0, unlockAch: 'air_ace', body: '#0284c7', scarf: '#e0f2fe', trail: 'rgba(125,211,252,.65)', glow: '#7dd3fc', swatch: 'linear-gradient(135deg,#0284c7,#7dd3fc)', icon: '🦅' },
    { id: 'boss_slayer', name: '弑神机甲', desc: '成就限定：魔王克星解锁', price: 0, unlockAch: 'boss_3', body: '#111827', scarf: '#f43f5e', trail: 'rgba(244,63,94,.65)', glow: '#fb7185', swatch: 'linear-gradient(135deg,#be123c,#111827)', icon: '⚔️' },
  ];

  // ====== 能力工坊（金币永久升级，每项最高 5 级） ======
  SM.UPGRADES = [
    { id: 'dash',   name: '⚡ 冲刺引擎', icon: '⚡', maxLv: 5, costs: [50, 110, 200, 320, 480], desc: lv => `冲刺充能速度 +${lv * 10}%（下级 +${(lv + 1) * 10}%）` },
    { id: 'magnet', name: '🧲 超导磁铁', icon: '🧲', maxLv: 5, costs: [50, 110, 200, 320, 480], desc: lv => `磁铁持续 ${(9 + lv * 1.2).toFixed(1)}s，吸附范围 +${lv * 26}px` },
    { id: 'double', name: '✨ 积分增幅', icon: '✨', maxLv: 5, costs: [50, 110, 200, 320, 480], desc: lv => `双倍积分与怀表持续 +${(lv * 1.2).toFixed(1)}s` },
    { id: 'shield', name: '🛡️ 圣盾核心', icon: '🛡️', maxLv: 5, costs: [60, 130, 230, 360, 520], desc: lv => lv >= 5 ? '已满级：破盾触发 2.2s 小狂热冲锋！' : `破盾无敌 +${(lv * 0.25).toFixed(2)}s（满级触发小狂热）` },
    { id: 'fever',  name: '🔥 狂热熔炉', icon: '🔥', maxLv: 5, costs: [60, 130, 230, 360, 520], desc: lv => `狂热获取 +${lv * 8}%，持续 ${(6.2 + lv * 0.5).toFixed(1)}s` },
  ];

  // ====== 赛前被动徽章芯片（装配 1 枚生效） ======
  SM.CHIPS = [
    { id: 'none',       name: '纯净模式', icon: '⚪', price: 0,   desc: '无额外被动加成，原汁原味操作竞技' },
    { id: 'headstart',  name: '极速起步', icon: '🚀', price: 80,  desc: '开局直接火箭无敌冲刺约 140m，秒进爽快节奏' },
    { id: 'revive',     name: '备用核心', icon: '💓', price: 160, desc: '每局首次致命失误原地复活震飞障碍（限时赛免扣时1次）' },
    { id: 'nearmiss',   name: '刀尖芯片', icon: '💨', price: 120, desc: '擦肩判定距离 +30%，擦肩得分 +50%' },
    { id: 'overcharge', name: '三槽超载', icon: '⚡', price: 200, desc: '冲刺能量上限提升至 3 格（单格自然回复略慢 10%）' },
    { id: 'bounty',     name: '赏金猎人', icon: '🪙', price: 140, desc: '破障、踩踏与 Boss 命中额外爆出实体金币' },
  ];

  // ====== 局内轻肉鸽“里程碑三选一”强化卡 ======
  SM.ROGUELIKE_CARDS = [
    { id: 'triple_jump',  icon: '🌀', name: '三段腾空',   tag: '空战', color: '#38bdf8', maxStack: 1, desc: '解锁三段跳！空中再多一次借力跃起。' },
    { id: 'slam_master',  icon: '💥', name: '震地宗师',   tag: '重砸', color: '#fb923c', maxStack: 2, desc: '速降重砸冲击波大幅扩大至 230px，且重砸直接返还 0.5 格冲刺。' },
    { id: 'dash_slash',   icon: '⚔️', name: '月牙剑气',   tag: '冲刺', color: '#67e8f9', maxStack: 2, desc: '每次冲刺结束向前斩出一道月牙剑气，切碎前方可破障碍！' },
    { id: 'dash_refund',  icon: '⚡', name: '破障永动',   tag: '冲刺', color: '#38bdf8', maxStack: 2, desc: '冲刺充能 +35%，每次破障额外返还 0.4 格冲刺能量。' },
    { id: 'stomp_bolt',   icon: '🦅', name: '雷霆空袭',   tag: '空战', color: '#a855f7', maxStack: 2, desc: '踩踏飞鸟或弹反召唤落雷，震碎周边障碍并获双倍狂热值！' },
    { id: 'blade_dancer', icon: '💨', name: '刀尖舞者',   tag: '擦肩', color: '#2dd4bf', maxStack: 2, desc: '擦肩判定范围 +45%，触发擦肩立刻加 0.35 格冲刺并刷新连击！' },
    { id: 'eternal_fever',icon: '🔥', name: '不灭狂热',   tag: '狂热', color: '#facc15', maxStack: 2, desc: '狂热模式持续 +2.5s，且狂热期间全得分倍率额外 +0.5x。' },
    { id: 'aura_magnet',  icon: '🧲', name: '全域磁暴',   tag: '经济', color: '#f472b6', maxStack: 2, desc: '常驻轻型吸金磁场（155px），且所有金币分值与得分 +45%。' },
    { id: 'thorn_shield', icon: '🛡️', name: '圣盾反击',   tag: '防御', color: '#60a5fa', maxStack: 2, desc: '立刻获得 1 层护盾！护盾碎裂时触发 2.5s 无敌狂热冲锋。' },
    { id: 'chronos_gift', icon: '⏱️', name: '时空恩赐',   tag: '综合', color: '#c084fc', maxStack: 2, desc: '立刻触发 3s 子弹时间并补满冲刺，之后所有道具持续 +35%。' },
  ];

  // ====== 循环任务池 ======
  SM.MISSION_POOL = [
    { id: 'coins_20',  text: '单局收集 20 枚金币',     stat: 'coins',      target: 20,  reward: 35 },
    { id: 'coins_45',  text: '单局收集 45 枚金币',     stat: 'coins',      target: 45,  reward: 65 },
    { id: 'dist_250',  text: '单局奔跑 250 米',        stat: 'dist',       target: 250, reward: 40 },
    { id: 'dist_500',  text: '单局奔跑 500 米',        stat: 'dist',       target: 500, reward: 75 },
    { id: 'near_3',    text: '单局完成 3 次擦肩闪避',  stat: 'nearMiss',   target: 3,   reward: 45 },
    { id: 'near_6',    text: '单局完成 6 次擦肩闪避',  stat: 'nearMiss',   target: 6,   reward: 80 },
    { id: 'smash_4',   text: '冲刺/重砸撞碎 4 个障碍', stat: 'smashes',    target: 4,   reward: 45 },
    { id: 'smash_9',   text: '冲刺/重砸撞碎 9 个障碍', stat: 'smashes',    target: 9,   reward: 85 },
    { id: 'stomp_2',   text: '踩踏 2 只飞鸟',          stat: 'stomps',     target: 2,   reward: 50 },
    { id: 'slam_2',    text: '触发 2 次重砸破障或反跳', stat: 'slamPlays', target: 2,   reward: 55 },
    { id: 'combo_8',   text: '单局达到 8 连击',        stat: 'maxCombo',   target: 8,   reward: 55 },
    { id: 'fever_1',   text: '触发 1 次狂热模式',      stat: 'fevers',     target: 1,   reward: 60 },
    { id: 'boss_1',    text: '击败 1 次场景 Boss',     stat: 'bossKills',  target: 1,   reward: 90 },
    { id: 'power_3',   text: '单局拾取 3 个道具',      stat: 'powerups',   target: 3,   reward: 45 },
  ];

  // ====== 成就图鉴（永久里程碑） ======
  SM.ACHIEVEMENTS = [
    { id: 'score_3k',   icon: '🥉', name: '初露锋芒',   desc: '单局得分达到 3,000',             reward: 60 },
    { id: 'score_15k',  icon: '🏆', name: '极速传说',   desc: '单局得分达到 15,000',            reward: 180 },
    { id: 'all_biomes', icon: '🌍', name: '环游世界',   desc: '单局穿越全部 5 大场景抵达极光雪原', reward: 120 },
    { id: 'air_ace',    icon: '🦅', name: '空中飞人',   desc: '不落地连续踩踏 3 只飞鸟（解锁限定皮肤）', reward: 100, unlockSkin: 'sky_ace' },
    { id: 'near_10',    icon: '💨', name: '刀尖舞者',   desc: '单局完成 10 次擦肩闪避',         reward: 110 },
    { id: 'smash_12',   icon: '💥', name: '拆迁大队',   desc: '单局粉碎 12 个障碍',             reward: 100 },
    { id: 'slam_5',     icon: '☄️', name: '震地宗师',   desc: '单局触发 5 次重砸破障或重砸反跳', reward: 100 },
    { id: 'boss_3',     icon: '⚔️', name: '魔王克星',   desc: '累计击败 3 次场景 Boss（解锁限定皮肤）', reward: 150, unlockSkin: 'boss_slayer' },
    { id: 'fever_3',    icon: '🔥', name: '狂热之魂',   desc: '单局触发 3 次狂热模式',           reward: 110 },
    { id: 'rich_500',   icon: '🪙', name: '金币大亨',   desc: '累计收集 500 枚局内金币',         reward: 120 },
    { id: 'timed_6k',   icon: '⏱️', name: '限时狂飙',   desc: '60 秒限时冲分赛单局达到 6,000 分', reward: 120 },
    { id: 'daily_300',  icon: '📅', name: '每日征服者', desc: '在每日挑战中单局奔跑 300 米',      reward: 100 },
  ];

  // ====== 五大动态场景主题与专属机制 ======
  SM.BIOMES = [
    {
      name: '晴空草原', icon: '☀️', mechanicTip: '弹跳蘑菇 · 顺风气流',
      bossName: '风暴机械鹰', bossColor: '#f59e0b', bossCore: '#38bdf8',
      skyTop: '#56b4e9', skyBot: '#d9f2ff',
      sunColor: 'rgba(255, 243, 184, .95)', sunGlow: 'rgba(255, 235, 140, .28)',
      hill1: 'rgba(98, 145, 180, .52)', hill2: 'rgba(72, 152, 108, .78)',
      groundTop: '#52b755', groundEdge: '#3f9643', groundFill: '#8b5a2b', pitFill: '#241811',
      style: 'meadow', weather: 'none'
    },
    {
      name: '黄昏都市', icon: '🌅', mechanicTip: '高架滑轨 · 楼顶上升风柱',
      bossName: '黄昏武装战机', bossColor: '#f97316', bossCore: '#facc15',
      skyTop: '#4c2a6a', skyBot: '#ff8a5b',
      sunColor: 'rgba(255, 210, 120, .95)', sunGlow: 'rgba(255, 130, 80, .35)',
      hill1: 'rgba(70, 42, 92, .7)', hill2: 'rgba(42, 30, 62, .88)',
      groundTop: '#566078', groundEdge: '#3e465c', groundFill: '#2f3547', pitFill: '#141722',
      style: 'city', weather: 'none'
    },
    {
      name: '霓虹夜城', icon: '🌙', mechanicTip: '间歇激光门 · 霓虹加速带',
      bossName: '赛博霓虹母舰', bossColor: '#ec4899', bossCore: '#22d3ee',
      skyTop: '#0b1026', skyBot: '#1f1d4e',
      sunColor: '#e2e8f0', sunGlow: 'rgba(148, 197, 255, .25)',
      hill1: 'rgba(30, 27, 75, .85)', hill2: 'rgba(18, 22, 54, .95)',
      groundTop: '#06b6d4', groundEdge: '#0891b2', groundFill: '#171a33', pitFill: '#070814',
      style: 'neon', weather: 'stars'
    },
    {
      name: '熔岩峡谷', icon: '🌋', mechanicTip: '崩塌焦岩 · 熔岩柱 · 陨石火球',
      bossName: '熔岩炼狱魔核', bossColor: '#dc2626', bossCore: '#fde047',
      skyTop: '#2b0f16', skyBot: '#992c1b',
      sunColor: '#fb923c', sunGlow: 'rgba(249, 115, 22, .35)',
      hill1: 'rgba(75, 26, 26, .82)', hill2: 'rgba(46, 17, 17, .94)',
      groundTop: '#5c4b47', groundEdge: '#3d302d', groundFill: '#2a201e', pitFill: '#ea580c',
      style: 'volcano', weather: 'embers'
    },
    {
      name: '极光雪原', icon: '❄️', mechanicTip: '极速冰面 · 坠落冰锥 · 极光气流',
      bossName: '极霜量子哨兵', bossColor: '#38bdf8', bossCore: '#a78bfa',
      skyTop: '#0d1b3e', skyBot: '#29487d',
      sunColor: '#f1f5f9', sunGlow: 'rgba(125, 211, 252, .28)',
      hill1: 'rgba(100, 140, 190, .55)', hill2: 'rgba(165, 200, 232, .75)',
      groundTop: '#eef6ff', groundEdge: '#bfdbfe', groundFill: '#64748b', pitFill: '#0f172a',
      style: 'aurora', weather: 'snow'
    },
  ];

  // ====== 颜色插值工具 ======
  function parseRGBA(str) {
    if (str.startsWith('#')) {
      let h = str.slice(1);
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      const n = parseInt(h, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
    }
    const m = str.match(/[\d.]+/g);
    return m ? [+m[0], +m[1], +m[2], m[3] !== undefined ? +m[3] : 1] : [255, 255, 255, 1];
  }
  SM.lerpColor = function (c1, c2, t) {
    if (t >= 0.999) return c2;
    if (t <= 0.001) return c1;
    const a = parseRGBA(c1), b = parseRGBA(c2);
    const r = Math.round(a[0] + (b[0] - a[0]) * t);
    const g = Math.round(a[1] + (b[1] - a[1]) * t);
    const bl = Math.round(a[2] + (b[2] - a[2]) * t);
    const al = +(a[3] + (b[3] - a[3]) * t).toFixed(3);
    return al >= 0.999 ? `rgb(${r},${g},${bl})` : `rgba(${r},${g},${bl},${al})`;
  };

  // ====== 安全持久化存储与版本无缝迁移 ======
  SM.store = {
    get(k, fallback) {
      try {
        const v = localStorage.getItem(k);
        return v === null ? fallback : JSON.parse(v);
      } catch { return fallback; }
    },
    set(k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
    }
  };

  function loadSave() {
    const legacyBest = (() => { try { return +localStorage.getItem('stickman_best') || 0; } catch { return 0; } })();
    const v2 = SM.store.get('stickman_v2_save', null);
    const v3 = SM.store.get('stickman_v3_save', null);
    const base = {
      best: Math.max(legacyBest, v2?.best || 0),
      bestTimed: 0,
      dailyBest: {}, // { 'YYYY-MM-DD': score }
      wallet: v2?.wallet || 0,
      unlockedSkins: Array.isArray(v2?.unlockedSkins) ? [...v2.unlockedSkins] : ['classic'],
      activeSkin: v2?.activeSkin || 'classic',
      upgrades: { dash: 0, magnet: 0, double: 0, shield: 0, fever: 0 },
      unlockedChips: ['none'],
      activeChip: 'none',
      achievements: [],
      lifetime: { totalCoins: 0, totalBossKills: 0, totalRuns: 0 },
      muted: v2?.muted || false,
      showGhost: true,
      mode: 'classic',
      difficulty: v2?.difficulty || 'normal',
      missions: v2?.missions || null,
    };
    if (v3) {
      return {
        ...base,
        ...v3,
        upgrades: { ...base.upgrades, ...(v3.upgrades || {}) },
        lifetime: { ...base.lifetime, ...(v3.lifetime || {}) },
        dailyBest: { ...(v3.dailyBest || {}) },
        unlockedSkins: Array.isArray(v3.unlockedSkins) ? v3.unlockedSkins : base.unlockedSkins,
        unlockedChips: Array.isArray(v3.unlockedChips) ? v3.unlockedChips : base.unlockedChips,
        achievements: Array.isArray(v3.achievements) ? v3.achievements : [],
      };
    }
    return base;
  }

  SM.saveData = loadSave();

  SM.persist = function () {
    SM.store.set('stickman_v3_save', SM.saveData);
    try { localStorage.setItem('stickman_best', String(SM.saveData.best)); } catch {}
  };

  // ====== 幽灵影子录像读写（轻量压缩，每条最多 ~2400 字节） ======
  SM.saveGhost = function (slotKey, scoreVal, samples) {
    if (!samples || samples.length < 6) return;
    SM.store.set('stickman_ghost_' + slotKey, { score: scoreVal, samples });
  };
  SM.loadGhost = function (slotKey) {
    return SM.store.get('stickman_ghost_' + slotKey, null);
  };

  SM.getSkin = function () {
    return SM.SKINS.find(s => s.id === SM.saveData.activeSkin) || SM.SKINS[0];
  };
  SM.getChip = function () {
    return SM.CHIPS.find(c => c.id === SM.saveData.activeChip) || SM.CHIPS[0];
  };
  SM.getUpgradeLv = function (id) {
    return SM.clamp(SM.saveData.upgrades?.[id] || 0, 0, 5);
  };

  SM.ensureMissions = function () {
    if (!Array.isArray(SM.saveData.missions) || SM.saveData.missions.length !== 3) {
      const pool = [...SM.MISSION_POOL].sort(() => Math.random() - 0.5);
      SM.saveData.missions = pool.slice(0, 3).map(m => ({ ...m, completed: false }));
      SM.persist();
    }
  };
  SM.ensureMissions();

  SM.rotateCompletedMissions = function () {
    const activeIds = new Set(SM.saveData.missions.filter(m => !m.completed).map(m => m.id));
    SM.saveData.missions = SM.saveData.missions.map(m => {
      if (!m.completed) return m;
      const candidates = SM.MISSION_POOL.filter(c => !activeIds.has(c.id) && c.id !== m.id);
      const next = SM.vpick(candidates.length ? candidates : SM.MISSION_POOL);
      activeIds.add(next.id);
      return { ...next, completed: false };
    });
    SM.persist();
  };
})();
