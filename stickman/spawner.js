(() => {
  const SM = (window.SM = window.SM || {});

  function addCoinArc(G, cx, cy, count = 5, spread = 28) {
    const half = (count - 1) / 2;
    for (let i = 0; i < count; i++) {
      const k = i - half;
      G.coins.push({ x: cx + k * spread, y: cy + k * k * 5.5, got: false });
    }
  }

  function addCoinLine(G, x0, y, count, gap = 30) {
    for (let i = 0; i < count; i++) G.coins.push({ x: x0 + i * gap, y, got: false });
  }

  function maybeSpawnPowerup(G, x, y, chance = 0.24) {
    const mod = G.dailyMod;
    const finalChance = mod?.powerBias ? Math.min(0.75, chance * 1.8) : chance;
    if (SM.rng() > finalChance) return;
    // 6 种差异化道具：护盾 / 磁铁 / 双倍 / 时间怀表 / 点金波 / 火箭喷射包
    const weights = [
      'shield', 'shield',
      'magnet', 'magnet',
      'double', 'double',
      'slowmo', 'slowmo',
      'midas',
      'jetpack',
    ];
    // Boss 战期间不刷喷射包，保持对决节奏
    const pool = G.boss ? weights.filter(k => k !== 'jetpack') : weights;
    const kind = SM.pick(pool);
    G.powerups.push({ x, y, kind, bob: SM.rand(0, 6.28), got: false });
  }

  SM.addCoinArc = addCoinArc;
  SM.addCoinLine = addCoinLine;
  SM.maybeSpawnPowerup = maybeSpawnPowerup;

  // ====== 喷射包高空波浪金币流 ======
  SM.spawnJetpackCoins = function (G) {
    const x = SM.W + 60;
    const baseY = SM.rand(92, 200);
    for (let i = 0; i < 6; i++) {
      const cy = SM.clamp(baseY + Math.sin(i * 0.85) * 34, 58, SM.GROUND - 90);
      G.coins.push({ x: x + i * 36, y: cy, got: false });
    }
    G.nextSpawn = 250;
  };

  // ====== 场景专属 + 经典组合生成器 ======
  SM.spawnPattern = function (G) {
    // 喷射包无敌飞行期间只刷高空金币流
    if (G.player.jetpackTimer > 0) {
      SM.spawnJetpackCoins(G);
      return;
    }

    // Boss 战期间降低地面复杂度，多刷可互动踏板与弹簧辅助反击
    if (G.boss && G.boss.state === 'fight') {
      spawnBossArenaPattern(G);
      return;
    }

    const x = SM.W + 70;
    const lvl = G.level;
    const diff = SM.DIFFS[SM.saveData.difficulty] || SM.DIFFS.normal;
    const biome = SM.BIOMES[(lvl - 1) % SM.BIOMES.length];
    const mod = G.dailyMod;

    // 基础通用池
    const pool = ['crate', 'hurdle', 'beam', 'pit', 'highRoute', 'springSky', 'crateAlley', 'bird'];
    if (lvl >= 2) pool.push('tall', 'rhythm', 'birdWave', 'saw', 'stairPit', 'skyChain');
    if (lvl >= 3) pool.push('spikes', 'skyChain', 'saw', 'rhythm');

    // 注入当前场景专属机关（大幅提高场景辨识度！）
    if (biome.style === 'meadow') {
      pool.push('mushroomRun', 'mushroomRun', 'windSprint', 'mushroomRun');
    } else if (biome.style === 'city') {
      pool.push('railGrind', 'railGrind', 'updraftSky', 'railGrind');
    } else if (biome.style === 'neon') {
      pool.push('laserGate', 'laserGate', 'neonBoost', 'laserGate', 'railGrind');
    } else if (biome.style === 'volcano') {
      pool.push('lavaPit', 'lavaPit', 'crumbleRun', 'fireballRain', 'crumbleRun');
    } else if (biome.style === 'aurora') {
      pool.push('iceSlide', 'iceSlide', 'icicleRun', 'auroraUpdraft', 'icicleRun');
    }

    // 每日词条偏置
    if (mod?.skyBias) pool.push('skyChain', 'stairPit', 'springSky', 'railGrind', 'skyChain');
    if (mod?.birdBias) pool.push('bird', 'birdWave', 'skyChain', 'birdWave', 'bird');
    if (mod?.crateBias) pool.push('crateAlley', 'crateAlley', 'crate', 'hurdle');

    const t = SM.pick(pool);
    const GROUND = SM.GROUND;
    const speed = G.speed;
    let width = 0;

    switch (t) {
      case 'crate': {
        const w = SM.randInt(34, 46), h = SM.randInt(38, 54);
        G.obstacles.push({ type: 'box', x, y: GROUND - h, w, h, breakable: true, minDist: Infinity });
        width = w;
        if (SM.rng() < 0.55) addCoinArc(G, x + w / 2, GROUND - h - 72);
        break;
      }
      case 'tall': {
        const w = SM.randInt(36, 46), h = SM.randInt(92, 114);
        G.obstacles.push({ type: 'box', x, y: GROUND - h, w, h, tall: true, breakable: false, minDist: Infinity });
        width = w;
        addCoinArc(G, x + w / 2, GROUND - h - 55, 3, 28);
        maybeSpawnPowerup(G, x + w / 2, GROUND - h - 98, 0.28);
        break;
      }
      case 'hurdle': {
        const w = 16, h = SM.randInt(48, 64);
        G.obstacles.push({ type: 'hurdle', x, y: GROUND - h, w, h, breakable: true, minDist: Infinity });
        width = w;
        if (SM.rng() < 0.45) addCoinArc(G, x + w / 2, GROUND - h - 66, 3, 28);
        break;
      }
      case 'spikes': {
        const w = SM.randInt(64, 102), h = 24;
        G.obstacles.push({ type: 'spikes', x, y: GROUND - h, w, h, breakable: false, minDist: Infinity });
        width = w;
        addCoinArc(G, x + w / 2, GROUND - 118, 5, 26);
        break;
      }
      case 'beam': {
        const w = SM.randInt(58, 96);
        G.obstacles.push({ type: 'beam', x, y: 0, w, h: GROUND - 40, breakable: false, minDist: Infinity });
        width = w;
        addCoinLine(G, x + 10, GROUND - 18, 3, 30);
        break;
      }
      case 'bird': {
        const high = SM.rng() < 0.48;
        const y = high ? GROUND - 66 : GROUND - 34;
        G.obstacles.push({ type: 'bird', x, y: y - 12, w: 42, h: 24, flap: 0, high, vx: SM.rand(65, 135), breakable: true, minDist: Infinity });
        width = 42;
        if (!high) addCoinArc(G, x + 20, GROUND - 115, 3, 26);
        break;
      }
      case 'pit': {
        const w = SM.randInt(78, 92 + Math.min(lvl, 5) * 14);
        G.pits.push({ x, w });
        width = w;
        addCoinArc(G, x + w / 2, GROUND - 112, 5, 26);
        break;
      }
      case 'saw': {
        const r = 20;
        const baseY = GROUND - 54;
        G.obstacles.push({
          type: 'saw', x, y: baseY - r, w: r * 2, h: r * 2,
          baseY, amp: 28, phase: SM.rand(0, 6.28), rot: 0, breakable: false, minDist: Infinity
        });
        width = r * 2;
        addCoinArc(G, x + r, GROUND - 138, 3, 30);
        break;
      }
      case 'highRoute': {
        const pw = SM.randInt(175, 235);
        const py = GROUND - SM.randInt(86, 102);
        G.platforms.push({ x: x + 20, y: py, w: pw, h: 14, kind: 'normal' });
        addCoinLine(G, x + 42, py - 24, Math.floor((pw - 30) / 34), 34);
        maybeSpawnPowerup(G, x + 20 + pw / 2, py - 52, 0.42);
        if (SM.rng() < 0.5) {
          G.obstacles.push({ type: 'spikes', x: x + 65, y: GROUND - 24, w: Math.min(100, pw - 70), h: 24, breakable: false, minDist: Infinity });
        } else {
          G.obstacles.push({ type: 'box', x: x + 75, y: GROUND - 46, w: 42, h: 46, breakable: true, minDist: Infinity });
          G.obstacles.push({ type: 'box', x: x + 150, y: GROUND - 46, w: 42, h: 46, breakable: true, minDist: Infinity });
        }
        width = pw + 40;
        break;
      }
      case 'springSky': {
        G.obstacles.push({ type: 'spring', x, y: GROUND - 18, w: 40, h: 18, anim: 0, minDist: Infinity });
        const platX = x + Math.max(160, speed * 0.42);
        const platW = Math.max(220, Math.round(speed * 0.38));
        const platY = GROUND - 172;
        G.platforms.push({ x: platX, y: platY, w: platW, h: 14, kind: 'normal' });
        addCoinArc(G, x + (platX - x) * 0.52, GROUND - 190, 3, 30);
        addCoinLine(G, platX + 24, platY - 24, Math.max(5, Math.floor((platW - 36) / 38)), 38);
        maybeSpawnPowerup(G, platX + platW - 38, platY - 52, 0.55);
        G.pits.push({ x: platX + 25, w: Math.min(140, platW - 60) });
        width = (platX - x) + platW + 20;
        break;
      }
      case 'crateAlley': {
        const n = SM.randInt(2, 3);
        const gap = 82;
        for (let i = 0; i < n; i++) {
          const h = SM.randInt(40, 52);
          G.obstacles.push({ type: 'box', x: x + i * gap, y: GROUND - h, w: 38, h, breakable: true, minDist: Infinity });
        }
        addCoinLine(G, x + 12, GROUND - 78, n + 2, 38);
        width = (n - 1) * gap + 48;
        break;
      }
      case 'rhythm': {
        const step = Math.max(195, speed * 0.44);
        G.obstacles.push({ type: 'box', x, y: GROUND - 44, w: 38, h: 44, breakable: true, minDist: Infinity });
        G.obstacles.push({ type: 'beam', x: x + step, y: 0, w: 72, h: GROUND - 40, breakable: false, minDist: Infinity });
        addCoinLine(G, x + step + 8, GROUND - 18, 3, 28);
        G.obstacles.push({ type: 'bird', x: x + step * 2 + 60, y: GROUND - 46, w: 42, h: 24, flap: 0, high: false, vx: 80, breakable: true, minDist: Infinity });
        width = step * 2 + 110;
        break;
      }
      case 'birdWave': {
        const step = Math.max(190, speed * 0.42);
        G.obstacles.push({ type: 'bird', x, y: GROUND - 78, w: 42, h: 24, flap: 0, high: true, vx: 90, breakable: true, minDist: Infinity });
        G.obstacles.push({ type: 'bird', x: x + step, y: GROUND - 46, w: 42, h: 24, flap: 1.5, high: false, vx: 90, breakable: true, minDist: Infinity });
        width = step + 60;
        break;
      }
      case 'stairPit': {
        const p1w = 115, p2w = 135;
        const p1x = x + 15, p2x = x + 180;
        G.platforms.push({ x: p1x, y: GROUND - 72, w: p1w, h: 14, kind: 'normal' });
        G.platforms.push({ x: p2x, y: GROUND - 134, w: p2w, h: 14, kind: 'normal' });
        G.pits.push({ x: x + 40, w: 260 });
        addCoinLine(G, p1x + 18, GROUND - 96, 3, 34);
        addCoinLine(G, p2x + 20, GROUND - 158, 4, 32);
        maybeSpawnPowerup(G, p2x + p2w / 2, GROUND - 184, 0.52);
        width = 330;
        break;
      }

      // ====== 新增高空连招路线：连续踩鸟 + 高台宝箱 ======
      case 'skyChain': {
        const p1x = x, p1w = 130;
        G.platforms.push({ x: p1x, y: GROUND - 88, w: p1w, h: 14, kind: 'normal' });
        addCoinLine(G, p1x + 18, GROUND - 114, 3, 34);
        // 空中三连鸟（慢速横向飞行，极适合连踩刷“空中飞人”成就！）
        const step = 128;
        for (let i = 0; i < 3; i++) {
          const bx = p1x + p1w + 48 + i * step;
          const by = GROUND - 115 - (i % 2) * 26;
          G.obstacles.push({ type: 'bird', x: bx, y: by, w: 42, h: 24, flap: i * 1.1, high: true, vx: 22, breakable: true, minDist: Infinity });
          G.coins.push({ x: bx + 20, y: by - 36, got: false });
        }
        const endPlatX = p1x + p1w + 48 + 3 * step + 10;
        G.platforms.push({ x: endPlatX, y: GROUND - 120, w: 145, h: 14, kind: 'normal' });
        maybeSpawnPowerup(G, endPlatX + 72, GROUND - 156, 0.72);
        addCoinLine(G, endPlatX + 20, GROUND - 144, 4, 32);
        // 地面放稳妥普通障碍作为下路线
        G.obstacles.push({ type: 'box', x: p1x + 180, y: GROUND - 44, w: 40, h: 44, breakable: true, minDist: Infinity });
        G.obstacles.push({ type: 'hurdle', x: p1x + 360, y: GROUND - 54, w: 16, h: 54, breakable: true, minDist: Infinity });
        width = (endPlatX - x) + 165;
        break;
      }

      // ====== ☀️ 晴空草原专属：弹跳蘑菇 & 顺风气流 ======
      case 'mushroomRun': {
        G.obstacles.push({ type: 'mushroom', x: x + 10, y: GROUND - 28, w: 46, h: 28, anim: 0, minDist: Infinity });
        addCoinArc(G, x + 130, GROUND - 152, 5, 28);
        G.obstacles.push({ type: 'box', x: x + 125, y: GROUND - 48, w: 44, h: 48, breakable: true, minDist: Infinity });
        const m2x = x + 235;
        G.obstacles.push({ type: 'mushroom', x: m2x, y: GROUND - 28, w: 46, h: 28, anim: 0, minDist: Infinity });
        const px = m2x + 120;
        G.platforms.push({ x: px, y: GROUND - 146, w: 165, h: 14, kind: 'normal' });
        addCoinLine(G, px + 22, GROUND - 170, 4, 34);
        maybeSpawnPowerup(G, px + 82, GROUND - 202, 0.45);
        width = (px - x) + 180;
        break;
      }
      case 'windSprint': {
        const zw = 270;
        G.zones.push({ type: 'wind', x, y: GROUND - 160, w: zw, h: 160 });
        G.pits.push({ x: x + 95, w: 118 });
        addCoinArc(G, x + 150, GROUND - 128, 6, 30);
        G.obstacles.push({ type: 'box', x: x + zw + 26, y: GROUND - 44, w: 40, h: 44, breakable: true, minDist: Infinity });
        width = zw + 80;
        break;
      }

      // ====== 🌅 黄昏都市专属：高架滑轨 & 上升风柱 ======
      case 'railGrind': {
        const rw = SM.randInt(220, 320);
        const ry = GROUND - SM.randInt(78, 108);
        G.platforms.push({ x: x + 16, y: ry, w: rw, h: 10, kind: 'rail' });
        addCoinLine(G, x + 36, ry - 26, Math.floor((rw - 24) / 36), 36);
        // 轨下设置地刺或木箱，上轨高速滑行超爽！
        G.obstacles.push({ type: 'spikes', x: x + 75, y: GROUND - 24, w: Math.min(110, rw - 90), h: 24, breakable: false, minDist: Infinity });
        // 轨尾放一只低飞鸟，起跳可直接踩踏衔接
        G.obstacles.push({ type: 'bird', x: x + rw + 68, y: ry - 26, w: 42, h: 24, flap: 0, high: true, vx: 55, breakable: true, minDist: Infinity });
        maybeSpawnPowerup(G, x + rw + 20, ry - 64, 0.38);
        width = rw + 120;
        break;
      }
      case 'updraftSky': {
        G.zones.push({ type: 'updraft', x: x + 10, y: GROUND - 230, w: 92, h: 230, style: 'city' });
        const px = x + 145, pw = 190, py = GROUND - 166;
        G.platforms.push({ x: px, y: py, w: pw, h: 14, kind: 'normal' });
        addCoinLine(G, px + 22, py - 24, 5, 34);
        maybeSpawnPowerup(G, px + pw - 36, py - 56, 0.5);
        G.obstacles.push({ type: 'box', x: x + 185, y: GROUND - 50, w: 42, h: 50, breakable: true, minDist: Infinity });
        width = (px - x) + pw + 25;
        break;
      }

      // ====== 🌙 霓虹夜城专属：间歇激光门 & 加速带 ======
      case 'laserGate': {
        const highGap = SM.rng() < 0.5;
        // highGap=true: 下方激光需跳或趁熄灭过；highGap=false: 上方激光需滑铲或趁熄灭过
        const ly = highGap ? GROUND - 66 : 24;
        const lh = highGap ? 66 : (GROUND - 64);
        G.obstacles.push({
          type: 'laser', x: x + 20, y: ly, w: 18, h: lh,
          phase: SM.rand(0, 2.8), period: 2.8, highGap, breakable: false, minDist: Infinity
        });
        if (highGap) addCoinArc(G, x + 29, GROUND - 122, 3, 28);
        else addCoinLine(G, x + 4, GROUND - 18, 3, 28);
        // 第二个激光间隔一定距离
        if (lvl >= 3 && SM.rng() < 0.55) {
          const x2 = x + 220;
          const h2 = !highGap;
          G.obstacles.push({
            type: 'laser', x: x2, y: h2 ? GROUND - 66 : 24, w: 18, h: h2 ? 66 : (GROUND - 64),
            phase: SM.rand(0, 2.8), period: 2.8, highGap: h2, breakable: false, minDist: Infinity
          });
          width = 250;
        } else {
          width = 70;
        }
        break;
      }
      case 'neonBoost': {
        G.obstacles.push({ type: 'boostPad', x, y: GROUND - 8, w: 74, h: 8, triggered: false, minDist: Infinity });
        // 加速带后接一排爽碎木箱！
        for (let i = 0; i < 3; i++) {
          G.obstacles.push({ type: 'box', x: x + 150 + i * 74, y: GROUND - 46, w: 38, h: 46, breakable: true, minDist: Infinity });
        }
        addCoinLine(G, x + 90, GROUND - 78, 6, 38);
        width = 390;
        break;
      }

      // ====== 🌋 熔岩峡谷专属：喷发熔岩柱、崩塌焦岩、火球 ======
      case 'lavaPit': {
        const pw = SM.randInt(106, 138);
        G.pits.push({ x, w: pw });
        G.obstacles.push({
          type: 'lavaGeyser', x: x + pw / 2 - 18, y: GROUND, w: 36, h: 0,
          maxH: 132, phase: SM.rand(0, 2.9), period: 2.9, breakable: false, minDist: Infinity
        });
        addCoinArc(G, x + pw / 2, GROUND - 152, 5, 28);
        width = pw + 24;
        break;
      }
      case 'crumbleRun': {
        const p1x = x + 10, p2x = x + 165, p3x = x + 320;
        G.pits.push({ x: x + 28, w: 380 });
        G.platforms.push({ x: p1x, y: GROUND - 72, w: 112, h: 14, kind: 'crumble', shakeTimer: 0, crumbling: false, broken: false });
        G.platforms.push({ x: p2x, y: GROUND - 116, w: 112, h: 14, kind: 'crumble', shakeTimer: 0, crumbling: false, broken: false });
        G.platforms.push({ x: p3x, y: GROUND - 84, w: 118, h: 14, kind: 'crumble', shakeTimer: 0, crumbling: false, broken: false });
        addCoinLine(G, p1x + 18, GROUND - 96, 3, 32);
        addCoinLine(G, p2x + 18, GROUND - 140, 3, 32);
        maybeSpawnPowerup(G, p3x + 56, GROUND - 122, 0.55);
        width = 455;
        break;
      }
      case 'fireballRain': {
        for (let i = 0; i < 2; i++) {
          G.obstacles.push({
            type: 'fireball', x: x + 90 + i * 190, y: -30 - i * 55, w: 28, h: 28,
            vx: -115, vy: 225, breakable: true, minDist: Infinity
          });
        }
        G.obstacles.push({ type: 'box', x: x + 20, y: GROUND - 44, w: 38, h: 44, breakable: true, minDist: Infinity });
        addCoinArc(G, x + 140, GROUND - 105, 4, 32);
        width = 270;
        break;
      }

      // ====== ❄️ 极光雪原专属：冰面滑行、预警冰锥、极光上升气流 ======
      case 'iceSlide': {
        const iw = 290;
        G.zones.push({ type: 'ice', x, y: GROUND - 4, w: iw, h: 10 });
        G.obstacles.push({ type: 'beam', x: x + 78, y: 0, w: 92, h: GROUND - 40, breakable: false, minDist: Infinity });
        addCoinLine(G, x + 36, GROUND - 18, 6, 34);
        G.obstacles.push({ type: 'hurdle', x: x + iw - 18, y: GROUND - 50, w: 16, h: 50, breakable: true, minDist: Infinity });
        width = iw + 30;
        break;
      }
      case 'icicleRun': {
        const count = 2 + (lvl >= 5 ? 1 : 0);
        for (let i = 0; i < count; i++) {
          G.obstacles.push({
            type: 'icicle', x: x + i * 145, y: 0, w: 24, h: 50,
            state: 'hang', vy: 0, timer: 0, breakable: true, minDist: Infinity
          });
        }
        addCoinLine(G, x + 48, GROUND - 48, count + 2, 42);
        width = (count - 1) * 145 + 65;
        break;
      }
      case 'auroraUpdraft': {
        G.zones.push({ type: 'updraft', x: x + 15, y: GROUND - 240, w: 96, h: 240, style: 'aurora' });
        const px = x + 150, pw = 210, py = GROUND - 172;
        G.platforms.push({ x: px, y: py, w: pw, h: 14, kind: 'normal' });
        addCoinArc(G, px + pw / 2, py - 38, 5, 32);
        maybeSpawnPowerup(G, px + pw / 2, py - 76, 0.52);
        G.pits.push({ x: x + 135, w: 175 });
        width = (px - x) + pw + 25;
        break;
      }
    }

    // 平地偶发道具
    if (SM.rng() < (mod?.powerBias ? 0.28 : 0.16)) {
      maybeSpawnPowerup(G, x + width + 78, GROUND - SM.randInt(56, 120), 1);
    }

    const minGap = (speed * 0.64 + 130) * diff.gapMul;
    const maxGap = (speed * 1.26 + 220) * diff.gapMul;
    G.nextSpawn = width + SM.rand(minGap, maxGap);
  };

  // ====== Boss 战专属场地节奏（提供踏板/弹簧/金币，让玩家专注躲弹+弹反） ======
  function spawnBossArenaPattern(G) {
    const x = SM.W + 70;
    const GROUND = SM.GROUND;
    const r = SM.rng();
    let width = 120;
    if (r < 0.38) {
      // 中空踏板，方便躲导弹和踩反击球
      G.platforms.push({ x, y: GROUND - 94, w: 150, h: 14, kind: 'normal' });
      addCoinLine(G, x + 22, GROUND - 118, 3, 36);
      width = 165;
    } else if (r < 0.68) {
      // 弹簧跳板（高空踩反击球超帅）
      G.obstacles.push({ type: 'spring', x, y: GROUND - 18, w: 40, h: 18, anim: 0, minDist: Infinity });
      addCoinArc(G, x + 90, GROUND - 160, 4, 30);
      width = 110;
    } else {
      // 单个可破木箱 + 偶发护盾/怀表
      G.obstacles.push({ type: 'box', x, y: GROUND - 44, w: 38, h: 44, breakable: true, minDist: Infinity });
      maybeSpawnPowerup(G, x + 110, GROUND - 95, 0.36);
      width = 120;
    }
    G.nextSpawn = width + SM.rand(240, 340);
  }

  // ====== 启动场景 Boss 战 ======
  SM.spawnBoss = function (G, biomeIdx) {
    const b = SM.BIOMES[biomeIdx % SM.BIOMES.length];
    const hp = 3 + Math.min(2, Math.floor((G.level - 1) / 5));
    G.boss = {
      biomeIdx: biomeIdx % SM.BIOMES.length,
      name: b.bossName,
      color: b.bossColor,
      coreColor: b.bossCore,
      x: SM.W + 130,
      targetX: SM.W - 118,
      y: SM.GROUND - 145,
      baseY: SM.GROUND - 145,
      hp,
      maxHp: hp,
      state: 'enter', // enter | fight | dying | leave
      timer: 0,
      maxTime: 22,
      attackCd: 1.35,
      attackCount: 0,
      flashTimer: 0,
      phase: 0,
    };
    SM.sfx.bossWarn();
    G.floatTexts.push({
      x: SM.W / 2, y: 108,
      text: `⚠️ Boss 来袭：${b.bossName}！冲刺/踩踏反弹青色能量球！`,
      life: 2.8, max: 2.8, banner: true, pop: 1.35
    });
  };
})();
