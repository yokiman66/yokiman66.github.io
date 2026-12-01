// ============================================================================
// 单词勇者：魔方大陆 — 60FPS HiDPI 奇幻战斗画布渲染引擎
// ============================================================================
window.WQ_Renderer = (() => {
  const LW = 680;
  const LH = 340;
  const GROUND_Y = 272;

  let canvas = null;
  let ctx = null;
  let time = 0;
  let shake = 0;
  let zoomKick = 0;
  let flashColor = null;
  let flashAlpha = 0;

  // 粒子、弹道与飘字池
  const particles = [];
  const projectiles = [];
  const popTexts = [];
  const slashArcs = [];
  const bgotes = Array.from({ length: 26 }, () => ({
    x: Math.random() * LW,
    y: Math.random() * (GROUND_Y - 20),
    r: 1.2 + Math.random() * 2.5,
    sp: 8 + Math.random() * 18,
    ph: Math.random() * Math.PI * 2
  }));

  // 角色动画状态
  const anim = {
    heroLunge: 0,
    heroHurt: 0,
    petLunge: 0,
    enemyLunge: 0,
    enemyHurt: 0,
    victoryJump: 0
  };

  let stateGetter = () => null;

  function init(canvasEl, getStateFn) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    stateGetter = getStateFn;
    resize();
    window.addEventListener('resize', resize);
    let last = performance.now();
    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      update(dt);
      render();
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  function resize() {
    if (!canvas || !canvas.parentElement) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
  }

  // ---- 外部触发视觉特效接口 ----
  function triggerAttackFX(opts = {}) {
    const { elem = 'fire', isCrit = false, fromPet = false, dmg = 20, label = '' } = opts;
    if (fromPet) anim.petLunge = 1;
    else anim.heroLunge = 1;

    const sx = fromPet ? 105 : 195;
    const sy = fromPet ? 212 : 210;
    const tx = 495;
    const ty = 205;

    const colMap = {
      fire: '#fb923c',
      bolt: '#facc15',
      ice: '#38bdf8',
      leaf: '#4ade80',
      star: '#e879f9',
      water: '#38bdf8',
      arcane: '#818cf8'
    };
    const col = colMap[elem] || '#fb923c';

    projectiles.push({
      x: sx, y: sy, sx, sy, tx, ty,
      t: 0, dur: fromPet ? 0.24 : 0.2,
      col, isCrit, dmg, label, elem
    });
  }

  function triggerHealFX(amount, shieldGain = 0) {
    anim.heroLunge = 0.45;
    for (let i = 0; i < 22; i++) {
      particles.push({
        x: 165 + (Math.random() - 0.5) * 80,
        y: 255 - Math.random() * 40,
        vx: (Math.random() - 0.5) * 40,
        vy: -55 - Math.random() * 70,
        r: 2.5 + Math.random() * 3.5,
        col: i % 2 === 0 ? '#4ade80' : '#38bdf8',
        life: 0.75, maxLife: 0.75
      });
    }
    if (amount > 0) addPopText(165, 162, `+${amount} HP`, '#4ade80', false);
    if (shieldGain > 0) addPopText(165, amount > 0 ? 136 : 162, `+${shieldGain} 护盾`, '#38bdf8', false);
  }

  function triggerEnemyAttackFX(dmgDealt, blocked) {
    anim.enemyLunge = 1;
    setTimeout(() => {
      anim.heroHurt = dmgDealt > 0 ? 1 : 0.35;
      shake = dmgDealt > 0 ? 8 : 4;
      flashColor = dmgDealt > 0 ? '#ef4444' : '#38bdf8';
      flashAlpha = dmgDealt > 0 ? 0.26 : 0.18;
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 60 + Math.random() * 140;
        particles.push({
          x: 175, y: 215,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          r: 2.5 + Math.random() * 3.5,
          col: dmgDealt > 0 ? '#f87171' : '#7dd3fc',
          life: 0.5, maxLife: 0.5
        });
      }
      if (blocked > 0) addPopText(170, 148, `🛡️抵挡 ${blocked}`, '#7dd3fc', false);
      if (dmgDealt > 0) addPopText(165, 176, `-${dmgDealt}`, '#f87171', true);
    }, 150);
  }

  function triggerParryFX(reflectDmg) {
    anim.enemyLunge = 0.85;
    anim.heroLunge = 0.7;
    shake = 10;
    zoomKick = 0.045;
    flashColor = '#fde047';
    flashAlpha = 0.32;
    slashArcs.push({ x: 205, y: 210, r: 62, col: '#fde047', life: 0.35, maxLife: 0.35 });
    addPopText(175, 132, '⚡完美弹反!!', '#fde047', true);
    triggerAttackFX({ elem: 'bolt', isCrit: true, dmg: reflectDmg, label: '⚡弹反' });
  }

  function triggerBombHurtFX(dmg) {
    anim.heroHurt = 1.1;
    shake = 11;
    flashColor = '#ef4444';
    flashAlpha = 0.35;
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 70 + Math.random() * 160;
      particles.push({
        x: 175, y: 205,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: 3 + Math.random() * 4,
        col: i % 2 === 0 ? '#fb923c' : '#ef4444',
        life: 0.55, maxLife: 0.55
      });
    }
    addPopText(170, 152, `💣炸弹爆炸 -${dmg}!`, '#f87171', true);
  }

  function triggerUltimateFX(dmg) {
    anim.heroLunge = 1.2;
    anim.petLunge = 1.2;
    shake = 14;
    zoomKick = 0.065;
    flashColor = '#fde047';
    flashAlpha = 0.42;
    anim.enemyHurt = 1.3;
    slashArcs.push({ x: 500, y: 205, r: 95, col: '#fde047', life: 0.45, maxLife: 0.45 });
    slashArcs.push({ x: 500, y: 205, r: 68, col: '#e879f9', life: 0.4, maxLife: 0.4 });
    for (let i = 0; i < 42; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 90 + Math.random() * 240;
      particles.push({
        x: 500, y: 200,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: 3 + Math.random() * 4.5,
        col: ['#fde047', '#f472b6', '#38bdf8', '#c084fc'][i % 4],
        life: 0.75, maxLife: 0.75
      });
    }
    addPopText(500, 130, `🌟星穹奥义 -${dmg}!`, '#fde047', true);
  }

  function addPopText(x, y, text, col = '#fff', big = false) {
    popTexts.push({ x, y, text, col, big, vy: -42, life: 1.05, maxLife: 1.05 });
  }

  function setVictoryPose(on) {
    anim.victoryJump = on ? 1 : 0;
  }

  function update(dt) {
    time += dt;
    shake = Math.max(0, shake - dt * 28);
    zoomKick = Math.max(0, zoomKick - dt * 0.22);
    flashAlpha = Math.max(0, flashAlpha - dt * 1.1);

    anim.heroLunge = Math.max(0, anim.heroLunge - dt * 3.8);
    anim.heroHurt = Math.max(0, anim.heroHurt - dt * 3.2);
    anim.petLunge = Math.max(0, anim.petLunge - dt * 3.5);
    anim.enemyLunge = Math.max(0, anim.enemyLunge - dt * 3.8);
    anim.enemyHurt = Math.max(0, anim.enemyHurt - dt * 3.2);

    for (const m of bgotes) {
      m.y -= m.sp * dt * 0.45;
      m.x += Math.sin(time * 1.5 + m.ph) * 8 * dt;
      if (m.y < -10) { m.y = GROUND_Y - 12; m.x = Math.random() * LW; }
    }

    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.t += dt / p.dur;
      const k = Math.min(1, p.t);
      p.x = p.sx + (p.tx - p.sx) * k;
      p.y = p.sy + (p.ty - p.sy) * k - Math.sin(k * Math.PI) * 38;
      // 拖尾粒子
      particles.push({
        x: p.x + (Math.random() - 0.5) * 8,
        y: p.y + (Math.random() - 0.5) * 8,
        vx: -30 - Math.random() * 40,
        vy: (Math.random() - 0.5) * 35,
        r: p.isCrit ? 4.5 : 3.2,
        col: p.col,
        life: 0.25, maxLife: 0.25
      });
      if (p.t >= 1) {
        // 命中爆发！
        anim.enemyHurt = p.isCrit ? 1.15 : 0.85;
        shake = Math.max(shake, p.isCrit ? 10 : 5.5);
        if (p.isCrit) zoomKick = 0.04;
        slashArcs.push({ x: p.tx, y: p.ty, r: p.isCrit ? 70 : 48, col: p.col, life: 0.28, maxLife: 0.28 });
        for (let j = 0; j < (p.isCrit ? 26 : 15); j++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 70 + Math.random() * 180;
          particles.push({
            x: p.tx, y: p.ty,
            vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
            r: 2.5 + Math.random() * 3.8,
            col: j % 3 === 0 ? '#ffffff' : p.col,
            life: 0.48, maxLife: 0.48
          });
        }
        const txt = p.label ? `${p.label} -${p.dmg}` : (p.isCrit ? `💥暴击 -${p.dmg}!` : `-${p.dmg}`);
        addPopText(p.tx + (Math.random() - 0.5) * 24, p.ty - 46, txt, p.isCrit ? '#fde047' : p.col, p.isCrit);
        projectiles.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    for (let i = slashArcs.length - 1; i >= 0; i--) {
      slashArcs[i].life -= dt;
      if (slashArcs[i].life <= 0) slashArcs.splice(i, 1);
    }

    for (let i = popTexts.length - 1; i >= 0; i--) {
      const f = popTexts[i];
      f.y += f.vy * dt;
      f.vy *= 0.94;
      f.life -= dt;
      if (f.life <= 0) popTexts.splice(i, 1);
    }
  }

  function roundRect(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawFullBleedSkyAndGround(island, cw, ch, scale, oy) {
    const th = island ? island.theme : { sky1: '#1e1b4b', sky2: '#312e81', ground: '#3730a3', accent: '#818cf8', glow: '#c7d2fe' };
    const gy = oy + GROUND_Y * scale;
    const sky = ctx.createLinearGradient(0, 0, 0, Math.max(10, gy));
    sky.addColorStop(0, th.sky1);
    sky.addColorStop(1, th.sky2);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, cw, Math.max(0, gy + 2));

    const grd = ctx.createLinearGradient(0, gy, 0, ch);
    grd.addColorStop(0, th.ground);
    grd.addColorStop(1, '#090d1a');
    ctx.fillStyle = grd;
    ctx.fillRect(0, gy, cw, Math.max(0, ch - gy + 2));

    ctx.strokeStyle = th.accent + '66';
    ctx.lineWidth = Math.max(1.5, 2 * scale);
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(cw, gy);
    ctx.stroke();
  }

  function drawSceneBackdrop(island) {
    const th = island ? island.theme : { sky1: '#1e1b4b', sky2: '#312e81', ground: '#3730a3', accent: '#818cf8', glow: '#c7d2fe' };

    // 远景光晕与星尘萤火
    const rg = ctx.createRadialGradient(LW * 0.5, GROUND_Y * 0.45, 10, LW * 0.5, GROUND_Y * 0.45, 290);
    rg.addColorStop(0, th.accent + '33');
    rg.addColorStop(1, 'transparent');
    ctx.fillStyle = rg;
    ctx.fillRect(-120, -120, LW + 240, GROUND_Y + 120);

    const id = island ? island.id : 'school';
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = th.accent;
    if (id === 'clock') {
      // 旋转魔法齿轮
      for (const [gx, gy, gr, dir] of [[150, 95, 48, 1], [235, 130, 32, -1], [540, 88, 44, 1]]) {
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(time * 0.45 * dir);
        ctx.beginPath();
        ctx.arc(0, 0, gr * 0.72, 0, Math.PI * 2);
        ctx.lineWidth = 8;
        ctx.strokeStyle = th.accent;
        ctx.stroke();
        for (let k = 0; k < 8; k++) {
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-5, -gr, 10, 13);
        }
        ctx.restore();
      }
    } else if (id === 'weather') {
      // 彩虹桥与云朵
      ctx.lineWidth = 7;
      ['#f87171', '#fbbf24', '#4ade80', '#38bdf8', '#a855f7'].forEach((c, idx) => {
        ctx.strokeStyle = c;
        ctx.beginPath();
        ctx.arc(LW * 0.5, GROUND_Y + 35, 195 - idx * 8, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      });
    } else if (id === 'farm') {
      // 远山与旋转大风车
      ctx.beginPath();
      ctx.arc(170, GROUND_Y + 40, 150, Math.PI, 0);
      ctx.arc(470, GROUND_Y + 55, 180, Math.PI, 0);
      ctx.fill();
      ctx.save();
      ctx.translate(340, 165);
      ctx.fillRect(-14, 0, 28, 108);
      ctx.rotate(time * 0.8);
      for (let k = 0; k < 4; k++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillRect(-5, -62, 10, 58);
      }
      ctx.restore();
    } else {
      // 奇幻拱窗/远方魔塔剪影
      for (let i = 0; i < 4; i++) {
        const bx = 95 + i * 155;
        roundRect(bx, 68 + (i % 2) * 18, 64, 150, 32);
        ctx.fill();
      }
    }
    ctx.restore();

    // 漂浮星尘粒子
    for (const m of bgotes) {
      ctx.fillStyle = th.glow;
      ctx.globalAlpha = 0.35 + Math.sin(time * 3 + m.ph) * 0.25;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 左右脚下光环法阵
    for (const cx of [165, 500]) {
      ctx.save();
      ctx.translate(cx, GROUND_Y + 8);
      ctx.scale(1, 0.28);
      ctx.strokeStyle = th.glow + '55';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPet(pet, petLv) {
    if (!pet) return;
    const evo = petLv >= 6 ? 2 : petLv >= 3 ? 1 : 0;
    const bob = Math.sin(time * 4.2 + 1) * 5;
    const px = 92 + anim.petLunge * 36;
    const py = 228 + bob;

    ctx.save();
    ctx.translate(px, py);

    // 进化光环
    if (evo >= 1) {
      ctx.save();
      ctx.strokeStyle = pet.glow;
      ctx.globalAlpha = 0.45 + Math.sin(time * 5) * 0.2;
      ctx.lineWidth = evo === 2 ? 3 : 1.8;
      ctx.beginPath();
      ctx.arc(0, -4, 26 + evo * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 宠物翅膀/尾巴
    ctx.fillStyle = pet.color;
    const wag = Math.sin(time * 8) * 0.25;
    ctx.save();
    ctx.rotate(-0.3 + wag);
    ctx.beginPath();
    ctx.ellipse(-18, 2, 12 + evo * 3, 6, -0.3, 0, Math.PI * 2);
    ctx.fill();
    if (pet.id === 'fox' && evo >= 1) {
      ctx.beginPath();
      ctx.ellipse(-16, -7, 11 + evo * 2, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 圆润身体与耳朵/鹿角
    ctx.fillStyle = pet.color;
    ctx.beginPath();
    ctx.arc(0, 0, 19 + evo * 2, 0, Math.PI * 2);
    ctx.fill();

    // 耳朵 / 特征
    if (pet.id === 'fox' || pet.id === 'kitty') {
      ctx.beginPath();
      ctx.moveTo(-14, -12); ctx.lineTo(-18, -28); ctx.lineTo(-4, -18);
      ctx.moveTo(14, -12); ctx.lineTo(18, -28); ctx.lineTo(4, -18);
      ctx.fill();
    } else if (pet.id === 'deer') {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-7, -17); ctx.lineTo(-13, -31); ctx.moveTo(-10, -24); ctx.lineTo(-17, -25);
      ctx.moveTo(7, -17); ctx.lineTo(13, -31); ctx.moveTo(10, -24); ctx.lineTo(17, -25);
      ctx.stroke();
    } else if (pet.id === 'dragon') {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-8, -16); ctx.lineTo(-13, -30); ctx.lineTo(-2, -18);
      ctx.moveTo(8, -16); ctx.lineTo(13, -30); ctx.lineTo(2, -18);
      ctx.fill();
    }

    // 肚皮与萌眼
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.beginPath();
    ctx.arc(2, 5, 11, 0, Math.PI * 2);
    ctx.fill();

    const blink = Math.sin(time * 2.1 + 0.7) > 0.97;
    ctx.fillStyle = '#0f172a';
    if (blink) {
      ctx.fillRect(-7, -5, 5, 2);
      ctx.fillRect(5, -5, 5, 2);
    } else {
      ctx.beginPath();
      ctx.arc(-4, -5, 2.8, 0, Math.PI * 2);
      ctx.arc(7, -5, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(-5, -7, 1.5, 1.5);
      ctx.fillRect(6, -7, 1.5, 1.5);
    }

    // 圣兽阶段小皇冠
    if (evo === 2) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-8, -21); ctx.lineTo(-10, -30); ctx.lineTo(-3, -25);
      ctx.lineTo(0, -32); ctx.lineTo(3, -25); ctx.lineTo(10, -30); ctx.lineTo(8, -21);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHero(st) {
    const bob = Math.sin(time * 4.5) * 3.5;
    const vJump = anim.victoryJump ? Math.abs(Math.sin(time * 7)) * 18 : 0;
    const hx = 170 + anim.heroLunge * 48 - anim.heroHurt * 16;
    const hy = GROUND_Y - vJump;

    ctx.save();
    ctx.translate(hx, hy);

    // 飘扬红披风
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(-8, -46 + bob);
    const wave1 = Math.sin(time * 9) * 6;
    const wave2 = Math.cos(time * 8) * 8;
    ctx.quadraticCurveTo(-34, -34 + wave1, -44, -12 + wave2);
    ctx.quadraticCurveTo(-24, -10, -6, -22 + bob);
    ctx.closePath();
    ctx.fill();

    // 双腿与战靴
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-11, -18, 8, 18);
    ctx.fillRect(3, -18, 8, 18);

    // 勇者蓝金铠甲身躯
    ctx.fillStyle = '#2563eb';
    roundRect(-16, -48 + bob, 32, 33, 9);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-16, -29 + bob, 32, 5);

    // 头部与魔法骑士帽
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -63 + bob, 17, 0, Math.PI * 2);
    ctx.fill();

    // 眼神表情
    ctx.fillStyle = '#0f172a';
    if (anim.heroHurt > 0.2) {
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(-6, -66 + bob); ctx.lineTo(-1, -62 + bob); ctx.lineTo(-6, -59 + bob);
      ctx.moveTo(9, -66 + bob); ctx.lineTo(4, -62 + bob); ctx.lineTo(9, -59 + bob);
      ctx.stroke();
    } else {
      const blink = Math.sin(time * 2.6) > 0.975;
      if (blink) {
        ctx.fillRect(-5, -63 + bob, 5, 2);
        ctx.fillRect(5, -63 + bob, 5, 2);
      } else {
        ctx.beginPath();
        ctx.arc(-3, -63 + bob, 2.8, 0, Math.PI * 2);
        ctx.arc(7, -63 + bob, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      // 微笑嘴角
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(2, -57 + bob, 4, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }

    // 蓝色星芒魔导帽
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.ellipse(0, -75 + bob, 24, 6, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-15, -75 + bob);
    ctx.quadraticCurveTo(-4, -106 + bob, -18, -108 + bob);
    ctx.quadraticCurveTo(6, -98 + bob, 15, -75 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -78 + bob, 4, 0, Math.PI * 2);
    ctx.fill();

    // 符文魔剑法杖
    ctx.save();
    ctx.translate(14, -36 + bob);
    ctx.rotate(-0.35 + anim.heroLunge * 1.15);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-3, -6, 6, 16);
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.moveTo(-5, -6);
    ctx.lineTo(0, -44);
    ctx.lineTo(5, -6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, -14, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 圣光护盾罩（若处于完美弹反窗口则闪耀金芒！）
    if (st && st.heroShield > 0) {
      const parryActive = st.heroParryTimer > 0;
      ctx.save();
      ctx.strokeStyle = parryActive ? '#fde047' : '#38bdf8';
      ctx.fillStyle = parryActive ? 'rgba(250, 204, 21, 0.2)' : 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = parryActive ? 3.2 : 2.5;
      ctx.beginPath();
      ctx.arc(0, -45, 52 + Math.sin(time * 8) * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawEnemy(st) {
    if (!st || !st.enemy || st.enemy.hp <= 0) return;
    const e = st.enemy;
    const isBoss = !!e.isBoss;
    const sc = isBoss ? 1.32 : 1.0;
    const floatShapes = ['bat', 'owl', 'ghost', 'cloud', 'dragon'];
    const isFloat = floatShapes.includes(e.shape);
    const bob = Math.sin(time * (isFloat ? 4.2 : 3.2)) * (isFloat ? 8 : 3.5);
    const atb = Math.max(0, Math.min(1, e.atb || 0));
    const rageJitter = (atb >= 0.75 && !st.enemyFrozen && !st.enemyStunTimer) ? Math.sin(time * 42) * 3.2 : 0;
    const ex = 505 - anim.enemyLunge * 54 + anim.enemyHurt * 14 + rageJitter;
    const ey = (isFloat ? GROUND_Y - 26 : GROUND_Y) + bob;

    ctx.save();
    ctx.translate(ex, ey);
    ctx.scale(sc, sc);

    // 狂暴重击蓄力红光气焰
    if (e.heavyCharging && !st.enemyStunTimer) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
      ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -32, 46 + Math.sin(time * 14) * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (anim.enemyHurt > 0.25) {
      ctx.filter = 'brightness(1.75)';
    }

    // 怪物主体绘制（多种趣味造型）
    const col = e.color || '#a855f7';
    ctx.fillStyle = col;

    if (e.shape === 'slime') {
      ctx.beginPath();
      ctx.moveTo(-34, 0);
      ctx.quadraticCurveTo(-36, -50, 0, -54);
      ctx.quadraticCurveTo(36, -50, 34, 0);
      ctx.closePath();
      ctx.fill();
    } else if (e.shape === 'bat' || e.shape === 'owl') {
      const flap = Math.sin(time * 12) * 14;
      ctx.beginPath();
      ctx.moveTo(-18, -28); ctx.quadraticCurveTo(-52, -52 + flap, -44, -14 + flap * 0.5); ctx.lineTo(-16, -16);
      ctx.moveTo(18, -28); ctx.quadraticCurveTo(52, -52 + flap, 44, -14 + flap * 0.5); ctx.lineTo(16, -16);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -26, 24, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.shape === 'mimic') {
      ctx.fillStyle = '#92400e';
      roundRect(-32, -46, 64, 46, 8);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.strokeRect(-30, -44, 60, 42);
      ctx.fillStyle = col;
      ctx.fillRect(-26, -26, 52, 10);
      // 小尖牙
      ctx.fillStyle = '#fff';
      for (let t = -20; t <= 16; t += 12) {
        ctx.beginPath();
        ctx.moveTo(t, -26); ctx.lineTo(t + 5, -18); ctx.lineTo(t + 10, -26);
        ctx.fill();
      }
    } else if (e.shape === 'ghost' || e.shape === 'cloud') {
      ctx.beginPath();
      ctx.arc(0, -34, 28, Math.PI, 0);
      ctx.lineTo(28, -4);
      for (let k = 28; k > -28; k -= 14) {
        ctx.quadraticCurveTo(k - 7, 6, k - 14, -4);
      }
      ctx.closePath();
      ctx.fill();
    } else if (e.shape === 'dragon') {
      // 霸气巨龙双翼与龙角
      const flap = Math.sin(time * 7) * 12;
      ctx.fillStyle = col + 'cc';
      ctx.beginPath();
      ctx.moveTo(-12, -42); ctx.lineTo(-56, -74 + flap); ctx.lineTo(-42, -22); ctx.closePath();
      ctx.moveTo(12, -42); ctx.lineTo(56, -74 + flap); ctx.lineTo(42, -22); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = col;
      roundRect(-28, -64, 56, 60, 22);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-16, -60); ctx.lineTo(-26, -84); ctx.lineTo(-6, -63);
      ctx.moveTo(16, -60); ctx.lineTo(26, -84); ctx.lineTo(6, -63);
      ctx.fill();
    } else {
      // golem / beast
      roundRect(-32, -62, 64, 62, 16);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(-22, -58); ctx.lineTo(-30, -76); ctx.lineTo(-12, -60);
      ctx.moveTo(22, -58); ctx.lineTo(30, -76); ctx.lineTo(12, -60);
      ctx.fill();
    }

    // 怪物生动大眼睛
    const eyeY = e.shape === 'mimic' ? -35 : e.shape === 'dragon' ? -42 : -32;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-11, eyeY, 6.5, 0, Math.PI * 2);
    ctx.arc(9, eyeY, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-12.5, eyeY, 3.2, 0, Math.PI * 2);
    ctx.arc(7.5, eyeY, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // 即将攻击时愤怒挑眉！
    if (atb >= 0.65 || e.heavyCharging) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-19, eyeY - 9); ctx.lineTo(-5, eyeY - 5);
      ctx.moveTo(17, eyeY - 9); ctx.lineTo(3, eyeY - 5);
      ctx.stroke();
    }

    // Boss 皇冠
    if (isBoss) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-16, -68); ctx.lineTo(-20, -84); ctx.lineTo(-8, -74);
      ctx.lineTo(0, -88); ctx.lineTo(8, -74); ctx.lineTo(20, -84); ctx.lineTo(16, -68);
      ctx.closePath();
      ctx.fill();
    }

    // 冰冻特效
    if (st.enemyFrozen > 0) {
      ctx.fillStyle = 'rgba(103, 232, 249, 0.35)';
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.5;
      roundRect(-38, -72, 76, 76, 14);
      ctx.fill();
      ctx.stroke();
    }

    // 破招眩晕星星特效
    if (st.enemyStunTimer > 0) {
      ctx.save();
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 16px sans-serif';
      for (let k = 0; k < 3; k++) {
        const ang = time * 4.5 + (k * Math.PI * 2) / 3;
        ctx.fillText('⭐', Math.cos(ang) * 26 - 8, -76 + Math.sin(ang) * 7);
      }
      ctx.restore();
    }

    // Boss 句型语法结界护盾
    if (st.bossShieldActive) {
      ctx.save();
      ctx.translate(0, -34);
      ctx.rotate(time * 1.4);
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.filter = 'none';
    ctx.restore();

    // 怪物头顶实时 ATB 蓄力攻击条 + 攻击预警胶囊！
    const intentX = ex;
    const intentY = ey - (isBoss ? 126 : 92);
    ctx.save();
    ctx.translate(intentX, intentY);
    const urgent = atb >= 0.72 && !st.enemyFrozen && !st.enemyStunTimer;
    const boxW = e.heavyCharging ? 162 : 136;
    ctx.fillStyle = urgent ? 'rgba(185, 28, 28, 0.92)' : 'rgba(15, 23, 42, 0.86)';
    ctx.strokeStyle = e.heavyCharging ? '#f43f5e' : urgent ? '#fde047' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = urgent || e.heavyCharging ? 2.2 : 1.5;
    roundRect(-boxW / 2, -18, boxW, 34, 11);
    ctx.fill();
    ctx.stroke();

    // ATB 进度槽
    const barW = boxW - 18;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    roundRect(-barW / 2, 6, barW, 6, 3);
    ctx.fill();
    ctx.fillStyle = st.enemyFrozen > 0
      ? '#67e8f9'
      : st.enemyStunTimer > 0
        ? '#fde047'
        : e.heavyCharging
          ? '#fb7185'
          : urgent
            ? '#fde047'
            : '#fb923c';
    roundRect(-barW / 2, 6, barW * atb, 6, 3);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11.5px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    const nextDmg = e.heavyCharging ? Math.round(e.atk * 1.55) : e.atk;
    const intentTxt = st.enemyFrozen > 0
      ? `❄️ 冰封 ${st.enemyFrozen.toFixed(1)}s`
      : st.enemyStunTimer > 0
        ? `💫 破招眩晕 ${st.enemyStunTimer.toFixed(1)}s`
        : e.heavyCharging
          ? `💀重击 ${nextDmg} (≥5词打断!)`
          : urgent
            ? `⚠️ 即将猛击 ${nextDmg}!`
            : `⚔️ 蓄力攻 ${nextDmg}`;
    ctx.fillText(intentTxt, 0, -2);
    ctx.restore();
  }

  function drawVFX() {
    // 刀光圆弧
    for (const s of slashArcs) {
      const k = s.life / s.maxLife;
      ctx.save();
      ctx.strokeStyle = s.col;
      ctx.globalAlpha = k;
      ctx.lineWidth = 6 * k;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * (1.15 - k * 0.35), -0.8, 1.9);
      ctx.stroke();
      ctx.restore();
    }

    // 飞行魔法弹
    for (const p of projectiles) {
      ctx.save();
      ctx.fillStyle = p.col;
      ctx.shadowColor = p.col;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.isCrit ? 11 : 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.isCrit ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 粒子
    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.col;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 弹跳飘字
    for (const f of popTexts) {
      const k = Math.min(1, f.life / f.maxLife);
      ctx.save();
      ctx.globalAlpha = Math.min(1, k * 2.2);
      ctx.translate(f.x, f.y);
      ctx.font = f.big
        ? '900 22px "PingFang SC","Microsoft YaHei",sans-serif'
        : 'bold 15px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.col;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
  }

  function render() {
    if (!ctx || !canvas) return;
    const cw = canvas.width;
    const ch = canvas.height;
    if (cw < 10 || ch < 10) return;

    const st = stateGetter ? stateGetter() : null;
    // 无黑边满屏背景 + 角色安全区内居中缩放（任何屏幕比例均不裁剪角色！）
    const scale = Math.min(cw / 590, ch / 315) * (1 + zoomKick);
    const ox = (cw - LW * scale) * 0.5 + (shake > 0 ? (Math.random() - 0.5) * shake * scale : 0);
    const oy = (ch - LH * scale) * 0.58 + (shake > 0 ? (Math.random() - 0.5) * shake * scale : 0);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawFullBleedSkyAndGround(st ? st.island : null, cw, ch, scale, oy);

    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, ox, oy);

    drawSceneBackdrop(st ? st.island : null);
    drawPet(st ? st.pet : null, st ? st.petLv : 1);
    drawHero(st);
    drawEnemy(st);
    drawVFX();
    ctx.restore();

    if (flashAlpha > 0 && flashColor) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = flashColor;
      ctx.globalAlpha = flashAlpha;
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
    }
  }

  return {
    init,
    resize,
    triggerAttackFX,
    triggerHealFX,
    triggerEnemyAttackFX,
    triggerParryFX,
    triggerBombHurtFX,
    triggerUltimateFX,
    addPopText,
    setVictoryPose
  };
})();
