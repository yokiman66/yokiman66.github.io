(() => {
  const SM = (window.SM = window.SM || {});

  const $ = id => document.getElementById(id);

  // ====== 全局游戏状态容器 SM.G ======
  const G = (SM.G = {
    state: 'menu', // menu | play | pause | card | over
    mode: 'classic',
    dailyMod: null,
    player: null,
    obstacles: [], platforms: [], zones: [], coins: [], powerups: [],
    particles: [], pits: [], clouds: [], floatTexts: [], afterimages: [], shockwaves: [], ambient: [],
    debris: [], sparks: [], slashWaves: [], groundCracks: [], eyeTrail: [], fgProps: [], speedLines: [],
    projectiles: [], boss: null,
    stars: Array.from({ length: 42 }, () => ({ x: SM.vrand(-60, SM.W + 60), y: SM.vrand(-20, SM.GROUND - 70), r: SM.vrand(0.8, 2.2), p: SM.vrand(0, 6.28) })),
    speed: 385, distance: 0, score: 0, bonusScore: 0, nextSpawn: 540, time: 0, runClock: 0,
    shake: 0, level: 1, flash: 0, flashColor: null, hitStop: 0,
    combo: 0, comboFrac: 0, comboTimer: 0, fever: 0, feverTimer: 0,
    dashCharges: 2, maxDashCharges: 2, dashTimer: 0, dashCooldown: 0,
    coyoteTimer: 0, jumpBuffer: 0,
    camZoom: 1, camKickX: 0, camKickY: 0, camKickVx: 0, camKickVy: 0, camTilt: 0, camPanY: 0,
    timeScale: 1, slowmoTimer: 0,
    impactTimer: 0, impactStyle: 'invert', rgbSplit: 0,
    prevBiomeIdx: 0, biomeBlend: 1, biomeWave: 0,
    hudPop: { score: 0, combo: 0, fever: 0 },
    timedLeft: 60,
    nextBossDist: 8200,
    pendingCardDelay: 0,
    pendingCardChoices: [],
    perks: {},
    reviveAvailable: false,
    runStats: {},
    completedThisRun: [],
    unlockedAchThisRun: [],
    ghostRecord: [],
    ghostSampleTimer: 0,
    ghostPlayback: null,
    ghostState: { visible: false, dist: 0, y: SM.GROUND, st: 0 },
  });

  G.clouds = Array.from({ length: 6 }, () => ({ x: SM.vrand(0, SM.W), y: SM.vrand(22, 138), s: SM.vrand(0.65, 1.35) }));
  G.ambient = Array.from({ length: 28 }, () => ({ x: SM.vrand(0, SM.W), y: SM.vrand(0, SM.GROUND), vy: SM.vrand(25, 70), vx: SM.vrand(-25, 15), r: SM.vrand(1.5, 3.5) }));

  function makeFgProps() {
    const arr = [];
    for (let x = -60; x < SM.W + 260; x += SM.vrand(115, 210)) {
      arr.push({ x, w: SM.vrand(24, 52), h: SM.vrand(20, 40), seed: Math.random() });
    }
    return arr;
  }

  // ====== 几何与碰撞工具 ======
  function playerBox() {
    const p = G.player;
    if (p.sliding) return { x: p.x - 19, y: p.y - 23, w: 38, h: 22 };
    return { x: p.x - 9, y: p.y - 62, w: 18, h: 60 };
  }
  function obstacleBox(o) {
    if (o.type === 'bird') return { x: o.x + 4, y: o.y + 4, w: o.w - 8, h: o.h - 8 };
    if (o.type === 'spikes') return { x: o.x + 5, y: o.y + 7, w: o.w - 10, h: o.h - 7 };
    if (o.type === 'hurdle') return { x: o.x - 1, y: o.y + 2, w: o.w + 2, h: o.h - 2 };
    if (o.type === 'saw') return { x: o.x + 5, y: o.y + 5, w: o.w - 10, h: o.h - 10 };
    if (o.type === 'laser') return { x: o.x + 4, y: o.y + 4, w: o.w - 8, h: o.h - 8 };
    if (o.type === 'fireball') return { x: o.x + 4, y: o.y + 4, w: o.w - 8, h: o.h - 8 };
    if (o.type === 'icicle') return { x: o.x + 4, y: o.y + 4, w: o.w - 8, h: o.h - 8 };
    return { x: o.x + 2, y: o.y + 2, w: o.w - 4, h: o.h - 4 };
  }
  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  function rectDist(a, b) {
    const dx = Math.max(0, Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w)));
    const dy = Math.max(0, Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h)));
    return Math.hypot(dx, dy);
  }
  SM.overPit = function (gRef, x) {
    for (const pt of gRef.pits) if (x > pt.x + 8 && x < pt.x + pt.w - 8) return pt;
    return null;
  };

  // ====== 镜头与粒子特效 ======
  function kickCamera(kx, ky, zoomAdd = 0, tiltAdd = 0) {
    G.camKickVx += kx;
    G.camKickVy += ky;
    G.camZoom = SM.clamp(G.camZoom + zoomAdd, 0.90, 1.12);
    G.camTilt = SM.clamp(G.camTilt + tiltAdd, -0.045, 0.045);
  }
  function triggerSlowmo(dur = 0.11, scaleTo = 0.36) {
    G.slowmoTimer = Math.max(G.slowmoTimer, dur);
    G.timeScale = Math.min(G.timeScale, scaleTo);
  }
  function dust(x, y, n, color = '#c9a878') {
    for (let i = 0; i < n; i++) {
      G.particles.push({ x: x + SM.vrand(-10, 10), y, vx: SM.vrand(-170, 50), vy: SM.vrand(-130, -20), life: 0.42, max: 0.42, c: color, r: SM.vrand(2, 4.2) });
    }
  }
  function burstDebris(x, y, color, count = 16) {
    for (let i = 0; i < count; i++) {
      G.particles.push({ x: x + SM.vrand(-12, 12), y: y + SM.vrand(-12, 12), vx: SM.vrand(-120, 340), vy: SM.vrand(-340, 80), life: SM.vrand(0.4, 0.72), max: 0.72, c: color, r: SM.vrand(2.5, 5.5) });
    }
  }
  function spawnSparks(x, y, color, count = 12, maxSpd = 380, baseAng = null, spread = Math.PI * 2) {
    for (let i = 0; i < count; i++) {
      const ang = baseAng === null ? SM.vrand(0, Math.PI * 2) : baseAng + SM.vrand(-spread / 2, spread / 2);
      const spd = SM.vrand(maxSpd * 0.38, maxSpd);
      G.sparks.push({
        x: x + SM.vrand(-6, 6), y: y + SM.vrand(-6, 6),
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        life: SM.vrand(0.18, 0.36), max: 0.36, c: color, w: SM.vrand(1.6, 3.2)
      });
    }
  }
  function spawnBountyCoins(x, y, count = 2) {
    for (let i = 0; i < count; i++) {
      G.coins.push({
        x: x + SM.vrand(-18, 28),
        y: SM.clamp(y + SM.vrand(-44, -10), 40, SM.GROUND - 18),
        got: false
      });
    }
  }

  function spawnObstacleShatter(o, accentCol = null) {
    const cx = o.x + o.w / 2, cy = o.y + Math.min(o.h, 70) / 2;
    G.shockwaves.push({ x: cx, y: cy, r: 8, maxR: 86, life: 0.26, max: 0.26, c: accentCol || '#fde047' });
    G.slashWaves.push({ x: cx + 8, y: cy, r: 14, maxR: 78, life: 0.22, max: 0.22, c: accentCol || '#ffffff', ang: SM.vrand(-0.25, 0.25), span: 1.5, thick: 6 });

    if (o.type === 'box' && !o.tall) {
      for (let i = 0; i < 9; i++) {
        G.debris.push({
          shape: 'plank', x: cx + SM.vrand(-12, 12), y: cy + SM.vrand(-14, 14),
          w: SM.vrand(13, 26), h: SM.vrand(5, 8.5),
          vx: SM.vrand(40, 460), vy: SM.vrand(-390, -30),
          rot: SM.vrand(0, 6.28), rotV: SM.vrand(-18, 18), grav: 1380, bounce: 0.42,
          c: SM.vpick(['#e59a46', '#d97706', '#b45309']), border: '#5c2d06',
          life: SM.vrand(0.55, 0.88), max: 0.88
        });
      }
      spawnSparks(cx, cy, accentCol || '#fbbf24', 18, 440, -0.18, 1.9);
      burstDebris(cx, cy, '#f59e0b', 10);
    } else if (o.type === 'hurdle') {
      for (let i = 0; i < 8; i++) {
        G.debris.push({
          shape: 'plank', x: cx + SM.vrand(-6, 6), y: o.y + SM.vrand(4, o.h - 4),
          w: SM.vrand(14, 24), h: 6,
          vx: SM.vrand(60, 470), vy: SM.vrand(-360, -20),
          rot: SM.vrand(0, 6.28), rotV: SM.vrand(-20, 20), grav: 1350, bounce: 0.45,
          c: i % 2 === 0 ? '#ef4444' : '#f8fafc', border: '#7f1d1d',
          life: SM.vrand(0.5, 0.82), max: 0.82
        });
      }
      spawnSparks(cx, cy, accentCol || '#fca5a5', 16, 420, -0.15, 1.8);
    } else if (o.type === 'bird') {
      const cols = o.high ? ['#c084fc', '#9333ea', '#f3e8ff'] : ['#fb923c', '#f97316', '#fde047'];
      for (let i = 0; i < 12; i++) {
        G.debris.push({
          shape: 'feather', x: cx + SM.vrand(-12, 12), y: cy + SM.vrand(-8, 8),
          w: SM.vrand(10, 16), h: SM.vrand(3.5, 5.5),
          vx: SM.vrand(-160, 280), vy: SM.vrand(-260, 60),
          rot: SM.vrand(0, 6.28), rotV: SM.vrand(-9, 9), grav: 320, drag: 3.2, sway: SM.vrand(0, 6.28),
          c: SM.vpick(cols), life: SM.vrand(0.6, 0.95), max: 0.95
        });
      }
      spawnSparks(cx, cy, accentCol || cols[0], 14, 340);
    } else {
      const cols = o.type === 'icicle' ? ['#bae6fd', '#38bdf8', '#ffffff']
        : (o.type === 'fireball' ? ['#fde047', '#f97316', '#ef4444'] : ['#cbd5e1', '#64748b', accentCol || '#fde047']);
      for (let i = 0; i < 9; i++) {
        G.debris.push({
          shape: 'shard', x: cx + SM.vrand(-10, 10), y: cy + SM.vrand(-14, 14),
          r: SM.vrand(5, 9.5), vx: SM.vrand(20, 440), vy: SM.vrand(-380, 20),
          rot: SM.vrand(0, 6.28), rotV: SM.vrand(-16, 16), grav: 1450, bounce: 0.38,
          c: SM.vpick(cols), life: SM.vrand(0.5, 0.8), max: 0.8
        });
      }
      spawnSparks(cx, cy, accentCol || cols[0], 18, 450);
    }
  }

  // ====== 空中速降重砸（含范围破障 + 反跳窗口 + 肉鸽强化联动） ======
  function spawnGroundSlam(x, y, onPlat = false) {
    const b = SM.getBiome(G);
    const slamLv = G.perks.slam_master || 0;
    const rangeAhead = 140 + slamLv * 90;
    const rangeBehind = 85 + slamLv * 40;

    G.player.squashX = 1.42; G.player.squashY = 0.66;
    G.player.slamBounceWindow = 0.21; // 落地 0.21s 内起跳触发超强重砸反跳！
    G.shake = Math.max(G.shake, 9 + slamLv * 2);
    G.rgbSplit = Math.max(G.rgbSplit, 3.8);
    kickCamera(0, -175, 0.028, 0);
    SM.sfx.slam();
    G.shockwaves.push({ x, y: y - 2, r: 10, maxR: rangeAhead, life: 0.32, max: 0.32, c: onPlat ? '#7dd3fc' : '#fb923c', ellipY: 0.28 });

    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      G.particles.push({
        x: x + side * SM.vrand(4, 18), y: y - 2,
        vx: side * SM.vrand(90, 310), vy: SM.vrand(-120, -15),
        life: 0.42, max: 0.42, c: onPlat ? '#dbeafe' : b.groundTop, r: SM.vrand(2.5, 5)
      });
    }
    for (let i = 0; i < 7; i++) {
      G.debris.push({
        shape: 'shard', x: x + SM.vrand(-14, 14), y: y - 4,
        r: SM.vrand(3.5, 6.5), vx: SM.vrand(-220, 240), vy: SM.vrand(-310, -110),
        rot: SM.vrand(0, 6.28), rotV: SM.vrand(-16, 16), grav: 1500, bounce: 0.45,
        c: onPlat ? '#94a3b8' : b.groundEdge, life: SM.vrand(0.42, 0.68), max: 0.68
      });
    }
    spawnSparks(x, y - 3, onPlat ? '#38bdf8' : '#fbbf24', 14, 340, -Math.PI / 2, 2.3);
    if (!onPlat) {
      const branches = Array.from({ length: 5 }, (_, i) => ({
        dx1: (i - 2) * SM.vrand(9, 15), dy1: SM.vrand(4, 10),
        dx2: (i - 2) * SM.vrand(18, 28), dy2: SM.vrand(10, 22)
      }));
      G.groundCracks.push({ x, y, life: 1.1, max: 1.1, branches });
    }

    // 实战收益：冲击波震碎范围内可破坏障碍！
    let smashed = 0;
    for (const o of G.obstacles) {
      if (o.dead || !o.breakable) continue;
      const ox = o.x + o.w / 2;
      const oy = o.y + o.h / 2;
      if (ox >= x - rangeBehind && ox <= x + rangeAhead && Math.abs(oy - y) < 125) {
        o.dead = true;
        smashed++;
        G.runStats.smashes += 1;
        spawnObstacleShatter(o, '#fb923c');
        if (SM.saveData.activeChip === 'bounty') spawnBountyCoins(ox, oy, 2);
      }
    }
    if (smashed > 0) {
      G.runStats.slamPlays += smashed;
      G.hitStop = Math.max(G.hitStop, 0.036);
      const smashMul = G.dailyMod?.smashMul || 1;
      addCombo(smashed, 14 * smashed, 0.25 * smashed);
      addBonus(115 * smashed * smashMul, x + 28, y - 66, `☄️ 震碎×${smashed}!`, '#fb923c');
      SM.sfx.smash();
    }
    if (slamLv > 0) {
      G.dashCharges = Math.min(G.maxDashCharges, G.dashCharges + 0.5 * slamLv);
      updateDashBtn();
    }
    checkMissionsAndAchievements();
  }

  // ====== 连击、狂热与加分 ======
  SM.getScoreMultiplier = function (gRef) {
    const diff = SM.DIFFS[SM.saveData.difficulty] || SM.DIFFS.normal;
    const comboMul = 1 + Math.min(4, Math.floor(gRef.combo / 3));
    const feverBonus = gRef.feverTimer > 0 ? (2 + (gRef.perks.eternal_fever || 0) * 0.5) : 1;
    const powerMul = (gRef.player.doubleTimer > 0 ? 2 : 1) * feverBonus;
    const dailyMul = gRef.dailyMod?.scoreMul || 1;
    return comboMul * powerMul * diff.scoreMul * dailyMul;
  };

  function addCombo(amount, feverGain = 0, dashBoost = 0) {
    const prevCombo = G.combo;
    G.comboFrac += amount;
    while (G.comboFrac >= 1) {
      G.comboFrac -= 1;
      G.combo += 1;
      if (G.combo > G.runStats.maxCombo) G.runStats.maxCombo = G.combo;
    }
    if (G.combo > prevCombo) G.hudPop.combo = 1;
    G.comboTimer = 3.4;
    if (dashBoost > 0) G.dashCharges = Math.min(G.maxDashCharges, G.dashCharges + dashBoost);
    if (feverGain > 0 && G.feverTimer <= 0) {
      const fMul = (1 + SM.getUpgradeLv('fever') * 0.08) * (G.dailyMod?.feverGainMul || 1);
      G.fever = Math.min(100, G.fever + feverGain * fMul);
      G.hudPop.fever = Math.max(G.hudPop.fever, 0.7);
      if (G.fever >= 100) activateFever();
    }
    updateDashBtn();
  }

  function activateFever(customDur = null) {
    const baseDur = 6.2 + SM.getUpgradeLv('fever') * 0.5 + (G.perks.eternal_fever || 0) * 2.5;
    G.fever = 100;
    G.feverTimer = Math.max(G.feverTimer, customDur || baseDur);
    G.feverMaxDur = G.feverTimer;
    if (!customDur) {
      G.runStats.fevers += 1;
      if (G.mode === 'timed') {
        G.timedLeft += 4.0;
        G.floatTexts.push({ x: SM.W / 2, y: 146, text: '⏱️ 狂热续时 +4.0s!', life: 1.4, max: 1.4, color: '#6ee7b7', pop: 1.3 });
      }
    }
    G.dashCharges = G.maxDashCharges;
    G.shake = 13;
    G.flash = 0.28; G.flashColor = null;
    G.hitStop = 0.045;
    G.impactTimer = 0.055;
    G.impactStyle = 'gold';
    G.rgbSplit = 7;
    G.hudPop.fever = 1.3;
    kickCamera(-160, -80, 0.055, 0.02);
    SM.sfx.fever();
    G.shockwaves.push({ x: G.player.x, y: G.player.y - 34, r: 14, maxR: 220, life: 0.5, max: 0.5, c: '#facc15' });
    G.shockwaves.push({ x: G.player.x, y: G.player.y - 34, r: 8, maxR: 135, life: 0.36, max: 0.36, c: '#ffffff' });
    spawnSparks(G.player.x, G.player.y - 34, '#fde047', 28, 460);
    G.floatTexts.push({
      x: SM.W / 2, y: 112,
      text: customDur ? '🛡️ 圣盾爆发 · 无敌狂热!' : '🔥 狂热模式！无敌冲锋 x2 🔥',
      life: 1.8, max: 1.8, big: true, color: '#fde047', pop: 1.45
    });
    updateDashBtn();
    checkMissionsAndAchievements();
  }

  function addBonus(base, x, y, label, color = '#fff3a0') {
    const pts = Math.round(base * SM.getScoreMultiplier(G));
    G.bonusScore += pts;
    G.hudPop.score = Math.min(1.2, G.hudPop.score + (base >= 80 ? 0.95 : 0.45));
    G.floatTexts.push({ x, y, text: label ? `${label} +${pts}` : `+${pts}`, life: 0.9, max: 0.9, color, pop: label ? 1.42 : 1.22, vx: SM.vrand(-22, 22) });
  }

  // ====== 任务与永久成就检测 ======
  function unlockAchievement(achId) {
    if (SM.saveData.achievements.includes(achId)) return;
    const ach = SM.ACHIEVEMENTS.find(a => a.id === achId);
    if (!ach) return;
    SM.saveData.achievements.push(achId);
    SM.saveData.wallet += ach.reward;
    if (ach.unlockSkin && !SM.saveData.unlockedSkins.includes(ach.unlockSkin)) {
      SM.saveData.unlockedSkins.push(ach.unlockSkin);
    }
    G.unlockedAchThisRun.push(ach);
    SM.persist();
    SM.sfx.achievement();
    G.floatTexts.push({
      x: SM.W / 2, y: 186,
      text: `🏆 成就解锁：${ach.icon} ${ach.name} (+${ach.reward}🪙)`,
      life: 2.6, max: 2.6, banner: true, color: '#fde047', borderColor: 'rgba(250,204,21,.75)', pop: 1.3
    });
  }

  function checkMissionsAndAchievements() {
    for (const m of SM.saveData.missions) {
      if (m.completed) continue;
      if ((G.runStats[m.stat] || 0) >= m.target) {
        m.completed = true;
        SM.saveData.wallet += m.reward;
        G.completedThisRun.push(m);
        SM.persist();
        SM.sfx.mission();
        G.floatTexts.push({ x: SM.W / 2, y: 152, text: `🎯 任务完成：${m.text} (+${m.reward}🪙)`, life: 2.2, max: 2.2, banner: true, pop: 1.25 });
      }
    }

    const curScore = Math.floor(G.score);
    if (curScore >= 3000) unlockAchievement('score_3k');
    if (curScore >= 15000) unlockAchievement('score_15k');
    if (G.level >= 5) unlockAchievement('all_biomes');
    if (G.runStats.maxAirStomp >= 3) unlockAchievement('air_ace');
    if (G.runStats.nearMiss >= 10) unlockAchievement('near_10');
    if (G.runStats.smashes >= 12) unlockAchievement('smash_12');
    if (G.runStats.slamPlays >= 5) unlockAchievement('slam_5');
    if ((SM.saveData.lifetime.totalBossKills + G.runStats.bossKills) >= 3) unlockAchievement('boss_3');
    if (G.runStats.fevers >= 3) unlockAchievement('fever_3');
    if ((SM.saveData.lifetime.totalCoins + G.runStats.coins) >= 500) unlockAchievement('rich_500');
    if (G.mode === 'timed' && curScore >= 6000) unlockAchievement('timed_6k');
    if (G.mode === 'daily' && G.runStats.dist >= 300) unlockAchievement('daily_300');
  }

  // ====== 护盾、复活与限时扣时处理 ======
  function clearNearbyHazards(radius = 165, hitObs = null) {
    for (const o of G.obstacles) {
      if (o === hitObs || Math.abs((o.x + o.w / 2) - G.player.x) < radius) {
        if (!['spring', 'mushroom', 'boostPad'].includes(o.type)) {
          spawnObstacleShatter(o, '#38bdf8');
          o.dead = true;
        }
      }
    }
    for (const pr of G.projectiles) {
      if (pr.kind === 'missile' && Math.abs(pr.x - G.player.x) < radius) pr.dead = true;
    }
    G.obstacles = G.obstacles.filter(o => !o.dead);
  }

  function triggerShieldSave(reason, hitObs = null) {
    const shLv = SM.getUpgradeLv('shield');
    G.player.shield = false;
    G.player.invuln = 1.5 + shLv * 0.25;
    G.hitStop = 0.06;
    G.impactTimer = 0.05;
    G.impactStyle = 'cyan';
    G.rgbSplit = 8;
    triggerSlowmo(0.12, 0.35);
    G.shake = 14;
    kickCamera(200, -70, 0.05, -0.025);
    SM.sfx.shieldBreak();
    G.shockwaves.push({ x: G.player.x, y: G.player.y - 34, r: 16, maxR: 185, life: 0.44, max: 0.44, c: '#38bdf8' });
    spawnSparks(G.player.x, G.player.y - 34, '#38bdf8', 24, 440);
    clearNearbyHazards(165, hitObs);
    G.floatTexts.push({ x: G.player.x, y: G.player.y - 84, text: reason, life: 1.2, max: 1.2, color: '#38bdf8', pop: 1.4 });
    // 满级圣盾或圣盾反击肉鸽卡：破盾触发小狂热！
    if (shLv >= 5 || (G.perks.thorn_shield || 0) > 0) {
      const dur = 2.2 + (G.perks.thorn_shield || 0) * 1.4;
      activateFever(dur);
    }
  }

  function handleFatalHit(fromPit = false, hitObs = null) {
    const p = G.player;
    if (p.dead) return;
    // 1. 备用核心芯片：首次失误原地复活（限时赛免扣时）
    if (G.reviveAvailable) {
      G.reviveAvailable = false;
      if (fromPit) { p.y = SM.GROUND - 10; p.vy = -880; p.falling = false; p.jumps = 1; }
      p.invuln = 2.0;
      G.hitStop = 0.065; G.shake = 15; G.rgbSplit = 8;
      G.impactTimer = 0.055; G.impactStyle = 'gold';
      SM.sfx.fever();
      clearNearbyHazards(220, hitObs);
      G.shockwaves.push({ x: p.x, y: p.y - 34, r: 16, maxR: 210, life: 0.48, max: 0.48, c: '#fb7185' });
      G.floatTexts.push({ x: p.x, y: p.y - 86, text: '💓 备用核心复活!', life: 1.4, max: 1.4, color: '#fb7185', pop: 1.45 });
      return;
    }
    // 2. 60秒限时冲分模式：不死亡，改为扣5秒时间 + 连击清零 + 短暂无敌！
    if (G.mode === 'timed') {
      G.timedLeft = Math.max(0, G.timedLeft - 5.0);
      G.combo = 0; G.comboFrac = 0;
      if (fromPit) { p.y = SM.GROUND - 10; p.vy = -860; p.falling = false; p.jumps = 1; }
      p.invuln = 1.6;
      G.shake = 13; G.flash = 0.28; G.flashColor = 'rgba(239,68,68,ALPHA)';
      G.hitStop = 0.045;
      SM.sfx.timePenalty();
      clearNearbyHazards(160, hitObs);
      G.floatTexts.push({ x: p.x, y: p.y - 82, text: '⏱️ 碰撞 -5.0s!', life: 1.2, max: 1.2, color: '#fda4af', pop: 1.4 });
      if (G.timedLeft <= 0) finishRun(true);
      return;
    }
    // 3. 经典/每日模式：结束奔跑
    finishRun(false);
  }

  function finishRun(timedEnd = false) {
    if (G.player.dead) return;
    G.player.dead = true;
    G.player.deadVx = timedEnd ? 0 : -130;
    G.player.vy = timedEnd ? 0 : Math.min(G.player.vy, -520);
    G.player.onGround = false;
    G.player.onPlatform = null;
    G.shake = timedEnd ? 8 : 18;
    G.flash = timedEnd ? 0.18 : 0.34;
    G.flashColor = timedEnd ? 'rgba(56,189,248,ALPHA)' : null;
    G.hitStop = timedEnd ? 0.04 : 0.075;
    G.impactTimer = timedEnd ? 0.04 : 0.06;
    G.impactStyle = timedEnd ? 'cyan' : 'invert';
    G.rgbSplit = timedEnd ? 5 : 10;
    kickCamera(timedEnd ? 0 : 240, timedEnd ? 0 : -110, 0.06, timedEnd ? 0 : -0.032);
    if (timedEnd) SM.sfx.level(); else SM.sfx.hit();

    if (!timedEnd) {
      G.shockwaves.push({ x: G.player.x, y: G.player.y - 35, r: 12, maxR: 140, life: 0.42, max: 0.42, c: '#ef4444' });
      spawnSparks(G.player.x, G.player.y - 35, '#fb923c', 26, 460);
      for (let i = 0; i < 28; i++) {
        G.particles.push({ x: G.player.x, y: G.player.y - 35, vx: SM.vrand(-320, 320), vy: SM.vrand(-420, 120), life: 0.85, max: 0.85, c: SM.vpick(['#ef4444', '#f97316', '#fde047']), r: SM.vrand(2, 5.5) });
      }
    }

    const final = Math.floor(G.score);
    let isNewBest = false;
    let modeBest = 0;
    if (G.mode === 'timed') {
      isNewBest = final > SM.saveData.bestTimed;
      if (isNewBest) SM.saveData.bestTimed = final;
      modeBest = SM.saveData.bestTimed;
    } else if (G.mode === 'daily') {
      const tk = SM.getTodayKey();
      const prev = SM.saveData.dailyBest[tk] || 0;
      isNewBest = final > prev;
      if (isNewBest) {
        SM.saveData.dailyBest[tk] = final;
        SM.saveGhost('daily_' + tk, final, G.ghostRecord);
      }
      modeBest = SM.saveData.dailyBest[tk] || final;
    } else {
      isNewBest = final > SM.saveData.best;
      if (isNewBest) {
        SM.saveData.best = final;
        SM.saveGhost('classic', final, G.ghostRecord);
      }
      modeBest = SM.saveData.best;
    }

    SM.saveData.wallet += G.runStats.coins;
    SM.saveData.lifetime.totalCoins += G.runStats.coins;
    SM.saveData.lifetime.totalBossKills += G.runStats.bossKills;
    SM.saveData.lifetime.totalRuns += 1;
    checkMissionsAndAchievements();
    SM.persist();

    if ($('hudBtns')) $('hudBtns').classList.add('hidden');
    if ($('dashTouchBtn')) $('dashTouchBtn').classList.add('hidden');

    setTimeout(() => {
      if (G.state !== 'play') return;
      G.state = 'over';
      if (!$('overPanel')) return;
      $('overTitle').textContent = timedEnd ? '⏱️ 60 秒挑战结束！' : '💥 奔跑结束';
      $('stScore').textContent = final;
      $('stDist').textContent = Math.floor(G.runStats.dist) + 'm';
      const missionBonus = G.completedThisRun.reduce((s, m) => s + m.reward, 0);
      const achBonus = G.unlockedAchThisRun.reduce((s, a) => s + a.reward, 0);
      $('stCoins').textContent = '+' + (G.runStats.coins + missionBonus + achBonus);
      $('stCombo').textContent = G.runStats.maxCombo + 'x';
      $('stSkill').textContent = `${G.runStats.nearMiss}/${G.runStats.smashes}/${G.runStats.stomps}`;
      $('stBest').textContent = modeBest;
      const b = SM.getBiome(G);
      const modeName = SM.MODES[G.mode]?.name || '经典无尽';
      $('overHeadline').textContent = isNewBest && final > 0
        ? `🎉 刷新【${modeName}】最高纪录！抵达 ${b.icon} ${b.name} · 击破Boss ${G.runStats.bossKills}次`
        : `【${modeName}】抵达 ${b.icon} ${b.name} (Lv.${G.level}) · 击破Boss ${G.runStats.bossKills}次 · 金币库 ${SM.saveData.wallet}🪙`;
      renderMissionsInto($('overMissions'), true);
      $('overPanel').classList.remove('hidden');
    }, timedEnd ? 550 : 920);
  }

  // ====== 肉鸽里程碑三选一系统 ======
  function openCardDraft() {
    if (G.player.dead || G.state !== 'play') return;
    const candidates = SM.ROGUELIKE_CARDS.filter(c => (G.perks[c.id] || 0) < c.maxStack);
    if (candidates.length === 0) return;
    const shuffled = [...candidates].sort(() => Math.random() - 0.5);
    G.pendingCardChoices = shuffled.slice(0, Math.min(3, shuffled.length));
    G.state = 'card';

    const grid = $('cardChoices');
    if (!grid) { applyCard(G.pendingCardChoices[0]); return; }
    grid.innerHTML = '';
    G.pendingCardChoices.forEach((card, idx) => {
      const curLv = G.perks[card.id] || 0;
      const el = document.createElement('div');
      el.className = 'rogue-card';
      el.style.borderColor = card.color;
      el.innerHTML = `
        <div class="rc-key">${idx + 1}</div>
        <div class="rc-icon">${card.icon}</div>
        <div class="rc-tag" style="color:${card.color}">${card.tag}${curLv > 0 ? ` · Lv.${curLv + 1}` : ''}</div>
        <div class="rc-name">${card.name}</div>
        <div class="rc-desc">${card.desc}</div>
      `;
      el.onclick = () => applyCard(card);
      grid.appendChild(el);
    });
    $('cardPanel').classList.remove('hidden');
  }

  function applyCard(card) {
    if (!card) return;
    G.perks[card.id] = (G.perks[card.id] || 0) + 1;
    // 即时收益类卡片
    if (card.id === 'thorn_shield') {
      G.player.shield = true;
    } else if (card.id === 'chronos_gift') {
      G.player.slowmoPowerTimer = Math.max(G.player.slowmoPowerTimer, 3.2);
      G.dashCharges = G.maxDashCharges;
      updateDashBtn();
    }
    SM.sfx.cardPick();
    if ($('cardPanel')) $('cardPanel').classList.add('hidden');
    G.state = 'play';
    G.player.invuln = Math.max(G.player.invuln, 1.0);
    G.floatTexts.push({
      x: SM.W / 2, y: 120,
      text: `${card.icon} 获得强化：${card.name}！`,
      life: 1.8, max: 1.8, big: true, color: card.color, pop: 1.35
    });
    lastFrame = performance.now();
  }

  // ====== 道具生效逻辑（含新增 3 种道具） ======
  function applyPowerup(pw, py) {
    const p = G.player;
    const durBonus = 1 + (G.perks.chronos_gift || 0) * 0.35;
    const magDur = (9 + SM.getUpgradeLv('magnet') * 1.2) * durBonus;
    const dblDur = (9 + SM.getUpgradeLv('double') * 1.2) * durBonus;
    const slwDur = (4.5 + SM.getUpgradeLv('double') * 0.6) * durBonus;

    if (G.mode === 'timed') {
      G.timedLeft += 2.5;
      G.floatTexts.push({ x: pw.x, y: py - 34, text: '⏱️ +2.5s', life: 0.9, max: 0.9, color: '#6ee7b7' });
    }
    if ((G.perks.chronos_gift || 0) > 0) {
      G.dashCharges = Math.min(G.maxDashCharges, G.dashCharges + 0.45);
      updateDashBtn();
    }

    if (pw.kind === 'shield') {
      if (p.shield) addBonus(150, pw.x, py - 10, '🛡️ 护盾充能', '#38bdf8');
      else { p.shield = true; G.floatTexts.push({ x: pw.x, y: py - 14, text: '🛡️ 获得护盾!', life: 1.0, max: 1.0, color: '#38bdf8', pop: 1.35 }); }
    } else if (pw.kind === 'magnet') {
      p.magnetTimer = magDur;
      G.floatTexts.push({ x: pw.x, y: py - 14, text: '🧲 金币磁铁!', life: 1.0, max: 1.0, color: '#f472b6', pop: 1.35 });
    } else if (pw.kind === 'double') {
      p.doubleTimer = dblDur;
      G.floatTexts.push({ x: pw.x, y: py - 14, text: '✨ 双倍积分!', life: 1.0, max: 1.0, color: '#fde047', pop: 1.35 });
    } else if (pw.kind === 'slowmo') {
      p.slowmoPowerTimer = slwDur;
      SM.sfx.slowmo();
      G.floatTexts.push({ x: pw.x, y: py - 14, text: '⏱️ 子弹时间!', life: 1.2, max: 1.2, color: '#c084fc', pop: 1.4 });
    } else if (pw.kind === 'midas') {
      // 点石成金波：屏幕内所有危险障碍和导弹化作漫天金币！
      SM.sfx.midas();
      G.flash = 0.25; G.flashColor = 'rgba(250,204,21,ALPHA)';
      G.shockwaves.push({ x: pw.x, y: py, r: 16, maxR: 520, life: 0.55, max: 0.55, c: '#fde047' });
      let turned = 0;
      for (const o of G.obstacles) {
        if (o.dead || ['spring', 'mushroom', 'boostPad'].includes(o.type)) continue;
        if (o.x > -20 && o.x < SM.W + 60) {
          o.dead = true;
          turned++;
          const cx = o.x + o.w / 2, cy = Math.min(o.y + o.h / 2, SM.GROUND - 28);
          for (let k = 0; k < 3; k++) {
            G.coins.push({ x: cx + (k - 1) * 20, y: cy - Math.abs(k - 1) * 10, got: false });
          }
          spawnSparks(cx, cy, '#fde047', 8, 240);
        }
      }
      for (const pr of G.projectiles) {
        if (pr.kind === 'missile') {
          pr.dead = true;
          G.coins.push({ x: pr.x, y: pr.y, got: false });
          turned++;
        }
      }
      p.magnetTimer = Math.max(p.magnetTimer, 3.0);
      addBonus(120 + turned * 40, pw.x, py - 18, `🪙 点石成金×${turned}!`, '#fde047');
    } else if (pw.kind === 'jetpack') {
      p.jetpackTimer = 5.5;
      p.onGround = false; p.onPlatform = null; p.grinding = false; p.falling = false; p.sliding = false;
      p.vy = -260;
      SM.sfx.jetpack();
      G.floatTexts.push({ x: SM.W / 2, y: 118, text: '🚀 火箭喷射包！按住跳跃升空，无敌吃金！', life: 1.8, max: 1.8, big: true, color: '#fb923c', pop: 1.35 });
    }
  }

  // ====== 场景切换 ======
  function advanceBiome(showCard = false) {
    G.prevBiomeIdx = (G.level - 1) % SM.BIOMES.length;
    G.level += 1;
    G.biomeBlend = 0;
    G.biomeWave = 1;
    const b = SM.BIOMES[(G.level - 1) % SM.BIOMES.length];
    SM.sfx.level();
    kickCamera(-90, 0, 0.025, 0.01);
    G.floatTexts.push({
      x: SM.W / 2, y: 108,
      text: `${b.icon} 进入 ${b.name} · Lv.${G.level}`,
      life: 2.2, max: 2.2, big: true, color: '#fde047', pop: 1.4
    });
    G.floatTexts.push({
      x: SM.W / 2, y: 146,
      text: `✨ 场景特色：${b.mechanicTip}`,
      life: 2.3, max: 2.3, banner: true, color: '#bae6fd', borderColor: 'rgba(56,189,248,.55)'
    });
    if (showCard) G.pendingCardDelay = 0.85;
    checkMissionsAndAchievements();
  }

  // ====== Boss AI 与弹反战斗 ======
  function updateBoss(dt) {
    const boss = G.boss;
    if (!boss) return;
    boss.phase += dt;
    if (boss.flashTimer > 0) boss.flashTimer = Math.max(0, boss.flashTimer - dt);

    if (boss.state === 'enter') {
      boss.x += (boss.targetX - boss.x) * Math.min(1, dt * 4.5);
      boss.y = boss.baseY + Math.sin(boss.phase * 2.8) * 28;
      if (Math.abs(boss.x - boss.targetX) < 4) {
        boss.x = boss.targetX;
        boss.state = 'fight';
        boss.attackCd = 0.85;
      }
      return;
    }

    if (boss.state === 'fight') {
      boss.timer += dt;
      boss.y = boss.baseY + Math.sin(boss.phase * 2.6) * 52;
      boss.attackCd -= dt;
      if (boss.attackCd <= 0) {
        boss.attackCount += 1;
        // 至少每 2 次攻击释放 1 个可弹反青色能量球（首次直接出弹反球教学爽感！）
        const isParry = (boss.attackCount === 1) || (boss.attackCount % 2 === 1) || (SM.rng() < 0.45);
        if (isParry) {
          const laneY = SM.rng() < 0.55 ? (SM.GROUND - 58) : (SM.GROUND - 115);
          G.projectiles.push({
            kind: 'parry', x: boss.x - 36, y: laneY, r: 18,
            vx: -(G.speed * 0.58 + 135), vy: 0, reflected: false, dead: false
          });
        } else {
          const laneY = SM.rng() < 0.5 ? (SM.GROUND - 34) : (SM.GROUND - 82);
          G.projectiles.push({
            kind: 'missile', x: boss.x - 42, y: laneY, w: 36, h: 16,
            vx: -(G.speed * 0.85 + 240), warnTimer: 0.48, dead: false
          });
        }
        boss.attackCd = Math.max(1.15, 1.85 - (G.level - 1) * 0.08);
      }

      if (boss.timer >= boss.maxTime) {
        boss.state = 'leave';
        G.floatTexts.push({ x: SM.W / 2, y: 120, text: `💨 ${boss.name} 撤退了！进入下个场景`, life: 1.8, max: 1.8, banner: true });
      }
    } else if (boss.state === 'dying') {
      boss.timer += dt;
      boss.x += SM.vrand(-6, 6);
      boss.y += SM.vrand(-6, 6);
      if (Math.random() < dt * 24) {
        spawnSparks(boss.x + SM.vrand(-30, 30), boss.y + SM.vrand(-30, 30), '#fde047', 6, 300);
      }
      if (boss.timer >= 0.65) {
        // 大爆炸 + 漫天金币雨 + 切场景 + 肉鸽选卡！
        G.shockwaves.push({ x: boss.x, y: boss.y, r: 16, maxR: 260, life: 0.55, max: 0.55, c: '#fde047' });
        burstDebris(boss.x, boss.y, boss.color, 26);
        spawnSparks(boss.x, boss.y, '#fde047', 34, 480);
        for (let i = 0; i < 14; i++) {
          G.coins.push({ x: SM.W * 0.55 + i * 28, y: SM.GROUND - 60 - Math.sin(i * 0.7) * 55, got: false });
        }
        G.player.magnetTimer = Math.max(G.player.magnetTimer, 4.0);
        G.boss = null;
        G.projectiles = G.projectiles.filter(pr => pr.kind === 'slash');
        G.nextBossDist = G.distance + 9800;
        advanceBiome(true);
      }
    } else if (boss.state === 'leave') {
      boss.x += 420 * dt;
      boss.y -= 120 * dt;
      if (boss.x > SM.W + 140) {
        G.boss = null;
        G.nextBossDist = G.distance + 9500;
        advanceBiome(true);
      }
    }
  }

  function damageBoss(dmg = 1) {
    const boss = G.boss;
    if (!boss || boss.state !== 'fight') return;
    boss.hp -= dmg;
    boss.flashTimer = 0.35;
    G.hitStop = 0.05;
    G.shake = 12;
    G.rgbSplit = 6;
    kickCamera(-120, -40, 0.035, 0.015);
    G.shockwaves.push({ x: boss.x, y: boss.y, r: 12, maxR: 130, life: 0.36, max: 0.36, c: '#fde047' });
    spawnSparks(boss.x, boss.y, '#fde047', 22, 420);
    if (SM.saveData.activeChip === 'bounty') spawnBountyCoins(boss.x - 60, boss.y, 3);
    addCombo(2, 22, 0.45);
    addBonus(260, boss.x - 20, boss.y - 45, '💥 命中Boss!', '#fde047');

    if (boss.hp <= 0) {
      boss.hp = 0;
      boss.state = 'dying';
      boss.timer = 0;
      G.runStats.bossKills += 1;
      SM.sfx.bossDefeat();
      triggerSlowmo(0.22, 0.35);
      addBonus(600, boss.x - 40, boss.y - 60, '🏆 击破Boss!', '#fde047');
      if (G.mode === 'timed') {
        G.timedLeft += 6.0;
        G.floatTexts.push({ x: SM.W / 2, y: 150, text: '⏱️ 击破Boss 续时 +6.0s!', life: 1.6, max: 1.6, color: '#6ee7b7', pop: 1.4 });
      }
      checkMissionsAndAchievements();
    } else {
      SM.sfx.bossHit();
    }
  }

  function reflectParryOrb(pr, label = '⚡ 弹反!') {
    pr.reflected = true;
    pr.vx = 960;
    G.hitStop = 0.045;
    G.shake = 9;
    G.rgbSplit = 5;
    kickCamera(-140, -30, 0.03, 0.015);
    SM.sfx.parry();
    G.shockwaves.push({ x: pr.x, y: pr.y, r: 10, maxR: 92, life: 0.28, max: 0.28, c: '#fde047' });
    spawnSparks(pr.x, pr.y, '#fde047', 16, 400);
    addCombo(1, (G.perks.stomp_bolt || 0) > 0 ? 32 : 18, 0.5);
    addBonus(150, pr.x, pr.y - 24, label, '#38bdf8');
  }

  // ====== 重置单局 ======
  function reset() {
    G.mode = SM.saveData.mode || 'classic';
    if (G.mode === 'daily') {
      const info = SM.getTodayModifier();
      SM.setRngSeed(info.seed);
      G.dailyMod = info.mod;
    } else {
      SM.setRngSeed(null);
      G.dailyMod = null;
    }

    const diff = SM.DIFFS[SM.saveData.difficulty] || SM.DIFFS.normal;
    const chip = SM.saveData.activeChip || 'none';

    G.player = {
      x: 148, y: SM.GROUND, prevY: SM.GROUND, vy: 0,
      onGround: true, onPlatform: null, dropThroughPlat: null, dropThroughTimer: 0,
      jumps: 0, sliding: false, grinding: false, falling: false, fastFalling: false,
      slamBounceWindow: 0, airStompChain: 0,
      runPhase: 0, dead: false, deadRot: 0, deadVx: 0, holdJump: false,
      shield: diff.startShield,
      magnetTimer: 0, doubleTimer: 0, slowmoPowerTimer: 0, jetpackTimer: 0,
      boostTimer: 0, invuln: 0,
      squashX: 1, squashY: 1,
      scarfPts: Array.from({ length: 8 }, (_, i) => ({ x: 148 - i * 5.8, y: SM.GROUND - 61 })),
    };

    G.obstacles = []; G.platforms = []; G.zones = []; G.coins = []; G.powerups = [];
    G.particles = []; G.pits = []; G.floatTexts = []; G.afterimages = []; G.shockwaves = [];
    G.debris = []; G.sparks = []; G.slashWaves = []; G.groundCracks = []; G.eyeTrail = [];
    G.projectiles = []; G.boss = null;
    G.fgProps = makeFgProps();
    G.speedLines = Array.from({ length: 16 }, () => ({
      x: SM.vrand(0, SM.W), y: SM.vrand(8, SM.GROUND - 12), len: SM.vrand(45, 135), spd: SM.vrand(1500, 2400), w: SM.vrand(1.2, 2.8)
    }));

    const dailySpd = G.dailyMod?.speedMul || 1;
    G.speed = 385 * diff.speedMul * dailySpd;
    G.distance = 0; G.score = 0; G.bonusScore = 0; G.time = 0; G.runClock = 0;
    G.shake = 0; G.level = 1; G.flash = 0; G.flashColor = null; G.hitStop = 0;
    G.combo = 0; G.comboFrac = 0; G.comboTimer = 0;
    G.fever = 0; G.feverTimer = 0; G.feverMaxDur = 6.2;

    G.maxDashCharges = chip === 'overcharge' ? 3 : 2;
    G.dashCharges = G.maxDashCharges;
    G.dashTimer = 0; G.dashCooldown = 0;
    G.coyoteTimer = 0; G.jumpBuffer = 0;
    G.camZoom = 1; G.camKickX = 0; G.camKickY = 0; G.camKickVx = 0; G.camKickVy = 0; G.camTilt = 0; G.camPanY = 0;
    G.timeScale = 1; G.slowmoTimer = 0;
    G.impactTimer = 0; G.rgbSplit = 0;
    G.prevBiomeIdx = 0; G.biomeBlend = 1; G.biomeWave = 0;
    G.hudPop = { score: 0, combo: 0, fever: 0 };
    G.timedLeft = 60.0;
    G.nextBossDist = G.mode === 'timed' ? 5800 : 8200;
    G.pendingCardDelay = 0;
    G.pendingCardChoices = [];
    G.perks = {};
    G.reviveAvailable = (chip === 'revive');
    G.nextSpawn = 540;
    SM.resetBGM();

    G.runStats = {
      coins: 0, dist: 0, nearMiss: 0, smashes: 0, stomps: 0,
      slamPlays: 0, maxCombo: 0, maxAirStomp: 0, fevers: 0, bossKills: 0, powerups: 0
    };
    G.completedThisRun = [];
    G.unlockedAchThisRun = [];

    // 幽灵影子加载与录制初始化
    G.ghostRecord = [];
    G.ghostSampleTimer = 0;
    const ghostSlot = G.mode === 'daily' ? ('daily_' + SM.getTodayKey()) : (G.mode === 'classic' ? 'classic' : null);
    G.ghostPlayback = ghostSlot ? SM.loadGhost(ghostSlot) : null;
    G.ghostState = { visible: false, dist: 0, y: SM.GROUND, st: 0 };

    // 极速起步芯片：开局火箭冲刺推进！
    if (chip === 'headstart' && G.state !== 'menu') {
      G.player.boostTimer = 2.6;
      G.player.invuln = 3.2;
      G.floatTexts.push({ x: SM.W / 2, y: 120, text: '🚀 极速起步推进！', life: 1.6, max: 1.6, big: true, color: '#38bdf8', pop: 1.35 });
    }

    updateDashBtn();
  }
  SM.reset = reset;

  // ====== 输入处理（含三段跳、重砸反跳、高台下穿、月牙剑气） ======
  const keys = {};
  let downHeld = false;

  function maxJumpCount() {
    return 2 + (G.perks.triple_jump || 0);
  }

  function triggerJump() {
    const p = G.player;
    if (p.dead || p.jetpackTimer > 0) return;

    // 1. 地面 / 土狼时间起跳（含重砸反跳！）
    if (p.onGround || G.coyoteTimer > 0) {
      const isSlamBounce = p.slamBounceWindow > 0;
      const wasGrind = p.grinding;
      if (p.y > SM.GROUND) p.y = SM.GROUND;
      p.vy = isSlamBounce ? SM.SLAM_BOUNCE_V : SM.JUMP_V;
      p.onGround = false;
      p.onPlatform = null;
      p.grinding = false;
      p.jumps = 1;
      p.sliding = false;
      p.falling = false;
      p.fastFalling = false;
      p.slamBounceWindow = 0;
      G.coyoteTimer = 0;
      G.jumpBuffer = 0;
      p.squashX = isSlamBounce ? 0.72 : 0.80;
      p.squashY = isSlamBounce ? 1.34 : 1.24;
      kickCamera(0, isSlamBounce ? 120 : 65, isSlamBounce ? 0.018 : 0.008, 0);
      dust(p.x, p.y, isSlamBounce ? 14 : 9, isSlamBounce ? '#fde047' : '#c9a878');

      if (isSlamBounce) {
        G.runStats.slamPlays += 1;
        G.shockwaves.push({ x: p.x, y: p.y - 4, r: 8, maxR: 72, life: 0.28, max: 0.28, c: '#fb923c', ellipY: 0.32 });
        spawnSparks(p.x, p.y - 6, '#fde047', 12, 300, -Math.PI / 2, 1.5);
        addCombo(1, 14, 0.25);
        addBonus(95, p.x, p.y - 68, '💥 重砸反跳!', '#fb923c');
        SM.sfx.slamBounce();
        checkMissionsAndAchievements();
      } else {
        if (wasGrind) addBonus(45, p.x, p.y - 64, '✨ 跃轨!', '#fde047');
        SM.sfx.jump();
      }
      return;
    }

    // 2. 二段跳 / 三段跳
    if (p.jumps < maxJumpCount() && !p.falling) {
      p.jumps += 1;
      p.vy = p.jumps >= 3 ? SM.TJUMP_V : SM.DJUMP_V;
      p.fastFalling = false;
      G.jumpBuffer = 0;
      p.squashX = 0.84; p.squashY = 1.20;
      kickCamera(0, 85, 0.014, 0);
      const col = p.jumps >= 3 ? '#38bdf8' : '#ffffff';
      G.shockwaves.push({ x: p.x, y: p.y - 8, r: 6, maxR: 48, life: 0.22, max: 0.22, c: col, ellipY: 0.36 });
      for (let i = 0; i < 12; i++) {
        G.particles.push({ x: p.x, y: p.y - 10, vx: SM.vrand(-170, 170), vy: SM.vrand(40, 210), life: 0.38, max: 0.38, c: col, r: SM.vrand(2, 4.5) });
      }
      spawnSparks(p.x, p.y - 12, '#e0f2fe', 8, 220);
      if (p.jumps >= 3) SM.sfx.tjump(); else SM.sfx.djump();
    }
  }

  function jumpPress() {
    if (G.state !== 'play' || G.player.dead) return;
    G.player.holdJump = true;
    G.jumpBuffer = 0.13;
    triggerJump();
  }
  function jumpRelease() {
    if (!G.player) return;
    G.player.holdJump = false;
    if (G.player.jetpackTimer <= 0 && G.player.vy < -320) G.player.vy *= 0.56;
  }

  function downPress() {
    downHeld = true;
    if (G.state !== 'play' || G.player.dead) return;
    const p = G.player;
    // 站在高空平台或滑轨上按 ↓ 直接丝滑下穿（按住可一键衔接速降重砸！）
    if (p.onGround && p.onPlatform && p.jetpackTimer <= 0) {
      p.dropThroughPlat = p.onPlatform;
      p.dropThroughTimer = 0.25;
      p.onPlatform = null;
      p.onGround = false;
      p.grinding = false;
      p.y += 4;
      p.vy = Math.max(p.vy, 180);
      dust(p.x, p.y, 5, '#bae6fd');
    }
  }

  function triggerDash() {
    if (G.state !== 'play' || G.player.dead) return;
    if (G.dashCharges < 1 || G.dashCooldown > 0 || G.dashTimer > 0) return;
    G.dashCharges -= 1;
    G.dashTimer = 0.22;
    G.dashCooldown = 0.32;
    const p = G.player;
    if (p.y > SM.GROUND) p.y = SM.GROUND - 2;
    p.vy = 0;
    p.falling = false; p.fastFalling = false; p.sliding = false; p.grinding = false;
    p.onPlatform = null;
    p.squashX = 1.38; p.squashY = 0.74;
    G.shake = Math.max(G.shake, 6);
    G.rgbSplit = Math.max(G.rgbSplit, 4.5);
    kickCamera(-190, 0, 0.036, 0.018);
    G.shockwaves.push({ x: p.x - 4, y: p.y - 34, r: 10, maxR: 78, life: 0.26, max: 0.26, c: '#38bdf8', ellipX: 0.42 });
    G.slashWaves.push({ x: p.x + 18, y: p.y - 36, r: 16, maxR: 66, life: 0.22, max: 0.22, c: '#7dd3fc', ang: 0, span: 1.35, thick: 7 });
    for (let i = 0; i < 14; i++) {
      G.particles.push({ x: p.x - 10, y: p.y - SM.vrand(10, 60), vx: SM.vrand(-380, -110), vy: SM.vrand(-75, 75), life: 0.32, max: 0.32, c: '#7dd3fc', r: SM.vrand(2, 4) });
    }
    spawnSparks(p.x, p.y - 34, '#38bdf8', 14, 380, Math.PI, 0.7);
    SM.sfx.dash();
    updateDashBtn();
  }

  SM.triggerJump = jumpPress;
  SM.triggerDash = triggerDash;
  SM.triggerDown = downPress;

  // ====== 核心物理与游戏主更新 ======
  let afterimageTimer = 0;

  SM.update = function (rawDt) {
    if (G.impactTimer > 0) G.impactTimer = Math.max(0, G.impactTimer - rawDt);
    if (G.rgbSplit > 0) G.rgbSplit = Math.max(0, G.rgbSplit - rawDt * 22);
    if (G.biomeBlend < 1) G.biomeBlend = Math.min(1, G.biomeBlend + rawDt * 0.85);
    if (G.biomeWave > 0) G.biomeWave = Math.max(0, G.biomeWave - rawDt * 1.15);
    G.hudPop.score = Math.max(0, G.hudPop.score - rawDt * 4.5);
    G.hudPop.combo = Math.max(0, G.hudPop.combo - rawDt * 4.2);
    G.hudPop.fever = Math.max(0, G.hudPop.fever - rawDt * 3.8);

    // 相机弹簧
    G.camKickX += G.camKickVx * rawDt;
    G.camKickY += G.camKickVy * rawDt;
    G.camKickVx += (-G.camKickX * 210 - G.camKickVx * 20) * rawDt;
    G.camKickVy += (-G.camKickY * 210 - G.camKickVy * 20) * rawDt;

    const p = G.player;
    const highAir = !p.dead && p.y < SM.GROUND - 95;
    const speedZoom = !p.dead ? SM.clamp((G.speed - 440) / 13000, 0, 0.022) : 0;
    const targetZoom = p.dead ? 1.02
      : (G.dashTimer > 0 ? 1.052 : (G.feverTimer > 0 ? 1.032 : (highAir ? 0.945 : 1 + speedZoom)));
    G.camZoom += (targetZoom - G.camZoom) * Math.min(1, rawDt * (G.dashTimer > 0 ? 14 : 6.5));
    const targetTilt = p.dead ? 0 : (G.dashTimer > 0 ? 0.015 : (G.feverTimer > 0 ? 0.009 : 0));
    G.camTilt += (targetTilt - G.camTilt) * Math.min(1, rawDt * 10);
    const targetPanY = (!p.dead && p.y < SM.GROUND - 80) ? SM.clamp((SM.GROUND - 80 - p.y) * 0.24, 0, 28) : 0;
    G.camPanY += (targetPanY - G.camPanY) * Math.min(1, rawDt * 7);

    if (G.hitStop > 0) {
      G.hitStop = Math.max(0, G.hitStop - rawDt);
      G.shake = Math.max(0, G.shake - rawDt * 28);
      return;
    }

    // 打击慢动作 + 怀表道具子弹时间
    const baseTimeScale = (p.slowmoPowerTimer > 0 && !p.dead) ? 0.60 : 1.0;
    if (G.slowmoTimer > 0) {
      G.slowmoTimer = Math.max(0, G.slowmoTimer - rawDt);
      if (G.slowmoTimer <= 0) G.timeScale += (baseTimeScale - G.timeScale) * Math.min(1, rawDt * 14);
    } else {
      G.timeScale += (baseTimeScale - G.timeScale) * Math.min(1, rawDt * 8.5);
    }
    const dt = rawDt * G.timeScale;
    G.time += dt;
    if (!p.dead) G.runClock += rawDt;

    // 肉鸽选卡延迟触发（让Boss爆炸/升级先爽半秒）
    if (G.pendingCardDelay > 0 && !p.dead) {
      G.pendingCardDelay -= rawDt;
      if (G.pendingCardDelay <= 0) {
        G.pendingCardDelay = 0;
        openCardDraft();
        return;
      }
    }

    const diff = SM.DIFFS[SM.saveData.difficulty] || SM.DIFFS.normal;
    const dailySpd = G.dailyMod?.speedMul || 1;
    const gravMul = G.dailyMod?.gravityMul || 1;

    // 检测当前环境区域（顺风 / 上升气流 / 冰面）
    let inWind = false, inUpdraft = false, onIce = false;
    if (!p.dead) {
      for (const z of G.zones) {
        if (p.x > z.x && p.x < z.x + z.w) {
          if (z.type === 'wind' && p.y > z.y) inWind = true;
          else if (z.type === 'updraft' && p.y > z.y) inUpdraft = true;
          else if (z.type === 'ice' && p.onGround && !p.onPlatform) onIce = true;
        }
      }
    }

    if (!p.dead) {
      // 限时赛倒计时
      if (G.mode === 'timed') {
        G.timedLeft = Math.max(0, G.timedLeft - rawDt);
        if (G.timedLeft <= 0) { finishRun(true); return; }
      }

      const baseSpeed = Math.min((385 + G.time * 8.5) * diff.speedMul * dailySpd, 960 * diff.speedMul * dailySpd);
      const grindBonus = p.grinding ? 130 : 0;
      const iceBonus = (onIce && p.sliding) ? 165 : 0;
      const windBonus = inWind ? 110 : 0;
      const boostBonus = p.boostTimer > 0 ? 250 : 0;
      const jetBonus = p.jetpackTimer > 0 ? 210 : 0;
      G.speed = baseSpeed + grindBonus + iceBonus + windBonus + boostBonus + jetBonus
        + (G.feverTimer > 0 ? 190 : 0) + (G.dashTimer > 0 ? 480 : 0);

      G.distance += G.speed * dt;
      G.runStats.dist = G.distance / 50;
      G.score = (G.distance / 10) * diff.scoreMul * (G.dailyMod?.scoreMul || 1) + G.bonusScore;

      // 触发场景 Boss 战（每 ~165-195m 遭遇当前场景守护 Boss！）
      if (!G.boss && p.jetpackTimer <= 0 && G.distance >= G.nextBossDist) {
        SM.spawnBoss(G, (G.level - 1) % SM.BIOMES.length);
      }

      // 各类计时器更新
      if (G.coyoteTimer > 0) G.coyoteTimer = Math.max(0, G.coyoteTimer - dt);
      if (G.jumpBuffer > 0) G.jumpBuffer = Math.max(0, G.jumpBuffer - dt);
      if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
      if (p.magnetTimer > 0) p.magnetTimer = Math.max(0, p.magnetTimer - dt);
      if (p.doubleTimer > 0) p.doubleTimer = Math.max(0, p.doubleTimer - dt);
      if (p.slowmoPowerTimer > 0) p.slowmoPowerTimer = Math.max(0, p.slowmoPowerTimer - rawDt);
      if (p.boostTimer > 0) p.boostTimer = Math.max(0, p.boostTimer - dt);
      if (p.slamBounceWindow > 0) p.slamBounceWindow = Math.max(0, p.slamBounceWindow - dt);
      if (p.dropThroughTimer > 0) {
        p.dropThroughTimer = Math.max(0, p.dropThroughTimer - dt);
        if (p.dropThroughTimer <= 0) p.dropThroughPlat = null;
      }
      if (p.jetpackTimer > 0) {
        p.jetpackTimer = Math.max(0, p.jetpackTimer - dt);
        if (p.jetpackTimer === 0) {
          p.invuln = Math.max(p.invuln, 1.5);
          G.floatTexts.push({ x: p.x, y: p.y - 76, text: '🚀 喷射结束 · 安全滑翔', life: 1.0, max: 1.0, color: '#fb923c' });
        }
      }
      if (G.dashCooldown > 0) G.dashCooldown = Math.max(0, G.dashCooldown - dt);

      // 冲刺充能（工坊 + 肉鸽卡 + 芯片 + 每日词条叠加）
      if (G.dashCharges < G.maxDashCharges) {
        const prevFloor = Math.floor(G.dashCharges);
        const upgMul = 1 + SM.getUpgradeLv('dash') * 0.10;
        const cardMul = 1 + (G.perks.dash_refund || 0) * 0.35;
        const chipMul = SM.saveData.activeChip === 'overcharge' ? 0.90 : 1.0;
        const dailyMul = G.dailyMod?.dashRegenMul || 1.0;
        G.dashCharges = Math.min(G.maxDashCharges, G.dashCharges + dt * 0.30 * upgMul * cardMul * chipMul * dailyMul);
        if (Math.floor(G.dashCharges) !== prevFloor) updateDashBtn();
      }

      if (G.dashTimer > 0) {
        G.dashTimer = Math.max(0, G.dashTimer - dt);
        if (G.dashTimer === 0) {
          p.invuln = Math.max(p.invuln, 0.16);
          const testBox = playerBox();
          if (p.onGround && G.obstacles.some(o => o.type === 'beam' && hit(testBox, o))) p.sliding = true;
          // 肉鸽卡：月牙剑气斩波！
          if ((G.perks.dash_slash || 0) > 0) {
            SM.sfx.slash();
            G.projectiles.push({
              kind: 'slash', x: p.x + 24, y: p.y - 34,
              r: 28 + G.perks.dash_slash * 8, vx: 860, life: 0.38, max: 0.38, dead: false
            });
          }
        }
      }

      if (G.feverTimer > 0) {
        G.feverTimer = Math.max(0, G.feverTimer - dt);
        G.fever = (G.feverTimer / (G.feverMaxDur || 6.2)) * 100;
        if (G.feverTimer === 0) {
          p.invuln = Math.max(p.invuln, 1.1);
          G.floatTexts.push({ x: p.x, y: p.y - 84, text: '狂热结束 · 短暂无敌', life: 1.0, max: 1.0, color: '#fde047' });
        }
      }

      if (G.combo > 0) {
        G.comboTimer -= dt;
        if (G.comboTimer <= 0) { G.combo = 0; G.comboFrac = 0; }
      }

      // 幽灵影子录制与回放插值
      G.ghostSampleTimer += rawDt;
      if (G.ghostSampleTimer >= 0.12 && G.ghostRecord.length < 700) {
        G.ghostSampleTimer -= 0.12;
        const st = p.jetpackTimer > 0 ? 5 : (p.grinding ? 4 : (G.dashTimer > 0 ? 3 : (p.sliding ? 2 : (p.onGround ? 0 : 1))));
        G.ghostRecord.push([Math.round(G.distance), Math.round(p.y), st]);
      }
      if (G.ghostPlayback && G.ghostPlayback.samples?.length >= 2) {
        const idxF = G.runClock / 0.12;
        const i0 = Math.floor(idxF);
        const samples = G.ghostPlayback.samples;
        if (i0 < samples.length - 1) {
          const frac = idxF - i0;
          const a = samples[i0], b = samples[i0 + 1];
          G.ghostState = {
            visible: true,
            dist: a[0] + (b[0] - a[0]) * frac,
            y: a[1] + (b[1] - a[1]) * frac,
            st: a[2],
          };
        } else {
          G.ghostState.visible = false;
        }
      }
    }

    const scroll = p.dead ? G.speed * 0.14 : G.speed;

    // 滚动并更新障碍、平台、环境区、金币、道具、深坑
    for (const o of G.obstacles) {
      o.x -= scroll * dt;
      if (o.type === 'bird') {
        o.x -= o.vx * dt * (p.dead ? 0 : 1);
        o.flap += dt * 13;
      } else if (o.type === 'saw') {
        o.phase += dt * 3.4; o.rot += dt * 11;
        o.y = o.baseY + Math.sin(o.phase) * o.amp - o.h / 2;
      } else if ((o.type === 'spring' || o.type === 'mushroom') && o.anim > 0) {
        o.anim = Math.max(0, o.anim - dt * 5);
      } else if (o.type === 'laser') {
        o.phase += dt;
      } else if (o.type === 'lavaGeyser') {
        o.phase += dt;
        const pr = (o.phase % o.period) / o.period;
        if (pr >= 0.52 && pr < 0.86) {
          const t = Math.sin(((pr - 0.52) / 0.34) * Math.PI);
          o.h = o.maxH * t;
        } else {
          o.h = 0;
        }
        o.y = SM.GROUND - o.h;
      } else if (o.type === 'fireball') {
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        if (Math.random() < dt * 28) {
          G.particles.push({ x: o.x + o.w / 2, y: o.y + o.h / 2, vx: SM.vrand(20, 80), vy: SM.vrand(-90, -20), life: 0.25, max: 0.25, c: '#f97316', r: SM.vrand(2, 4) });
        }
        if (o.y + o.h >= SM.GROUND) {
          spawnObstacleShatter(o, '#f97316');
          o.dead = true;
        }
      } else if (o.type === 'icicle') {
        if (o.state === 'hang' && !p.dead && o.x - p.x < 340) {
          o.state = 'shake'; o.timer = 0.30;
        } else if (o.state === 'shake') {
          o.timer -= dt;
          if (o.timer <= 0) { o.state = 'fall'; o.vy = 140; }
        } else if (o.state === 'fall') {
          o.vy += 1850 * dt;
          o.y += o.vy * dt;
          if (o.y + o.h >= SM.GROUND) {
            spawnObstacleShatter(o, '#bae6fd');
            o.dead = true;
          }
        }
      }
    }

    for (const pl of G.platforms) {
      pl.x -= scroll * dt;
      if (pl.kind === 'crumble' && pl.crumbling && !pl.broken) {
        pl.shakeTimer += dt;
        if (pl.shakeTimer >= 0.38) {
          pl.broken = true;
          burstDebris(pl.x + pl.w / 2, pl.y, '#78716c', 12);
          if (p.onPlatform === pl) {
            p.onPlatform = null; p.onGround = false; G.coyoteTimer = 0.10;
          }
        }
      }
    }
    for (const z of G.zones) z.x -= scroll * dt;
    for (const c of G.coins) c.x -= scroll * dt;
    for (const pw of G.powerups) { pw.x -= scroll * dt; pw.bob += dt * 5; }
    for (const pt of G.pits) pt.x -= scroll * dt;

    G.obstacles = G.obstacles.filter(o => o.x + o.w > -80 && !o.dead);
    G.platforms = G.platforms.filter(pl => pl.x + pl.w > -80 && !pl.broken);
    G.zones = G.zones.filter(z => z.x + z.w > -80);
    G.coins = G.coins.filter(c => c.x > -40 && !c.done);
    G.powerups = G.powerups.filter(pw => pw.x > -40 && !pw.got);
    G.pits = G.pits.filter(pt => pt.x + pt.w > -80);

    // Boss & 弹幕更新
    if (!p.dead) updateBoss(dt);
    for (const pr of G.projectiles) {
      if (pr.dead) continue;
      if (pr.kind === 'missile') {
        if (pr.warnTimer > 0) { pr.warnTimer -= dt; continue; }
        pr.x += pr.vx * dt;
        if (pr.x < -80) pr.dead = true;
      } else if (pr.kind === 'parry') {
        if (pr.reflected && G.boss) {
          const dx = G.boss.x - pr.x, dy = G.boss.y - pr.y;
          const d = Math.hypot(dx, dy) || 1;
          pr.x += (dx / d) * 980 * dt;
          pr.y += (dy / d) * 980 * dt;
          if (d < 46) { pr.dead = true; damageBoss(1); }
        } else {
          pr.x += pr.vx * dt;
          if (pr.x < -60 || pr.x > SM.W + 100) pr.dead = true;
        }
      } else if (pr.kind === 'slash') {
        pr.life -= dt;
        pr.x += pr.vx * dt;
        if (pr.life <= 0) { pr.dead = true; continue; }
        const sBox = { x: pr.x - pr.r, y: pr.y - pr.r, w: pr.r * 2, h: pr.r * 2 };
        for (const o of G.obstacles) {
          if (!o.dead && o.breakable && hit(sBox, obstacleBox(o))) {
            o.dead = true;
            G.runStats.smashes += 1;
            spawnObstacleShatter(o, '#67e8f9');
            addCombo(1, 14, 0.2);
            addBonus(100, o.x + o.w / 2, o.y, '⚔️ 剑气斩!', '#67e8f9');
            SM.sfx.smash();
          }
        }
        for (const other of G.projectiles) {
          if (!other.dead && other.kind === 'parry' && !other.reflected) {
            if (Math.hypot(other.x - pr.x, other.y - pr.y) < pr.r + other.r + 10) {
              reflectParryOrb(other, '⚔️ 剑气弹反!');
            }
          }
        }
      }
    }
    G.projectiles = G.projectiles.filter(pr => !pr.dead);

    // 背景天气滚动
    for (const c of G.clouds) {
      c.x -= scroll * dt * 0.08 * c.s;
      if (c.x < -120) { c.x = SM.W + SM.vrand(20, 180); c.y = SM.vrand(22, 140); }
    }
    const biome = SM.getBiome(G);
    for (const am of G.ambient) {
      if (biome.weather === 'snow') {
        am.x -= (scroll * 0.12 - am.vx) * dt; am.y += am.vy * dt;
        if (am.y > SM.GROUND) { am.y = -10; am.x = SM.vrand(0, SM.W + 80); }
        if (am.x < -20) am.x = SM.W + 20;
      } else if (biome.weather === 'embers') {
        am.x -= scroll * 0.16 * dt; am.y -= am.vy * dt;
        if (am.y < -10) { am.y = SM.GROUND + 10; am.x = SM.vrand(0, SM.W + 80); }
        if (am.x < -20) am.x = SM.W + 20;
      }
    }

    if (!p.dead) {
      G.nextSpawn -= scroll * dt;
      if (G.nextSpawn <= 0) SM.spawnPattern(G);
    }

    // ====== 玩家物理 ======
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

    if (p.dead) {
      p.vy += SM.GRAVITY * dt;
      p.y += p.vy * dt;
      p.x += p.deadVx * dt;
      p.deadRot += dt * 8.5;
    } else {
      p.prevY = p.y;
      if (p.jetpackTimer > 0) {
        // 喷射包高空自由飞行物理（无敌，但仍正常飘头巾、吸金币、拾道具）
        const thrust = p.holdJump ? -1450 : 760;
        p.vy = SM.clamp(p.vy + thrust * dt, -340, 320);
        p.y = SM.clamp(p.y + p.vy * dt, 76, SM.GROUND - 26);
        if (Math.random() < dt * 42) {
          G.particles.push({ x: p.x - 14, y: p.y - 16, vx: SM.vrand(-260, -100), vy: SM.vrand(40, 140), life: 0.3, max: 0.3, c: SM.vpick(['#fb923c', '#fde047', '#ef4444']), r: SM.vrand(2.5, 5) });
        }
      } else {
      const wantSlide = downHeld && G.dashTimer <= 0;

      if (p.onGround) {
        p.fastFalling = false;
        p.airStompChain = 0;
        if (p.grinding) {
          // 高架滑轨冲浪爽感
          if (Math.random() < dt * 45) {
            spawnSparks(p.x - 8, p.y - 1, '#fde047', 1, 220, Math.PI - 0.35, 0.5);
          }
          if (Math.random() < dt * 12) SM.sfx.railSpark();
          G.bonusScore += Math.round(140 * dt * SM.getScoreMultiplier(G));
          G.fever = Math.min(100, G.fever + dt * 5.5);
          G.comboTimer = Math.max(G.comboTimer, 1.5);
        } else {
          if (wantSlide && !p.sliding) {
            p.sliding = true;
            p.squashX = 1.22; p.squashY = 0.80;
            dust(p.x + 8, p.y, 5, onIce ? '#bae6fd' : '#c9a878');
            SM.sfx.slide();
          }
          if (!wantSlide && p.sliding) {
            p.sliding = false;
            const box = playerBox();
            if (G.obstacles.some(o => o.type === 'beam' && hit(box, o))) p.sliding = true;
          }
          if (onIce && p.sliding) {
            G.bonusScore += Math.round(90 * dt * SM.getScoreMultiplier(G));
            if (Math.random() < dt * 35) spawnSparks(p.x - 12, p.y - 2, '#bae6fd', 1, 200, Math.PI - 0.3, 0.5);
          }
        }
      } else {
        p.sliding = false;
        p.grinding = false;
        if (wantSlide && p.vy > -220) {
          p.vy += SM.GRAVITY * 1.75 * gravMul * dt;
          if (p.vy > 480) p.fastFalling = true;
        } else if (!wantSlide && p.vy < 480) {
          p.fastFalling = false;
        }
      }

      if (G.dashTimer > 0) {
        p.vy = 0; p.onGround = false; p.fastFalling = false; p.grinding = false;
      } else {
        let g = (p.holdJump && p.vy < 0) ? SM.GRAVITY * 0.84 : SM.GRAVITY;
        g *= gravMul * (inWind ? 0.80 : 1.0);

        if (inUpdraft && !p.falling) {
          p.onGround = false; p.onPlatform = null; p.grinding = false;
          p.vy = Math.max(-400, p.vy - 3400 * dt);
          p.jumps = Math.min(p.jumps, 1);
          p.y = Math.max(66, p.y + p.vy * dt);
        } else if (!p.onGround) {
          p.vy += g * dt;
          p.y += p.vy * dt;

          // 单向高空平台 / 滑轨 / 焦岩落地检测
          let landedPlat = null;
          if (p.vy >= 0 && !p.falling) {
            for (const pl of G.platforms) {
              if (pl.broken || pl === p.dropThroughPlat) continue;
              if (p.x + 11 > pl.x && p.x - 11 < pl.x + pl.w && p.prevY <= pl.y + 12 && p.y >= pl.y) {
                landedPlat = pl;
                break;
              }
            }
          }
          if (landedPlat) {
            const slammed = p.fastFalling && p.vy > 500;
            p.y = landedPlat.y; p.vy = 0;
            p.onGround = true; p.onPlatform = landedPlat;
            p.grinding = (landedPlat.kind === 'rail');
            p.jumps = 0; p.fastFalling = false;
            if (landedPlat.kind === 'crumble') landedPlat.crumbling = true;
            if (p.grinding) {
              addCombo(1, 10, 0.2);
              addBonus(60, p.x, p.y - 68, '⚡ 上轨滑行!', '#fde047');
              spawnSparks(p.x, p.y, '#fde047', 12, 300);
              SM.sfx.boost();
            } else if (slammed) {
              spawnGroundSlam(p.x, p.y, true);
            } else {
              p.squashX = 1.18; p.squashY = 0.84;
              dust(p.x, p.y, 6, '#dbeafe');
            }
            if (G.jumpBuffer > 0) triggerJump();
          } else {
            const pit = SM.overPit(G, p.x);
            if (p.vy >= 0 && p.y >= SM.GROUND && !p.falling) {
              if (pit) {
                p.falling = true;
              } else {
                const slammed = p.fastFalling && p.vy > 500;
                p.y = SM.GROUND; p.vy = 0;
                p.onGround = true; p.onPlatform = null; p.grinding = false;
                p.jumps = 0; p.fastFalling = false;
                if (slammed) {
                  spawnGroundSlam(p.x, SM.GROUND, false);
                } else {
                  p.squashX = 1.18; p.squashY = 0.84;
                  dust(p.x, SM.GROUND, 6);
                }
                if (G.jumpBuffer > 0) triggerJump();
              }
            }
          }

          // 掉入深坑检测
          if (p.falling && p.y > SM.GROUND + 26) {
            if (G.feverTimer > 0) {
              p.y = SM.GROUND - 6; p.vy = -880; p.falling = false; p.jumps = 1;
              kickCamera(0, 130, -0.02, 0);
              G.shockwaves.push({ x: p.x, y: SM.GROUND, r: 10, maxR: 90, life: 0.3, max: 0.3, c: '#fde047', ellipY: 0.35 });
              G.floatTexts.push({ x: p.x, y: SM.GROUND - 60, text: '🔥 狂热腾空!', life: 1.0, max: 1.0, color: '#fde047', pop: 1.35 });
              SM.sfx.spring();
            } else if (p.shield) {
              p.y = SM.GROUND - 6; p.vy = -880; p.falling = false; p.jumps = 1;
              triggerShieldSave('🛡️ 护盾救援!');
            } else {
              handleFatalHit(true, null);
            }
          }
        } else {
          if (p.onPlatform) {
            if (p.onPlatform.broken || p.x - 11 > p.onPlatform.x + p.onPlatform.w || p.x + 11 < p.onPlatform.x) {
              p.onGround = false; p.onPlatform = null; p.grinding = false;
              G.coyoteTimer = 0.095;
            }
          } else if (SM.overPit(G, p.x)) {
            p.onGround = false; G.coyoteTimer = 0.095; p.vy = 40; p.sliding = false;
          }
        }
      }

      p.runPhase += dt * (G.speed / 36);
      if (p.onGround && !p.grinding && Math.random() < dt * (p.sliding ? 34 : 10)) {
        dust(p.x - 8, p.y, 1, biome.style === 'aurora' ? '#e2e8f0' : '#c9a878');
        if (p.sliding && Math.random() < 0.45) {
          spawnSparks(p.x - 12, p.y - 2, onIce ? '#7dd3fc' : '#fde68a', 1, 180, Math.PI - 0.35, 0.5);
        }
      }
      if (G.feverTimer > 0 && Math.random() < dt * 36) {
        G.particles.push({
          x: p.x - SM.vrand(4, 18), y: p.y - SM.vrand(2, 24),
          vx: SM.vrand(-180, -40), vy: SM.vrand(-130, -20),
          life: 0.34, max: 0.34, c: SM.vpick(['#fde047', '#f97316', '#ef4444']), r: SM.vrand(2.2, 4.8)
        });
      }

      // 残影
      const skin = SM.getSkin();
      const wantTrail = G.dashTimer > 0 || G.feverTimer > 0 || p.boostTimer > 0 || p.fastFalling || (p.jumps >= 2 && p.vy < 0) || (skin.id === 'blaze' || skin.id === 'aurora');
      afterimageTimer -= dt;
      if (wantTrail && afterimageTimer <= 0) {
        afterimageTimer = (G.dashTimer > 0 || G.feverTimer > 0) ? 0.025 : 0.055;
        G.afterimages.push({
          x: p.x, y: p.y, sliding: p.sliding, onGround: p.onGround, grinding: p.grinding,
          dashing: G.dashTimer > 0, runPhase: p.runPhase, vy: p.vy, jumps: p.jumps,
          life: 0.22, max: 0.22,
          color: G.feverTimer > 0 ? 'rgba(250,204,21,.55)' : (G.dashTimer > 0 ? 'rgba(56,189,248,.6)' : (p.fastFalling ? 'rgba(251,191,36,.48)' : skin.trail))
        });
      }
      if (skin.id === 'blaze' && Math.random() < dt * 22) {
        G.particles.push({ x: p.x - 10, y: p.y - SM.vrand(18, 56), vx: SM.vrand(-120, -30), vy: SM.vrand(-60, 20), life: 0.3, max: 0.3, c: SM.vpick(['#f97316', '#fde047']), r: SM.vrand(1.8, 3.6) });
      }

      // 眼尾迹
      let ex = p.x + 7, ey = p.y - 61;
      if (G.dashTimer > 0) { ex = p.x + 18; ey = p.y - 45; }
      else if (p.sliding) { ex = p.x + 18; ey = p.y - 17; }
      else if (!p.onGround) {
        if (p.jumps >= 2 && p.vy < 0) {
          const rot = (p.vy / SM.DJUMP_V) * Math.PI * 2;
          ex = p.x + Math.sin(rot) * 25 + Math.cos(rot) * 4;
          ey = p.y - 35 - Math.cos(rot) * 25 + Math.sin(rot) * 4;
        } else { ex = p.x + 4; ey = p.y - 61; }
      } else { ey = p.y - 61 - Math.abs(Math.sin(p.runPhase)) * 3; }
      if (G.dashTimer > 0 || G.feverTimer > 0 || G.combo >= 4 || skin.glow !== null) {
        const eyeCol = G.feverTimer > 0 ? '#fde047' : (G.dashTimer > 0 ? '#38bdf8' : (skin.glow === 'rainbow' ? SM.resolveRainbow(G, 60) : (skin.glow || '#ef4444')));
        G.eyeTrail.push({ x: ex, y: ey, life: 0.19, max: 0.19, c: eyeCol });
        if (G.eyeTrail.length > 18) G.eyeTrail.shift();
      }

      // 丝带围巾物理
      const anchorX = G.dashTimer > 0 ? p.x + 6 : (p.sliding ? p.x + 8 : p.x - 3);
      const anchorY = G.dashTimer > 0 ? p.y - 42 : (p.sliding ? p.y - 19 : p.y - 59);
      p.scarfPts[0].x = anchorX; p.scarfPts[0].y = anchorY;
      for (let i = 1; i < p.scarfPts.length; i++) {
        const prev = p.scarfPts[i - 1], cur = p.scarfPts[i];
        cur.x -= scroll * dt * 0.52;
        cur.y += Math.sin(G.time * 26 - i * 0.85) * (28 + i * 4) * dt;
        const dx = cur.x - prev.x, dy = cur.y - prev.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d > 6.2) { cur.x = prev.x + (dx / d) * 6.2; cur.y = prev.y + (dy / d) * 6.2; }
      }

      // ====== 障碍交互与碰撞 ======
      const pBox = playerBox();
      const nearMissRange = 26 * (SM.saveData.activeChip === 'nearmiss' ? 1.30 : 1.0) * (1 + (G.perks.blade_dancer || 0) * 0.45);
      const smashMul = G.dailyMod?.smashMul || 1;
      const stompMul = G.dailyMod?.stompMul || 1;

      for (const o of G.obstacles) {
        if (o.dead) continue;

        // 1. 弹簧 & 弹跳蘑菇
        if (o.type === 'spring' || o.type === 'mushroom') {
          const sBox = { x: o.x - 8, y: o.y - 6, w: o.w + 16, h: o.h + 8 };
          if (hit(pBox, sBox) && p.vy >= -80) {
            const isMush = o.type === 'mushroom';
            p.vy = isMush ? SM.MUSHROOM_V : SM.SPRING_V;
            p.onGround = false; p.onPlatform = null; p.grinding = false;
            p.falling = false; p.fastFalling = false; p.sliding = false;
            p.jumps = 0;
            p.squashX = 0.72; p.squashY = 1.35;
            o.anim = 1;
            kickCamera(0, 145, -0.02, 0);
            G.shockwaves.push({ x: o.x + o.w / 2, y: SM.GROUND - 6, r: 8, maxR: 72, life: 0.28, max: 0.28, c: isMush ? '#f87171' : '#4ade80', ellipY: 0.34 });
            spawnSparks(o.x + o.w / 2, SM.GROUND - 10, isMush ? '#fca5a5' : '#fde047', 12, 300, -Math.PI / 2, 1.5);
            addCombo(1, 10, 0.25);
            addBonus(isMush ? 65 : 60, o.x + o.w / 2, o.y - 24, isMush ? '🍄 蘑菇弹射' : '🌀 弹射', isMush ? '#fda4af' : '#4ade80');
            if (isMush) SM.sfx.mushroom(); else SM.sfx.spring();
          }
          continue;
        }

        // 2. 霓虹加速带
        if (o.type === 'boostPad') {
          if (!o.triggered && hit(pBox, { x: o.x, y: o.y - 12, w: o.w, h: o.h + 14 })) {
            o.triggered = true;
            p.boostTimer = 1.15;
            p.invuln = Math.max(p.invuln, 0.55);
            G.dashCharges = Math.min(G.maxDashCharges, G.dashCharges + 0.5);
            updateDashBtn();
            kickCamera(-140, 0, 0.03, 0.015);
            spawnSparks(p.x, SM.GROUND - 8, '#22d3ee', 16, 360, Math.PI, 0.6);
            addCombo(1, 14, 0);
            addBonus(75, o.x + o.w / 2, o.y - 26, '⚡ 霓虹加速!', '#22d3ee');
            SM.sfx.boost();
          }
          continue;
        }

        // 非激活期的激光门和未喷出的熔岩柱无碰撞伤害
        if (o.type === 'laser' && ((o.phase % o.period) / o.period) < 0.52) continue;
        if (o.type === 'lavaGeyser' && o.h < 14) continue;

        const ob = obstacleBox(o);

        // 3. 踩踏飞鸟判定
        if (o.type === 'bird' && p.vy > 0 && p.prevY <= o.y + 14 && hit(pBox, { x: o.x - 4, y: o.y - 6, w: o.w + 8, h: o.h })) {
          o.dead = true;
          p.vy = -685; p.jumps = 0; p.fastFalling = false;
          p.airStompChain += 1;
          if (p.airStompChain > G.runStats.maxAirStomp) G.runStats.maxAirStomp = p.airStompChain;
          p.squashX = 1.26; p.squashY = 0.76;
          G.hitStop = 0.042; G.shake = Math.max(G.shake, 7); G.rgbSplit = Math.max(G.rgbSplit, 3.5);
          kickCamera(0, -135, 0.025, 0);
          G.runStats.stomps += 1;
          const boltLv = G.perks.stomp_bolt || 0;
          addCombo(1, boltLv > 0 ? 34 : 18, 0.45);
          const chainTxt = p.airStompChain >= 2 ? `🦶 ${p.airStompChain}连踩踏!` : '🦶 踩踏!';
          addBonus(120 * stompMul * (1 + (p.airStompChain - 1) * 0.35), o.x + o.w / 2, o.y, chainTxt, '#fbbf24');
          spawnObstacleShatter(o, '#fbbf24');
          if (SM.saveData.activeChip === 'bounty') spawnBountyCoins(o.x, o.y, 2);
          // 肉鸽卡：雷霆空袭（踩鸟召唤落雷震碎周边障碍！）
          if (boltLv > 0) {
            const rad = 160 + boltLv * 50;
            G.shockwaves.push({ x: o.x + o.w / 2, y: o.y, r: 10, maxR: rad, life: 0.32, max: 0.32, c: '#a855f7' });
            for (const near of G.obstacles) {
              if (!near.dead && near.breakable && Math.hypot(near.x - o.x, near.y - o.y) < rad) {
                near.dead = true;
                G.runStats.smashes += 1;
                spawnObstacleShatter(near, '#c084fc');
              }
            }
          }
          SM.sfx.stomp();
          checkMissionsAndAchievements();
          continue;
        }

        if (hit(pBox, ob)) {
          if (G.feverTimer > 0) {
            o.dead = true; G.hitStop = 0.032; G.shake = Math.max(G.shake, 9); G.rgbSplit = Math.max(G.rgbSplit, 4.5);
            kickCamera(-135, SM.vrand(-40, 40), 0.024, 0.012);
            G.runStats.smashes += 1;
            addCombo(1, 0, 0.2);
            addBonus(100 * smashMul, o.x + o.w / 2, o.y + 10, '🔥 粉碎!', '#fde047');
            spawnObstacleShatter(o, '#fde047');
            if (SM.saveData.activeChip === 'bounty') spawnBountyCoins(o.x, o.y, 1);
            SM.sfx.smash();
            checkMissionsAndAchievements();
            continue;
          }
          if (G.dashTimer > 0) {
            if (o.breakable) {
              o.dead = true; G.hitStop = 0.042; G.shake = Math.max(G.shake, 9.5); G.rgbSplit = Math.max(G.rgbSplit, 5);
              kickCamera(-150, SM.vrand(-35, 35), 0.028, 0.015);
              G.runStats.smashes += 1;
              const refund = 0.30 + (G.perks.dash_refund || 0) * 0.40;
              addCombo(1, 16, refund);
              addBonus(100 * smashMul, o.x + o.w / 2, o.y + 10, '💥 破障!', '#38bdf8');
              spawnObstacleShatter(o, '#38bdf8');
              if (SM.saveData.activeChip === 'bounty') spawnBountyCoins(o.x, o.y, 2);
              SM.sfx.smash();
              checkMissionsAndAchievements();
            }
            continue;
          }
          if (p.invuln > 0) continue;
          if (p.shield) { triggerShieldSave('🛡️ 护盾抵挡!', o); continue; }
          handleFatalHit(false, o);
          break;
        } else {
          // 擦肩闪避
          if (G.feverTimer <= 0 && G.dashTimer <= 0 && p.invuln <= 0 && !o.nearMissed) {
            const d = rectDist(pBox, ob);
            if (d < o.minDist) o.minDist = d;
            if (o.x + o.w < p.x - 14) {
              o.nearMissed = true;
              if (o.minDist > 0 && o.minDist <= nearMissRange) {
                G.runStats.nearMiss += 1;
                triggerSlowmo(0.085, 0.42);
                kickCamera(-55, 0, 0.018, 0.008);
                G.shockwaves.push({ x: p.x, y: p.y - 36, r: 8, maxR: 58, life: 0.24, max: 0.24, c: '#67e8f9' });
                spawnSparks(p.x, p.y - 36, '#67e8f9', 12, 280);
                const extraDash = 0.35 + (G.perks.blade_dancer || 0) * 0.35;
                addCombo(1, 15, extraDash);
                const nmPts = SM.saveData.activeChip === 'nearmiss' ? 120 : 80;
                addBonus(nmPts, p.x + 12, p.y - 76, '⚡ 擦肩!', '#67e8f9');
                SM.sfx.nearMiss();
                checkMissionsAndAchievements();
              }
            }
          }
        }
      }

      // ====== Boss 弹幕与弹反球碰撞 ======
      for (const pr of G.projectiles) {
        if (pr.dead || pr.kind === 'slash') continue;
        if (pr.kind === 'parry' && !pr.reflected) {
          const dist = Math.hypot((pBox.x + pBox.w / 2) - pr.x, (pBox.y + pBox.h / 2) - pr.y);
          if (dist < pr.r + 24) {
            if (G.dashTimer > 0 || G.feverTimer > 0 || (p.vy > 0 && p.prevY <= pr.y + 8)) {
              if (p.vy > 0 && G.dashTimer <= 0) { p.vy = -660; p.jumps = 0; }
              reflectParryOrb(pr, G.dashTimer > 0 ? '⚡ 冲刺弹反!' : '🦶 踩踏弹反!');
              continue;
            }
            if (p.invuln > 0) continue;
            if (p.shield) { reflectParryOrb(pr, '🛡️ 护盾弹反!'); triggerShieldSave('🛡️ 护盾抵挡!'); continue; }
            handleFatalHit(false, null);
            break;
          }
        } else if (pr.kind === 'missile' && pr.warnTimer <= 0) {
          const mBox = { x: pr.x + 3, y: pr.y + 2, w: pr.w - 6, h: pr.h - 4 };
          if (hit(pBox, mBox)) {
            if (G.feverTimer > 0 || G.dashTimer > 0) {
              pr.dead = true;
              spawnSparks(pr.x, pr.y, '#fde047', 14, 340);
              addBonus(90, pr.x, pr.y, '💥 击碎导弹!', '#fde047');
              SM.sfx.smash();
              continue;
            }
            if (p.invuln > 0) continue;
            if (p.shield) { pr.dead = true; triggerShieldSave('🛡️ 护盾抵挡!'); continue; }
            pr.dead = true;
            handleFatalHit(false, null);
            break;
          }
        }
      }

      // 坑壁碰撞
      if (p.falling && !p.dead) {
        for (const pt of G.pits) {
          if (p.y > SM.GROUND + 6 && p.x + 10 > pt.x + pt.w && p.x - 10 < pt.x + pt.w) {
            if (p.shield) {
              p.y = SM.GROUND - 6; p.vy = -880; p.falling = false; p.jumps = 1;
              triggerShieldSave('🛡️ 护盾救援!');
            } else {
              handleFatalHit(true, null);
            }
            break;
          }
        }
      }
      } // end normal (non-jetpack) physics & hazard checks

      // 喷射包期间也保持丝带围巾飘动
      if (p.jetpackTimer > 0 && !p.dead) {
        p.scarfPts[0].x = p.x + 4; p.scarfPts[0].y = p.y - 49;
        for (let i = 1; i < p.scarfPts.length; i++) {
          const prev = p.scarfPts[i - 1], cur = p.scarfPts[i];
          cur.x -= scroll * dt * 0.52;
          cur.y += Math.sin(G.time * 26 - i * 0.85) * (28 + i * 4) * dt;
          const dx = cur.x - prev.x, dy = cur.y - prev.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d > 6.2) { cur.x = prev.x + (dx / d) * 6.2; cur.y = prev.y + (dy / d) * 6.2; }
        }
      }

      // ====== 金币收集 ======
      const pyCenter = p.y - (p.sliding ? 14 : 34);
      const auraLv = G.perks.aura_magnet || 0;
      const magnetActive = p.magnetTimer > 0 || G.feverTimer > 0 || p.jetpackTimer > 0 || auraLv > 0;
      const magRadius = (p.magnetTimer > 0 || G.feverTimer > 0 || p.jetpackTimer > 0)
        ? (230 + SM.getUpgradeLv('magnet') * 26)
        : (155 + auraLv * 45);
      const coinPtsBase = Math.round(40 * (1 + auraLv * 0.45) * (G.dailyMod?.coinMul || 1));

      for (const c of G.coins) {
        if (c.got) continue;
        const dx = p.x - c.x, dy = pyCenter - c.y;
        const dist = Math.hypot(dx, dy);
        if (magnetActive && dist < magRadius) {
          const pull = Math.min(1, dt * 11.5);
          c.x += dx * pull; c.y += dy * pull;
        }
        if (dist < (p.sliding ? 30 : 38)) {
          c.got = true; c.done = true;
          G.runStats.coins += 1;
          addCombo(0.35, 3.2, 0.05);
          addBonus(coinPtsBase, c.x, c.y - 8, '', '#fde047');
          SM.sfx.coin(G.combo);
          spawnSparks(c.x, c.y, '#fef08a', 5, 200);
          checkMissionsAndAchievements();
        }
      }

      // ====== 道具拾取 ======
      for (const pw of G.powerups) {
        if (pw.got) continue;
        const py = pw.y + Math.sin(pw.bob) * 6;
        if (Math.hypot(p.x - pw.x, pyCenter - py) < 40) {
          pw.got = true;
          G.runStats.powerups += 1;
          SM.sfx.powerup();
          kickCamera(0, -45, 0.016, 0);
          G.shockwaves.push({ x: pw.x, y: py, r: 8, maxR: 72, life: 0.34, max: 0.34, c: '#fde047' });
          spawnSparks(pw.x, py, '#fde047', 14, 300);
          applyPowerup(pw, py);
          checkMissionsAndAchievements();
        }
      }

      checkMissionsAndAchievements();
    }

    // 粒子、碎片、火花、冲击波、前景与飘字更新
    for (const pa of G.particles) {
      pa.life -= dt; pa.x += pa.vx * dt; pa.y += pa.vy * dt; pa.vy += 620 * dt;
      pa.x -= scroll * dt * 0.28;
    }
    G.particles = G.particles.filter(pa => pa.life > 0);

    for (const db of G.debris) {
      db.life -= dt;
      if (db.drag) {
        db.vx -= db.vx * db.drag * dt; db.vy += (db.grav || 300) * dt; db.sway += dt * 9;
        db.x += (db.vx + Math.sin(db.sway) * 55) * dt - scroll * dt * 0.35;
        db.y += db.vy * dt; db.rot += db.rotV * dt * 0.5;
      } else {
        db.vy += (db.grav || 1350) * dt;
        db.x += db.vx * dt - scroll * dt * 0.45;
        db.y += db.vy * dt; db.rot += db.rotV * dt;
        if (db.bounce && db.y > SM.GROUND - 3 && db.vy > 0 && !SM.overPit(G, db.x)) {
          db.y = SM.GROUND - 3; db.vy = -db.vy * db.bounce; db.vx *= 0.78; db.rotV *= 0.72;
        }
      }
    }
    G.debris = G.debris.filter(db => db.life > 0);

    for (const sp of G.sparks) {
      sp.life -= dt; sp.x += sp.vx * dt - scroll * dt * 0.25; sp.y += sp.vy * dt;
      sp.vx *= Math.max(0, 1 - dt * 5.5); sp.vy = sp.vy * Math.max(0, 1 - dt * 5.5) + 320 * dt;
    }
    G.sparks = G.sparks.filter(sp => sp.life > 0);

    for (const sl of G.slashWaves) {
      sl.life -= dt; sl.r = sl.maxR * (1 - Math.pow(sl.life / sl.max, 1.6)); sl.x -= scroll * dt * 0.18;
    }
    G.slashWaves = G.slashWaves.filter(sl => sl.life > 0);

    for (const gc of G.groundCracks) { gc.life -= dt; gc.x -= scroll * dt; }
    G.groundCracks = G.groundCracks.filter(gc => gc.life > 0 && gc.x > -80);

    for (const et of G.eyeTrail) { et.life -= dt; et.x -= scroll * dt * 0.72; }
    G.eyeTrail = G.eyeTrail.filter(et => et.life > 0);

    for (const fg of G.fgProps) {
      fg.x -= scroll * dt * 2.15;
      if (fg.x + fg.w < -80) { fg.x = SM.W + SM.vrand(60, 260); fg.w = SM.vrand(24, 54); fg.h = SM.vrand(20, 42); fg.seed = Math.random(); }
    }

    const lineBoost = G.dashTimer > 0 ? 1.8 : (G.feverTimer > 0 ? 1.45 : 1);
    for (const sl of G.speedLines) {
      sl.x -= sl.spd * lineBoost * dt;
      if (sl.x + sl.len < -40) { sl.x = SM.W + SM.vrand(20, 240); sl.y = SM.vrand(8, SM.GROUND - 12); sl.len = SM.vrand(50, 145) * lineBoost; }
    }

    for (const af of G.afterimages) { af.life -= dt; af.x -= scroll * dt * 0.5; }
    G.afterimages = G.afterimages.filter(af => af.life > 0);

    for (const sw of G.shockwaves) { sw.life -= dt; sw.r = sw.maxR * (1 - Math.pow(sw.life / sw.max, 1.5)); }
    G.shockwaves = G.shockwaves.filter(sw => sw.life > 0);

    for (const f of G.floatTexts) {
      f.life -= dt;
      f.y -= dt * (f.big || f.banner ? 12 : 52);
      if (f.vx) { f.x += f.vx * dt; f.vx *= Math.max(0, 1 - dt * 6); }
      if (f.pop && f.pop > 1) f.pop = Math.max(1, f.pop - dt * 4.2);
    }
    G.floatTexts = G.floatTexts.filter(f => f.life > 0);

    G.shake = Math.max(0, G.shake - dt * 42);
    G.flash = Math.max(0, G.flash - dt * 1.4);

    SM.updateBGM(dt, { state: G.state, dead: p.dead, feverTimer: G.feverTimer, level: G.level, bossActive: !!G.boss });
  };

  // ====== UI 渲染与控制 ======
  let activeShopTab = 'skins';
  let prevShopOrigin = 'menu';

  function updateDashBtn() {
    const btn = $('dashTouchBtn');
    if (!btn) return;
    const c = Math.floor(G.dashCharges);
    btn.textContent = `⚡ 冲刺 (${c}/${G.maxDashCharges})`;
    btn.classList.toggle('empty', c < 1);
  }

  function renderMissionsInto(el, showProgress = false) {
    if (!el) return;
    let html = '<div class="mission-title">🎯 奔跑挑战（完成赢取额外金币）</div>';
    for (const m of SM.saveData.missions) {
      const cur = showProgress ? Math.min(m.target, Math.floor(G.runStats[m.stat] || 0)) : 0;
      const prog = showProgress && !m.completed ? ` (${cur}/${m.target})` : '';
      const mark = m.completed ? '✅ ' : '▫️ ';
      html += `<div class="mission-item ${m.completed ? 'done' : ''}">
        <span>${mark}${m.text}${prog}</span>
        <span class="mission-reward">+${m.reward}🪙</span>
      </div>`;
    }
    el.innerHTML = html;
  }

  function refreshMenuUI() {
    if (!$('menuBest')) return;
    const mode = SM.saveData.mode || 'classic';
    const today = SM.getTodayModifier();
    const bestVal = mode === 'timed' ? SM.saveData.bestTimed
      : (mode === 'daily' ? (SM.saveData.dailyBest[today.key] || 0) : SM.saveData.best);
    $('menuBestLabel').textContent = mode === 'timed' ? '限时最高' : (mode === 'daily' ? '今日最高' : '经典最高');
    $('menuBest').textContent = bestVal;
    $('menuWallet').textContent = SM.saveData.wallet;
    $('menuAchCount').textContent = `${SM.saveData.achievements.length}/${SM.ACHIEVEMENTS.length}`;

    // 模式按钮与提示
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
    const dailyBanner = $('dailyBanner');
    if (dailyBanner) {
      if (mode === 'daily') {
        dailyBanner.classList.remove('hidden');
        dailyBanner.innerHTML = `📅 <b>${today.key} 每日词条：${today.mod.name}</b> — ${today.mod.desc}`;
      } else {
        dailyBanner.classList.add('hidden');
      }
    }
    const diffRow = $('diffRow');
    if (diffRow) diffRow.classList.toggle('hidden', mode === 'daily');

    const ghostBtn = $('ghostToggleBtn');
    if (ghostBtn) ghostBtn.textContent = SM.saveData.showGhost ? '👻 幽灵竞速：开' : '👻 幽灵竞速：关';

    const chip = SM.getChip();
    const chipBadge = $('menuChipBadge');
    if (chipBadge) chipBadge.textContent = `${chip.icon} ${chip.name}`;

    renderMissionsInto($('menuMissions'), false);
  }

  function renderShop() {
    if (!$('shopWallet')) return;
    $('shopWallet').textContent = SM.saveData.wallet;
    document.querySelectorAll('.shop-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === activeShopTab));
    const body = $('shopBody');
    body.innerHTML = '';

    if (activeShopTab === 'skins') {
      const grid = document.createElement('div');
      grid.className = 'skin-grid';
      for (const sk of SM.SKINS) {
        const owned = SM.saveData.unlockedSkins.includes(sk.id);
        const eq = SM.saveData.activeSkin === sk.id;
        const card = document.createElement('div');
        card.className = 'skin-card' + (eq ? ' equipped' : '');
        const tagClass = eq ? 'active' : (owned ? 'owned' : (sk.unlockAch ? 'locked' : ''));
        const tagText = eq ? '已装备' : (owned ? '点击装备' : (sk.unlockAch ? '🏆 成就解锁' : `🪙 ${sk.price}`));
        card.innerHTML = `
          <div class="skin-swatch" style="background:${sk.swatch}">${sk.icon}</div>
          <div class="skin-name">${sk.name}</div>
          <div class="skin-desc">${sk.desc}</div>
          <div class="skin-tag ${tagClass}">${tagText}</div>
        `;
        card.onclick = () => {
          if (owned) {
            SM.saveData.activeSkin = sk.id; SM.persist(); SM.sfx.coin(4); renderShop();
          } else if (!sk.unlockAch && SM.saveData.wallet >= sk.price) {
            SM.saveData.wallet -= sk.price;
            SM.saveData.unlockedSkins.push(sk.id);
            SM.saveData.activeSkin = sk.id;
            SM.persist(); SM.sfx.buy(); renderShop(); refreshMenuUI();
          } else { SM.sfx.hit(); }
        };
        grid.appendChild(card);
      }
      body.appendChild(grid);
    } else if (activeShopTab === 'workshop') {
      const list = document.createElement('div');
      list.className = 'upg-list';
      for (const u of SM.UPGRADES) {
        const lv = SM.getUpgradeLv(u.id);
        const isMax = lv >= u.maxLv;
        const cost = isMax ? 0 : u.costs[lv];
        const dots = Array.from({ length: u.maxLv }, (_, i) => `<span class="upg-dot ${i < lv ? 'on' : ''}"></span>`).join('');
        const row = document.createElement('div');
        row.className = 'upg-row';
        row.innerHTML = `
          <div class="upg-info">
            <div class="upg-head"><span>${u.name}</span><span class="upg-dots">${dots}</span></div>
            <div class="upg-desc">${u.desc(lv)}</div>
          </div>
          <button class="upg-btn ${isMax ? 'max' : ''}" ${isMax ? 'disabled' : ''}>${isMax ? '已满级' : `升级 🪙${cost}`}</button>
        `;
        row.querySelector('.upg-btn').onclick = () => {
          if (isMax) return;
          if (SM.saveData.wallet >= cost) {
            SM.saveData.wallet -= cost;
            SM.saveData.upgrades[u.id] = lv + 1;
            SM.persist(); SM.sfx.buy(); renderShop(); refreshMenuUI();
          } else { SM.sfx.hit(); }
        };
        list.appendChild(row);
      }
      body.appendChild(list);
    } else if (activeShopTab === 'chips') {
      const grid = document.createElement('div');
      grid.className = 'skin-grid';
      for (const ch of SM.CHIPS) {
        const owned = SM.saveData.unlockedChips.includes(ch.id);
        const eq = SM.saveData.activeChip === ch.id;
        const card = document.createElement('div');
        card.className = 'skin-card' + (eq ? ' equipped' : '');
        const tagClass = eq ? 'active' : (owned ? 'owned' : '');
        const tagText = eq ? '已装配' : (owned ? '点击装配' : `🪙 ${ch.price}`);
        card.innerHTML = `
          <div class="skin-swatch" style="background:rgba(56,189,248,.18)">${ch.icon}</div>
          <div class="skin-name">${ch.name}</div>
          <div class="skin-desc">${ch.desc}</div>
          <div class="skin-tag ${tagClass}">${tagText}</div>
        `;
        card.onclick = () => {
          if (owned) {
            SM.saveData.activeChip = ch.id; SM.persist(); SM.sfx.coin(4); renderShop(); refreshMenuUI();
          } else if (SM.saveData.wallet >= ch.price) {
            SM.saveData.wallet -= ch.price;
            SM.saveData.unlockedChips.push(ch.id);
            SM.saveData.activeChip = ch.id;
            SM.persist(); SM.sfx.buy(); renderShop(); refreshMenuUI();
          } else { SM.sfx.hit(); }
        };
        grid.appendChild(card);
      }
      body.appendChild(grid);
    } else if (activeShopTab === 'achievements') {
      const list = document.createElement('div');
      list.className = 'ach-list';
      for (const a of SM.ACHIEVEMENTS) {
        const done = SM.saveData.achievements.includes(a.id);
        const row = document.createElement('div');
        row.className = 'ach-row' + (done ? ' done' : '');
        row.innerHTML = `
          <div class="ach-icon">${a.icon}</div>
          <div class="ach-info">
            <div class="ach-name">${a.name} ${done ? '✅' : ''}</div>
            <div class="ach-desc">${a.desc}</div>
          </div>
          <div class="ach-reward">+${a.reward}🪙</div>
        `;
        list.appendChild(row);
      }
      body.appendChild(list);
    }
  }

  function openShop(origin, tab = 'skins') {
    prevShopOrigin = origin;
    activeShopTab = tab;
    $('startPanel').classList.add('hidden');
    $('overPanel').classList.add('hidden');
    $('shopPanel').classList.remove('hidden');
    renderShop();
  }
  function closeShop() {
    $('shopPanel').classList.add('hidden');
    if (prevShopOrigin === 'over') $('overPanel').classList.remove('hidden');
    else { refreshMenuUI(); $('startPanel').classList.remove('hidden'); }
  }

  function goMenu() {
    SM.rotateCompletedMissions();
    G.state = 'menu';
    reset();
    $('hudBtns').classList.add('hidden');
    $('dashTouchBtn').classList.add('hidden');
    $('overPanel').classList.add('hidden');
    $('pausePanel').classList.add('hidden');
    $('shopPanel').classList.add('hidden');
    $('cardPanel').classList.add('hidden');
    refreshMenuUI();
    $('startPanel').classList.remove('hidden');
  }

  function startGame() {
    SM.rotateCompletedMissions();
    G.state = 'play';
    reset();
    SM.ensureAudio();
    $('startPanel').classList.add('hidden');
    $('overPanel').classList.add('hidden');
    $('pausePanel').classList.add('hidden');
    $('shopPanel').classList.add('hidden');
    $('cardPanel').classList.add('hidden');
    $('hudBtns').classList.remove('hidden');
    $('dashTouchBtn').classList.remove('hidden');
    for (const k in keys) keys[k] = false;
    downHeld = false;
    lastFrame = performance.now();
  }

  function togglePause() {
    if (G.state === 'play') {
      G.state = 'pause';
      $('pausePanel').classList.remove('hidden');
    } else if (G.state === 'pause') {
      G.state = 'play';
      $('pausePanel').classList.add('hidden');
      lastFrame = performance.now();
    }
  }

  function toggleMute() {
    SM.saveData.muted = !SM.saveData.muted;
    SM.persist();
    if ($('bgmBtn')) $('bgmBtn').textContent = SM.saveData.muted ? '🔇' : '🔊';
  }

  // ====== 初始化与启动循环 ======
  let lastFrame = performance.now();

  SM.init = function () {
    const canvas = $('game');
    const ctx = canvas.getContext('2d');
    const stage = $('stage');

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const maxW = window.innerWidth * 0.96, maxH = window.innerHeight * 0.92;
      const scale = Math.min(maxW / SM.W, maxH / SM.H);
      const cw = Math.round(SM.W * scale), ch = Math.round(SM.H * scale);
      canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
      stage.style.width = cw + 'px'; stage.style.height = ch + 'px';
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
      ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    }
    window.addEventListener('resize', resize);
    resize();

    reset();
    refreshMenuUI();

    // 按钮绑定
    $('bgmBtn').onclick = toggleMute;
    $('bgmBtn').textContent = SM.saveData.muted ? '🔇' : '🔊';
    $('pauseHudBtn').onclick = togglePause;

    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.onclick = () => {
        SM.saveData.mode = btn.dataset.mode;
        SM.persist();
        refreshMenuUI();
      };
    });
    document.querySelectorAll('.diff-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.diff === SM.saveData.difficulty);
      btn.onclick = () => {
        SM.saveData.difficulty = btn.dataset.diff;
        SM.persist();
        document.querySelectorAll('.diff-btn').forEach(b => b.classList.toggle('active', b === btn));
      };
    });
    document.querySelectorAll('.shop-tab').forEach(tab => {
      tab.onclick = () => { activeShopTab = tab.dataset.tab; renderShop(); };
    });

    $('ghostToggleBtn').onclick = () => {
      SM.saveData.showGhost = !SM.saveData.showGhost;
      SM.persist();
      refreshMenuUI();
    };
    $('openShopBtn').onclick = () => openShop('menu', 'skins');
    $('openWorkshopBtn').onclick = () => openShop('menu', 'workshop');
    $('openAchBtn').onclick = () => openShop('menu', 'achievements');
    $('overShopBtn').onclick = () => openShop('over', 'workshop');
    $('closeShopBtn').onclick = closeShop;
    $('startBtn').onclick = startGame;
    $('restartBtn').onclick = startGame;
    $('resumeBtn').onclick = togglePause;
    $('pauseRestartBtn').onclick = startGame;
    $('backMenuBtn').onclick = goMenu;
    $('pauseMenuBtn').onclick = goMenu;

    // 键盘事件
    window.addEventListener('keydown', e => {
      const k = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault();
      if (keys[k]) return;
      keys[k] = true;
      if (k === 'KeyM') { toggleMute(); return; }
      if (G.state === 'card') {
        if (k === 'Digit1' && G.pendingCardChoices[0]) applyCard(G.pendingCardChoices[0]);
        if (k === 'Digit2' && G.pendingCardChoices[1]) applyCard(G.pendingCardChoices[1]);
        if (k === 'Digit3' && G.pendingCardChoices[2]) applyCard(G.pendingCardChoices[2]);
        return;
      }
      if (G.state === 'menu' && $('shopPanel').classList.contains('hidden') && (k === 'Space' || k === 'Enter')) return startGame();
      if (G.state === 'over' && $('shopPanel').classList.contains('hidden') && (k === 'Space' || k === 'Enter')) return startGame();
      if (k === 'KeyP' || k === 'Escape') {
        if (!$('shopPanel').classList.contains('hidden')) { closeShop(); return; }
        return togglePause();
      }
      if (k === 'Space' || k === 'ArrowUp' || k === 'KeyW') jumpPress();
      if (k === 'ArrowDown' || k === 'KeyS') downPress();
      if (k === 'ShiftLeft' || k === 'ShiftRight' || k === 'ArrowRight' || k === 'KeyD' || k === 'KeyK') triggerDash();
    });
    window.addEventListener('keyup', e => {
      const k = e.code;
      keys[k] = false;
      if (k === 'Space' || k === 'ArrowUp' || k === 'KeyW') jumpRelease();
      if (k === 'ArrowDown' || k === 'KeyS') downHeld = false;
    });

    // 触控适配：右半屏跳跃/升空，左半屏滑铲/下穿/速降，右下角按钮冲刺
    const touches = {};
    canvas.addEventListener('pointerdown', e => {
      if (G.state !== 'play') return;
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      const left = (e.clientX - r.left) < r.width / 2;
      touches[e.pointerId] = left ? 'slide' : 'jump';
      if (left) downPress(); else jumpPress();
    });
    const endTouch = e => {
      const t = touches[e.pointerId];
      if (t === 'slide') downHeld = Object.values(touches).filter(v => v === 'slide').length > 1;
      if (t === 'jump') jumpRelease();
      delete touches[e.pointerId];
    };
    canvas.addEventListener('pointerup', endTouch);
    canvas.addEventListener('pointercancel', endTouch);
    $('dashTouchBtn').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); triggerDash(); });

    function loop(now) {
      let dt = (now - lastFrame) / 1000;
      lastFrame = now;
      if (dt > 0.05) dt = 0.05;
      if (G.state === 'play') {
        SM.update(dt);
      } else if (G.state === 'menu') {
        G.player.runPhase += dt * 11;
        G.time += dt;
        G.distance += 135 * dt;
        for (const c of G.clouds) { c.x -= 16 * dt * c.s; if (c.x < -120) c.x = SM.W + 50; }
        for (const fg of G.fgProps) {
          fg.x -= 145 * dt;
          if (fg.x + fg.w < -80) { fg.x = SM.W + SM.vrand(60, 220); fg.w = SM.vrand(24, 52); fg.h = SM.vrand(20, 40); }
        }
        G.player.scarfPts[0].x = G.player.x - 3; G.player.scarfPts[0].y = G.player.y - 59;
        for (let i = 1; i < G.player.scarfPts.length; i++) {
          G.player.scarfPts[i].x = G.player.x - 3 - i * 5.8;
          G.player.scarfPts[i].y = G.player.y - 59 + Math.sin(G.time * 18 - i * 0.8) * (2.2 + i * 0.45);
        }
      }
      SM.render(ctx, G);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  };
})();
