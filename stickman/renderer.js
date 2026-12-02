(() => {
  const SM = (window.SM = window.SM || {});

  function roundRect(ctx, x, y, w, h, r) {
    if (w <= 0 || h <= 0) { ctx.beginPath(); return; }
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  SM.roundRect = roundRect;

  SM.getBiome = function (G) {
    const cur = SM.BIOMES[(G.level - 1) % SM.BIOMES.length];
    if (G.biomeBlend >= 0.999) return cur;
    const prev = SM.BIOMES[G.prevBiomeIdx % SM.BIOMES.length];
    const t = G.biomeBlend;
    return {
      ...cur,
      skyTop: SM.lerpColor(prev.skyTop, cur.skyTop, t),
      skyBot: SM.lerpColor(prev.skyBot, cur.skyBot, t),
      sunColor: SM.lerpColor(prev.sunColor, cur.sunColor, t),
      sunGlow: SM.lerpColor(prev.sunGlow, cur.sunGlow, t),
      hill1: SM.lerpColor(prev.hill1, cur.hill1, t),
      hill2: SM.lerpColor(prev.hill2, cur.hill2, t),
      groundTop: SM.lerpColor(prev.groundTop, cur.groundTop, t),
      groundEdge: SM.lerpColor(prev.groundEdge, cur.groundEdge, t),
      groundFill: SM.lerpColor(prev.groundFill, cur.groundFill, t),
      pitFill: SM.lerpColor(prev.pitFill, cur.pitFill, t),
    };
  };

  function resolveRainbow(G, offset = 0) {
    return `hsl(${(G.time * 220 + offset) % 360}, 92%, 60%)`;
  }
  SM.resolveRainbow = resolveRainbow;

  function overPitRaw(G, x) {
    return G.pits.some(pt => x > pt.x - 18 && x < pt.x + pt.w + 6);
  }

  function drawHills(ctx, off, baseY, amp, period, color, jagged = false) {
    const PAD = 96, W = SM.W, GROUND = SM.GROUND;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-PAD, GROUND);
    const step = jagged ? 22 : 12;
    for (let x = -PAD; x <= W + PAD + step; x += step) {
      const t = (x + off) / period;
      const y = baseY - Math.abs(Math.sin(t)) * amp * 0.62 - Math.sin(t * 2.3) * amp * 0.22;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W + PAD, GROUND);
    ctx.closePath();
    ctx.fill();
  }

  function drawSkyline(ctx, off, maxH, bw, color, winColor, winAlpha) {
    const W = SM.W, GROUND = SM.GROUND;
    const startIdx = Math.floor(off / bw);
    const shift = -(off % bw);
    for (let i = -2; i < W / bw + 4; i++) {
      const idx = startIdx + i;
      const seed = Math.abs(Math.sin(idx * 12.9898) * 43758.5453) % 1;
      const h = 42 + seed * maxH;
      const bx = shift + i * bw;
      const by = GROUND - h;
      ctx.fillStyle = color;
      ctx.fillRect(bx, by, bw - 4, h);
      ctx.fillStyle = winColor;
      ctx.globalAlpha = winAlpha * 0.45;
      for (let wy = by + 10; wy < GROUND - 16; wy += 16) {
        for (let wx = bx + 8; wx < bx + bw - 14; wx += 14) {
          if (((idx * 7 + wy * 3 + wx) % 5) < 2) ctx.fillRect(wx, wy, 6, 8);
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawBackground(ctx, G) {
    const b = SM.getBiome(G);
    const PAD = 96, W = SM.W, H = SM.H, GROUND = SM.GROUND;
    const sky = ctx.createLinearGradient(0, -PAD, 0, GROUND);
    sky.addColorStop(0, b.skyTop);
    sky.addColorStop(1, b.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(-PAD, -PAD, W + PAD * 2, H + PAD * 2);

    if (G.feverTimer > 0) {
      ctx.fillStyle = `rgba(250, 204, 21, ${0.09 + Math.sin(G.time * 16) * 0.04})`;
      ctx.fillRect(-PAD, -PAD, W + PAD * 2, GROUND + PAD);
    }

    if (b.style === 'neon' || b.style === 'aurora') {
      for (const s of G.stars) {
        const a = 0.35 + 0.55 * Math.abs(Math.sin(G.time * 2 + s.p));
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      }
    }

    if (b.style === 'aurora') {
      for (let band = 0; band < 2; band++) {
        ctx.beginPath();
        const baseY = 62 + band * 34;
        ctx.moveTo(-PAD, baseY);
        for (let x = -PAD; x <= W + PAD; x += 24) {
          const y = baseY + Math.sin(x * 0.01 + G.time * 1.5 + band) * 18 + Math.cos(x * 0.02 - G.time) * 8;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(W + PAD, baseY + 46);
        ctx.lineTo(-PAD, baseY + 46);
        ctx.closePath();
        const ag = ctx.createLinearGradient(0, baseY - 20, 0, baseY + 50);
        ag.addColorStop(0, band === 0 ? 'rgba(52,211,153,0)' : 'rgba(167,139,250,0)');
        ag.addColorStop(0.5, band === 0 ? 'rgba(52,211,153,.28)' : 'rgba(167,139,250,.22)');
        ag.addColorStop(1, 'rgba(52,211,153,0)');
        ctx.fillStyle = ag;
        ctx.fill();
      }
    }

    const sx = W - 126, sy = b.style === 'city' ? 128 : 76;
    ctx.fillStyle = b.sunGlow;
    ctx.beginPath(); ctx.arc(sx, sy, 58 + Math.sin(G.time * 3) * 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b.sunColor;
    ctx.beginPath(); ctx.arc(sx, sy, 32, 0, Math.PI * 2); ctx.fill();
    if (b.style === 'neon') {
      ctx.fillStyle = b.skyTop;
      ctx.beginPath(); ctx.arc(sx + 12, sy - 6, 26, 0, Math.PI * 2); ctx.fill();
    }

    if (b.style !== 'neon') {
      ctx.fillStyle = b.style === 'volcano' ? 'rgba(120,60,50,.45)' : 'rgba(255,255,255,.78)';
      for (const c of G.clouds) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, 17 * c.s, 0, Math.PI * 2);
        ctx.arc(c.x + 19 * c.s, c.y - 8 * c.s, 21 * c.s, 0, Math.PI * 2);
        ctx.arc(c.x + 42 * c.s, c.y, 17 * c.s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const d = G.distance;
    if (b.style === 'city' || b.style === 'neon') {
      drawSkyline(ctx, d * 0.14, 150, 72, b.hill1, b.style === 'neon' ? '#06b6d4' : '#f59e0b', 0.35);
      drawSkyline(ctx, d * 0.32, 105, 56, b.hill2, b.style === 'neon' ? '#ec4899' : '#fbbf24', 0.65);
    } else {
      drawHills(ctx, d * 0.14, GROUND - 88, b.style === 'volcano' ? 110 : 88, 250, b.hill1, b.style === 'volcano');
      drawHills(ctx, d * 0.34, GROUND - 40, 62, 165, b.hill2, b.style === 'volcano');
    }

    if (b.weather === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      for (const am of G.ambient) {
        ctx.beginPath(); ctx.arc(am.x, am.y, am.r, 0, Math.PI * 2); ctx.fill();
      }
    } else if (b.weather === 'embers') {
      for (const am of G.ambient) {
        ctx.fillStyle = 'rgba(251, 146, 60, .85)';
        ctx.beginPath(); ctx.arc(am.x, am.y, am.r * 0.8, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawZones(ctx, G) {
    for (const z of G.zones) {
      if (z.type === 'wind') {
        ctx.save();
        const wg = ctx.createLinearGradient(z.x, 0, z.x + z.w, 0);
        wg.addColorStop(0, 'rgba(134, 239, 172, 0)');
        wg.addColorStop(0.5, 'rgba(134, 239, 172, .18)');
        wg.addColorStop(1, 'rgba(134, 239, 172, 0)');
        ctx.fillStyle = wg;
        ctx.fillRect(z.x, z.y, z.w, z.h);
        ctx.strokeStyle = 'rgba(255,255,255,.55)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 5; i++) {
          const ly = z.y + 22 + i * 28;
          const off = (G.time * 260 + i * 52) % z.w;
          ctx.beginPath();
          ctx.moveTo(z.x + off, ly);
          ctx.lineTo(z.x + Math.min(z.w, off + 44), ly);
          ctx.stroke();
        }
        ctx.restore();
      } else if (z.type === 'updraft') {
        ctx.save();
        const isAur = z.style === 'aurora';
        const col = isAur ? '52, 211, 153' : '125, 211, 252';
        const ug = ctx.createLinearGradient(0, z.y + z.h, 0, z.y);
        ug.addColorStop(0, `rgba(${col}, .36)`);
        ug.addColorStop(0.7, `rgba(${col}, .14)`);
        ug.addColorStop(1, `rgba(${col}, 0)`);
        ctx.fillStyle = ug;
        ctx.fillRect(z.x, z.y, z.w, z.h);
        // 底座风机/极光缝
        ctx.fillStyle = isAur ? '#34d399' : '#334155';
        roundRect(ctx, z.x + 8, SM.GROUND - 6, z.w - 16, 8, 3); ctx.fill();
        ctx.strokeStyle = `rgba(${col}, .78)`;
        ctx.lineWidth = 2;
        for (let i = 0; i < 5; i++) {
          const lx = z.x + 12 + i * ((z.w - 24) / 4);
          const prog = ((G.time * 2.1 + i * 0.27) % 1);
          const yy = z.y + z.h - prog * z.h;
          ctx.globalAlpha = Math.sin(prog * Math.PI);
          ctx.beginPath();
          ctx.moveTo(lx, yy);
          ctx.lineTo(lx + Math.sin(G.time * 8 + i) * 4, yy - 28);
          ctx.stroke();
        }
        ctx.restore();
      } else if (z.type === 'ice') {
        ctx.save();
        ctx.fillStyle = 'rgba(186, 230, 253, .88)';
        roundRect(ctx, z.x, SM.GROUND - 2, z.w, 11, 4); ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, .75)';
        for (let xx = z.x + 14; xx < z.x + z.w - 18; xx += 42) {
          ctx.fillRect(xx, SM.GROUND, 18, 3);
        }
        ctx.restore();
      }
    }
  }

  function drawGround(ctx, G) {
    const b = SM.getBiome(G);
    const PAD = 96, W = SM.W, H = SM.H, GROUND = SM.GROUND;
    const segs = [];
    let start = -PAD;
    const sorted = [...G.pits].sort((a, c) => a.x - c.x);
    for (const pt of sorted) {
      if (pt.x > start) segs.push([start, pt.x]);
      start = Math.max(start, pt.x + pt.w);
    }
    if (start < W + PAD) segs.push([start, W + PAD]);

    for (const pt of sorted) {
      if (b.style === 'volcano') {
        const lg = ctx.createLinearGradient(0, GROUND, 0, H + PAD);
        lg.addColorStop(0, '#3b0a0a');
        lg.addColorStop(0.55, '#c2410c');
        lg.addColorStop(1, '#facc15');
        ctx.fillStyle = lg;
      } else {
        ctx.fillStyle = b.pitFill;
      }
      ctx.fillRect(pt.x, GROUND, pt.w, H - GROUND + PAD);
      ctx.fillStyle = 'rgba(255,255,255,.18)';
      ctx.fillRect(pt.x, GROUND, 3, H - GROUND + PAD);
      ctx.fillRect(pt.x + pt.w - 3, GROUND, 3, H - GROUND + PAD);
    }

    for (const [a, e] of segs) {
      ctx.fillStyle = b.groundFill;
      ctx.fillRect(a, GROUND, e - a, H - GROUND + PAD);
      ctx.fillStyle = b.groundTop;
      ctx.fillRect(a, GROUND, e - a, 10);
      ctx.fillStyle = b.groundEdge;
      ctx.fillRect(a, GROUND + 10, e - a, 4);
    }

    for (const gc of G.groundCracks) {
      if (overPitRaw(G, gc.x)) continue;
      ctx.save();
      ctx.globalAlpha = SM.clamp(gc.life / gc.max, 0, 1) * 0.75;
      ctx.strokeStyle = b.style === 'neon' ? '#22d3ee' : 'rgba(15, 23, 42, .85)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (const br of gc.branches) {
        ctx.moveTo(gc.x, GROUND + 2);
        ctx.lineTo(gc.x + br.dx1, GROUND + 2 + br.dy1);
        ctx.lineTo(gc.x + br.dx2, GROUND + 2 + br.dy2);
      }
      ctx.stroke();
      ctx.restore();
    }

    const off = G.distance % 64;
    if (b.style === 'neon') {
      ctx.strokeStyle = 'rgba(6,182,212,.32)'; ctx.lineWidth = 1.5;
      for (let x = -off - 64; x < W + PAD; x += 64) {
        if (overPitRaw(G, x)) continue;
        ctx.beginPath(); ctx.moveTo(x, GROUND + 14); ctx.lineTo(x - 16, H + PAD); ctx.stroke();
      }
    } else if (b.style === 'city') {
      ctx.fillStyle = 'rgba(251,191,36,.45)';
      for (let x = -off - 64; x < W + PAD; x += 64) {
        if (overPitRaw(G, x + 12)) continue;
        ctx.fillRect(x + 8, GROUND + 32, 26, 5);
      }
    } else {
      ctx.fillStyle = 'rgba(0,0,0,.14)';
      for (let x = -off - 64; x < W + PAD; x += 64) {
        if (overPitRaw(G, x + 10)) continue;
        ctx.fillRect(x + 10, GROUND + 28, 18, 4);
        ctx.fillRect(x + 42, GROUND + 50, 12, 4);
      }
    }
  }

  function drawPlatforms(ctx, G) {
    const b = SM.getBiome(G);
    for (const pl of G.platforms) {
      if (pl.broken) continue;
      if (pl.kind === 'rail') {
        // 黄昏/霓虹高架金属滑轨
        ctx.save();
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pl.x + 14, pl.y + pl.h); ctx.lineTo(pl.x + 14, SM.GROUND);
        ctx.moveTo(pl.x + pl.w - 14, pl.y + pl.h); ctx.lineTo(pl.x + pl.w - 14, SM.GROUND);
        ctx.stroke();
        const rg = ctx.createLinearGradient(pl.x, pl.y, pl.x + pl.w, pl.y);
        rg.addColorStop(0, '#f59e0b');
        rg.addColorStop(0.5, '#fde047');
        rg.addColorStop(1, '#fb923c');
        ctx.fillStyle = rg;
        roundRect(ctx, pl.x, pl.y, pl.w, pl.h, 5); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(pl.x + 6, pl.y + 2); ctx.lineTo(pl.x + pl.w - 6, pl.y + 2); ctx.stroke();
        ctx.restore();
      } else if (pl.kind === 'crumble') {
        const jx = pl.crumbling ? Math.sin(G.time * 65) * 3.5 : 0;
        const jy = pl.crumbling ? Math.cos(G.time * 55) * 2 : 0;
        ctx.save();
        ctx.fillStyle = pl.crumbling ? '#991b1b' : '#57423d';
        roundRect(ctx, pl.x + jx, pl.y + jy, pl.w, pl.h, 4); ctx.fill();
        ctx.fillStyle = pl.crumbling ? '#f97316' : '#a8a29e';
        roundRect(ctx, pl.x + jx, pl.y + jy, pl.w, 4, 2); ctx.fill();
        // 裂纹线
        ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pl.x + pl.w * 0.3 + jx, pl.y + jy);
        ctx.lineTo(pl.x + pl.w * 0.36 + jx, pl.y + pl.h + jy);
        ctx.moveTo(pl.x + pl.w * 0.68 + jx, pl.y + jy);
        ctx.lineTo(pl.x + pl.w * 0.62 + jx, pl.y + pl.h + jy);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.fillStyle = b.style === 'neon' ? '#1e293b' : '#475569';
        roundRect(ctx, pl.x, pl.y, pl.w, pl.h, 5); ctx.fill();
        ctx.fillStyle = b.style === 'neon' ? '#22d3ee' : (b.style === 'aurora' ? '#f8fafc' : '#64748b');
        roundRect(ctx, pl.x, pl.y, pl.w, 5, 3); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5;
        roundRect(ctx, pl.x, pl.y, pl.w, pl.h, 5); ctx.stroke();
      }
    }
  }

  function drawObstacles(ctx, G) {
    const GROUND = SM.GROUND;
    for (const o of G.obstacles) {
      if (o.dead) continue;
      switch (o.type) {
        case 'box': {
          if (o.tall) {
            ctx.fillStyle = '#475569';
            ctx.fillRect(o.x, o.y, o.w, o.h);
            ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
            ctx.strokeRect(o.x + 1.5, o.y + 1.5, o.w - 3, o.h - 3);
            ctx.fillStyle = '#94a3b8';
            for (let yy = o.y + 12; yy < o.y + o.h - 8; yy += 22) {
              ctx.fillRect(o.x + 6, yy, 4, 4);
              ctx.fillRect(o.x + o.w - 10, yy, 4, 4);
            }
          } else {
            ctx.fillStyle = '#d98a36';
            ctx.fillRect(o.x, o.y, o.w, o.h);
            ctx.strokeStyle = '#7c3f0c'; ctx.lineWidth = 3;
            ctx.strokeRect(o.x + 1.5, o.y + 1.5, o.w - 3, o.h - 3);
            ctx.beginPath();
            ctx.moveTo(o.x + 4, o.y + 4); ctx.lineTo(o.x + o.w - 4, o.y + o.h - 4);
            ctx.moveTo(o.x + o.w - 4, o.y + 4); ctx.lineTo(o.x + 4, o.y + o.h - 4);
            ctx.stroke();
          }
          break;
        }
        case 'hurdle': {
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(o.x, o.y, o.w, o.h);
          ctx.fillStyle = '#fff';
          for (let yy = o.y + 6; yy < o.y + o.h; yy += 14) ctx.fillRect(o.x, yy, o.w, 6);
          ctx.fillStyle = '#334155';
          ctx.fillRect(o.x - 6, GROUND - 4, o.w + 12, 4);
          break;
        }
        case 'spikes': {
          const n = Math.max(3, Math.floor(o.w / 16));
          const sw = o.w / n;
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          for (let i = 0; i < n; i++) {
            ctx.moveTo(o.x + i * sw, GROUND);
            ctx.lineTo(o.x + i * sw + sw / 2, o.y);
            ctx.lineTo(o.x + (i + 1) * sw, GROUND);
          }
          ctx.fill();
          ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5; ctx.stroke();
          break;
        }
        case 'beam': {
          const by = o.h - 30;
          ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(o.x + 9, 0); ctx.lineTo(o.x + 9, by);
          ctx.moveTo(o.x + o.w - 9, 0); ctx.lineTo(o.x + o.w - 9, by);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(o.x, by, o.w, 30);
          ctx.fillStyle = '#1e293b';
          for (let xx = o.x - 10; xx < o.x + o.w; xx += 20) {
            ctx.beginPath();
            ctx.moveTo(Math.max(o.x, xx), by);
            ctx.lineTo(Math.min(o.x + o.w, xx + 10), by);
            ctx.lineTo(Math.min(o.x + o.w, xx + 20), by + 30);
            ctx.lineTo(Math.max(o.x, xx + 10), by + 30);
            ctx.fill();
          }
          ctx.strokeStyle = '#111827'; ctx.lineWidth = 2;
          ctx.strokeRect(o.x, by, o.w, 30);
          ctx.fillStyle = 'rgba(239,68,68,.08)';
          ctx.fillRect(o.x, 0, o.w, by);
          break;
        }
        case 'bird': {
          const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
          const wing = Math.sin(o.flap) * 12;
          ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
          ctx.fillStyle = o.high ? '#9333ea' : '#f97316';
          ctx.beginPath(); ctx.ellipse(cx, cy, 16, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(cx - 15, cy - 3, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#facc15';
          ctx.beginPath(); ctx.moveTo(cx - 22, cy - 5); ctx.lineTo(cx - 31, cy - 2); ctx.lineTo(cx - 22, cy + 1); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx - 17, cy - 5, 2.2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#1e293b';
          ctx.beginPath(); ctx.moveTo(cx - 2, cy - 3); ctx.lineTo(cx + 6, cy - 3 - wing); ctx.lineTo(cx + 15, cy - 1 - wing * 0.6); ctx.stroke();
          ctx.lineCap = 'butt';
          break;
        }
        case 'saw': {
          const cx = o.x + o.w / 2, cy = o.y + o.h / 2, r = o.w / 2;
          ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(cx, o.baseY - o.amp); ctx.lineTo(cx, o.baseY + o.amp); ctx.stroke();
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(o.rot);
          ctx.fillStyle = '#e2e8f0';
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2;
          ctx.beginPath();
          const teeth = 10;
          for (let i = 0; i < teeth * 2; i++) {
            const ang = (i * Math.PI) / teeth;
            const rad = i % 2 === 0 ? r : r - 6;
            if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
            else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          }
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#dc2626';
          ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          break;
        }
        case 'spring': {
          const stretch = o.anim * 14;
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(o.x + 6, GROUND);
          ctx.lineTo(o.x + o.w - 6, GROUND - 6 - stretch * 0.4);
          ctx.lineTo(o.x + 6, GROUND - 12 - stretch * 0.8);
          ctx.lineTo(o.x + o.w - 6, GROUND - 16 - stretch);
          ctx.stroke();
          ctx.fillStyle = '#22c55e';
          roundRect(ctx, o.x, o.y - stretch, o.w, 8, 3); ctx.fill();
          ctx.fillStyle = '#facc15';
          ctx.fillRect(o.x + 6, o.y - stretch + 2, o.w - 12, 3);
          break;
        }
        case 'mushroom': {
          const cx = o.x + o.w / 2;
          const sq = 1 + Math.sin(o.anim * Math.PI) * 0.25;
          ctx.save();
          ctx.translate(cx, GROUND);
          ctx.scale(2 - sq, sq);
          ctx.fillStyle = '#fef3c7';
          roundRect(ctx, -8, -16, 16, 16, 4); ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(0, -14, 22, Math.PI, 0);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(-9, -22, 4, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(4, -27, 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(12, -19, 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          break;
        }
        case 'boostPad': {
          ctx.save();
          ctx.fillStyle = '#0f172a';
          roundRect(ctx, o.x, o.y, o.w, o.h, 3); ctx.fill();
          const pulse = 0.65 + Math.sin(G.time * 18) * 0.35;
          ctx.fillStyle = `rgba(34, 211, 238, ${pulse})`;
          for (let i = 0; i < 4; i++) {
            const ax = o.x + 8 + ((i * 18 + G.time * 75) % (o.w - 16));
            ctx.beginPath();
            ctx.moveTo(ax, o.y + 1); ctx.lineTo(ax + 8, o.y + 4); ctx.lineTo(ax, o.y + 7);
            ctx.closePath(); ctx.fill();
          }
          ctx.restore();
          break;
        }
        case 'laser': {
          const p = (o.phase % o.period) / o.period;
          const active = p >= 0.52;
          const warn = p >= 0.34 && p < 0.52;
          const cx = o.x + o.w / 2;
          ctx.save();
          // 发射基座
          ctx.fillStyle = '#334155';
          roundRect(ctx, o.x - 4, o.y - 4, o.w + 8, 10, 3); ctx.fill();
          roundRect(ctx, o.x - 4, o.y + o.h - 6, o.w + 8, 10, 3); ctx.fill();
          if (warn) {
            ctx.strokeStyle = `rgba(244, 63, 94, ${0.4 + Math.sin(G.time * 40) * 0.4})`;
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.beginPath(); ctx.moveTo(cx, o.y + 4); ctx.lineTo(cx, o.y + o.h - 4); ctx.stroke();
            ctx.setLineDash([]);
          } else if (active) {
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = 'rgba(244, 63, 94, .45)';
            ctx.fillRect(cx - 10, o.y + 4, 20, o.h - 8);
            ctx.fillStyle = '#fb7185';
            ctx.fillRect(cx - 5, o.y + 4, 10, o.h - 8);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(cx - 2, o.y + 4, 4, o.h - 8);
          }
          ctx.restore();
          break;
        }
        case 'lavaGeyser': {
          const p = (o.phase % o.period) / o.period;
          ctx.save();
          if (p > 0.32 && p < 0.52) {
            // 坑口沸腾预警
            ctx.fillStyle = `rgba(251, 146, 60, ${0.4 + Math.sin(G.time * 32) * 0.35})`;
            ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, GROUND + 4, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
          }
          if (o.h > 4) {
            const lg = ctx.createLinearGradient(0, o.y, 0, GROUND + 10);
            lg.addColorStop(0, '#fef08a');
            lg.addColorStop(0.35, '#f97316');
            lg.addColorStop(1, '#dc2626');
            ctx.fillStyle = lg;
            roundRect(ctx, o.x, o.y, o.w, o.h + 12, 12); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,.55)';
            roundRect(ctx, o.x + 8, o.y + 8, o.w - 16, Math.max(6, o.h - 10), 6); ctx.fill();
          }
          ctx.restore();
          break;
        }
        case 'fireball': {
          const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = 'rgba(249, 115, 22, .35)';
          ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f97316';
          ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath(); ctx.arc(cx - 2, cy + 2, 7, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          break;
        }
        case 'icicle': {
          const jx = o.state === 'shake' ? Math.sin(G.time * 75) * 3.5 : 0;
          ctx.save();
          ctx.fillStyle = '#bae6fd';
          ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(o.x + jx, o.y);
          ctx.lineTo(o.x + o.w + jx, o.y);
          ctx.lineTo(o.x + o.w / 2 + jx, o.y + o.h);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,.7)';
          ctx.beginPath();
          ctx.moveTo(o.x + 5 + jx, o.y + 3);
          ctx.lineTo(o.x + 11 + jx, o.y + 3);
          ctx.lineTo(o.x + o.w / 2 + jx, o.y + o.h - 10);
          ctx.closePath(); ctx.fill();
          if (o.state === 'shake') {
            ctx.strokeStyle = 'rgba(248, 113, 113, .55)';
            ctx.setLineDash([4, 4]);
            ctx.beginPath(); ctx.moveTo(o.x + o.w / 2, o.y + o.h); ctx.lineTo(o.x + o.w / 2, GROUND); ctx.stroke();
            ctx.setLineDash([]);
          }
          ctx.restore();
          break;
        }
      }
    }
  }

  function drawCoinsAndPowerups(ctx, G) {
    for (const c of G.coins) {
      if (c.got) continue;
      const sx = Math.abs(Math.cos(G.time * 4.5 + c.x * 0.02));
      ctx.fillStyle = '#ffd34d';
      ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(c.x, c.y, 7.5 * sx + 1.5, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.6)';
      ctx.beginPath(); ctx.ellipse(c.x - 1, c.y - 2, 2.5 * sx, 3, 0, 0, Math.PI * 2); ctx.fill();
    }

    const meta = {
      shield:  { col: '#38bdf8', icon: '🛡️' },
      magnet:  { col: '#f472b6', icon: '🧲' },
      double:  { col: '#facc15', icon: '2x' },
      slowmo:  { col: '#a855f7', icon: '⏱️' },
      midas:   { col: '#fbbf24', icon: '🪙' },
      jetpack: { col: '#fb923c', icon: '🚀' },
    };

    for (const pw of G.powerups) {
      if (pw.got) continue;
      const py = pw.y + Math.sin(pw.bob) * 6;
      const m = meta[pw.kind] || meta.shield;
      ctx.save();
      ctx.fillStyle = m.col;
      ctx.globalAlpha = 0.25 + Math.sin(G.time * 8) * 0.1;
      ctx.beginPath(); ctx.arc(pw.x, py, 22, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(15,23,42,.86)';
      ctx.strokeStyle = m.col; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(pw.x, py, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(m.icon, pw.x, py + 1);
      ctx.restore();
    }
  }

  // ====== Boss 与弹幕/弹反球/月牙剑气绘制 ======
  function drawBossAndProjectiles(ctx, G) {
    // 1. 弹幕与弹反球
    for (const pr of G.projectiles) {
      if (pr.dead) continue;
      if (pr.kind === 'missile') {
        if (pr.warnTimer > 0) {
          ctx.save();
          ctx.strokeStyle = `rgba(239, 68, 68, ${0.4 + Math.sin(G.time * 36) * 0.35})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 6]);
          ctx.beginPath(); ctx.moveTo(0, pr.y + pr.h / 2); ctx.lineTo(pr.x, pr.y + pr.h / 2); ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
        ctx.save();
        ctx.fillStyle = '#ef4444';
        roundRect(ctx, pr.x, pr.y, pr.w, pr.h, 6); ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(pr.x + 6, pr.y + pr.h / 2, 4, 0, Math.PI * 2); ctx.fill();
        // 尾焰
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(pr.x + pr.w, pr.y + 3);
        ctx.lineTo(pr.x + pr.w + 16 + Math.sin(G.time * 40) * 5, pr.y + pr.h / 2);
        ctx.lineTo(pr.x + pr.w, pr.y + pr.h - 3);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (pr.kind === 'parry') {
        ctx.save();
        const col = pr.reflected ? '#fde047' : '#38bdf8';
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = pr.reflected ? 'rgba(250,204,21,.35)' : 'rgba(56,189,248,.35)';
        ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r + 9 + Math.sin(G.time * 18) * 3, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = col;
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(pr.reflected ? '💥' : '⚡', pr.x, pr.y + 1);
        if (!pr.reflected) {
          ctx.fillStyle = '#7dd3fc';
          ctx.font = 'bold 11px "PingFang SC","Microsoft YaHei",sans-serif';
          ctx.fillText('冲刺/踩踏弹反', pr.x, pr.y - pr.r - 9);
        }
        ctx.restore();
      } else if (pr.kind === 'slash') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = SM.clamp(pr.life / pr.max, 0, 1);
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(pr.x - 10, pr.y, pr.r, -0.85, 0.85);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pr.x - 6, pr.y, pr.r - 2, -0.7, 0.7);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 2. Boss 主体
    const boss = G.boss;
    if (!boss) return;
    ctx.save();
    ctx.translate(boss.x, boss.y);
    const hitFlash = boss.flashTimer > 0 && Math.floor(G.time * 30) % 2 === 0;
    const bodyCol = hitFlash ? '#ffffff' : boss.color;
    const coreCol = hitFlash ? '#fde047' : boss.coreColor;

    // 外圈光晕
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = coreCol;
    ctx.globalAlpha = 0.22 + Math.sin(G.time * 8) * 0.08;
    ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 机翼 / 装甲壳
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = bodyCol;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-42, 0);
    ctx.lineTo(-14, -36);
    ctx.lineTo(32, -26);
    ctx.lineTo(44, 0);
    ctx.lineTo(32, 26);
    ctx.lineTo(-14, 36);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // 动态上下护盾翼
    const wingOff = Math.sin(G.time * 6) * 6;
    ctx.fillStyle = bodyCol;
    roundRect(ctx, -18, -48 - wingOff, 36, 10, 4); ctx.fill();
    roundRect(ctx, -18, 38 + wingOff, 36, 10, 4); ctx.fill();

    // 核心反应炉
    ctx.fillStyle = coreCol;
    ctx.beginPath(); ctx.arc(-6, 0, 15 + Math.sin(G.time * 12) * 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-10, -2, 6, 0, Math.PI * 2); ctx.fill();

    // Boss 头顶小型血条
    const bw = 76;
    ctx.fillStyle = 'rgba(15, 23, 42, .85)';
    roundRect(ctx, -bw / 2, -66, bw, 10, 4); ctx.fill();
    ctx.fillStyle = '#ef4444';
    roundRect(ctx, -bw / 2 + 2, -64, (bw - 4) * SM.clamp(boss.hp / boss.maxHp, 0, 1), 6, 3); ctx.fill();

    ctx.restore();
  }

  function drawStickPose(ctx, G, x, y, opts, bodyColor, scarfColor, drawScarf = false) {
    ctx.save();
    ctx.translate(x, y);
    if (opts.squashX) ctx.scale(opts.squashX, opts.squashY);
    ctx.strokeStyle = bodyColor;
    ctx.fillStyle = bodyColor;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const line = (pts) => {
      ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
      ctx.stroke();
    };
    const head = (hx, hy) => {
      ctx.beginPath(); ctx.arc(hx, hy, 9, 0, Math.PI * 2); ctx.stroke();
      if (!opts.dead && opts.eyeColor) {
        ctx.save();
        ctx.fillStyle = opts.eyeColor;
        ctx.shadowColor = opts.eyeColor;
        ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.ellipse(hx + 4.2, hy - 1.2, 2.8, 1.6, -0.15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(hx + 4.8, hy - 1.3, 1.1, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    };

    if (opts.dead) {
      ctx.translate(0, -35);
      ctx.rotate(-opts.deadRot);
      head(0, -24);
      line([0, -15, 0, 10]);
      line([0, -8, -16, -18]); line([0, -8, 16, -18]);
      line([0, 10, -12, 30]); line([0, 10, 12, 30]);
      ctx.lineWidth = 1.6;
      line([-5, -27, -1, -23]); line([-1, -27, -5, -23]);
    } else if (opts.jetpack) {
      // 喷射包高空飞行姿态
      head(12, -52);
      line([6, -44, -6, -24]);
      line([2, -38, 20, -34]);
      line([0, -38, -14, -30]);
      line([-6, -24, -20, -14]);
      line([-6, -24, -10, -8]);
      // 背后火箭背包
      ctx.fillStyle = '#fb923c';
      roundRect(ctx, -18, -44, 12, 20, 4); ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-16, -24); ctx.lineTo(-12, -6 + Math.sin(G.time * 40) * 6); ctx.lineTo(-8, -24);
      ctx.closePath(); ctx.fill();
    } else if (opts.dashing) {
      head(14, -44);
      line([6, -40, -16, -34]);
      line([2, -38, 22, -36]);
      line([0, -37, -18, -48]);
      line([-16, -34, -28, -22]);
      line([-16, -34, -4, -20]);
    } else if (opts.grinding) {
      // 滑轨冲浪酷炫姿态
      head(8, -56);
      line([5, -47, -2, -26]);
      line([3, -42, 20, -48]);
      line([1, -42, -18, -44]);
      line([-2, -26, 12, -12, 16, 0]);
      line([-2, -26, -12, -12, -16, 0]);
    } else if (opts.sliding) {
      head(14, -16);
      line([6, -12, -14, -8]);
      line([-14, -8, 4, -4, 18, -3]);
      line([-14, -8, -22, -2, -6, -1]);
      line([0, -11, -16, -20]);
      line([0, -11, 10, -24]);
    } else if (!opts.onGround) {
      const up = opts.vy < 0;
      const spin = opts.jumps >= 2 && up;
      if (spin) { ctx.translate(0, -35); ctx.rotate((opts.vy / SM.DJUMP_V) * Math.PI * 2); ctx.translate(0, 35); }
      head(0, -60);
      line([0, -51, 0, -28]);
      if (up) {
        line([0, -46, -14, -62]); line([0, -46, 14, -60]);
        line([0, -28, 12, -18, 4, -6]);
        line([0, -28, -10, -16, -16, -8]);
      } else {
        line([0, -46, -16, -50]); line([0, -46, 16, -52]);
        line([0, -28, 10, -14, 10, 0]);
        line([0, -28, -8, -14, -12, -2]);
      }
    } else {
      const ph = opts.runPhase;
      const s = Math.sin(ph), c2 = Math.cos(ph);
      const bob = Math.abs(Math.sin(ph)) * 3;
      ctx.translate(0, -bob);
      head(4, -60);
      line([3, -51, 0, -28]);
      const leg = (a, k) => {
        const kx = Math.sin(a) * 14, ky = -28 + Math.cos(a) * 14;
        const knee = Math.max(0, k);
        const fx = kx + Math.sin(a - 0.3 - knee * 1.4) * 14;
        const fy = ky + Math.cos(a - 0.3 - knee * 1.4) * 14;
        line([0, -28, kx, ky, fx, fy + bob]);
      };
      leg(s * 0.92, c2);
      leg(-s * 0.92, -c2);
      const arm = (a) => {
        const ex = Math.sin(a) * 11, ey = -46 + Math.cos(a) * 11;
        line([2, -46, ex + 2, ey, ex + 2 + Math.sin(a + 1.4) * 10, ey + Math.cos(a + 1.4) * 10 - 6]);
      };
      arm(-s * 1.0);
      arm(s * 1.0);
    }
    ctx.restore();

    // 丝带头巾
    if (drawScarf && !opts.dead && G.player.scarfPts && G.player.scarfPts.length >= 4) {
      const pts = G.player.scarfPts;
      const n = pts.length;
      const widths = [2.2, 3.6, 4.5, 4.4, 3.8, 2.9, 1.8, 0.4];
      const upPts = [], dnPts = [];
      for (let i = 0; i < n; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(n - 1, i + 1)];
        const dx = p1.x - p0.x, dy = p1.y - p0.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const hw = widths[i] !== undefined ? widths[i] : 1.5;
        upPts.push({ x: pts[i].x + nx * hw, y: pts[i].y + ny * hw });
        dnPts.push({ x: pts[i].x - nx * hw, y: pts[i].y - ny * hw });
      }
      ctx.save();
      ctx.fillStyle = scarfColor;
      ctx.beginPath();
      ctx.moveTo(upPts[0].x, upPts[0].y);
      for (let i = 1; i < n; i++) ctx.lineTo(upPts[i].x, upPts[i].y);
      for (let i = n - 1; i >= 0; i--) ctx.lineTo(dnPts[i].x, dnPts[i].y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(upPts[0].x, upPts[0].y);
      for (let i = 1; i < n - 1; i++) ctx.lineTo(upPts[i].x, upPts[i].y);
      ctx.stroke();
      ctx.fillStyle = scarfColor;
      ctx.beginPath(); ctx.arc(pts[0].x, pts[0].y, 3.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  // ====== 历史最佳幽灵影子绘制 ======
  function drawGhost(ctx, G) {
    if (!SM.saveData.showGhost || !G.ghostPlayback || G.state !== 'play') return;
    const gs = G.ghostState;
    if (!gs || !gs.visible) return;
    const gx = G.player.x + (gs.dist - G.distance);
    if (gx < -40 || gx > SM.W + 40) return;
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;
    drawStickPose(ctx, G, gx, gs.y, {
      onGround: gs.st === 0 || gs.st === 2,
      sliding: gs.st === 2,
      dashing: gs.st === 3,
      grinding: gs.st === 4,
      jetpack: gs.st === 5,
      vy: gs.st === 1 ? -200 : 0,
      jumps: 1,
      runPhase: G.time * 13,
      eyeColor: '#7dd3fc'
    }, '#38bdf8', '#7dd3fc', false);
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 11px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('👻 BEST', gx, gs.y - 74);
    ctx.restore();
  }

  function drawStickman(ctx, G) {
    const p = G.player;
    const skin = SM.getSkin();

    if (!p.dead && !p.falling) {
      let shadowY = SM.GROUND;
      for (const pl of G.platforms) {
        if (!pl.broken && p.x > pl.x && p.x < pl.x + pl.w && p.y <= pl.y + 4) shadowY = Math.min(shadowY, pl.y);
      }
      if (shadowY < SM.GROUND || !SM.overPit(G, p.x)) {
        const h = Math.max(0, shadowY - p.y);
        const s = SM.clamp(1 - h / 220, 0.25, 1);
        ctx.fillStyle = `rgba(0,0,0,${0.22 * s})`;
        ctx.beginPath();
        ctx.ellipse(p.x, shadowY + 2, (p.sliding ? 24 : 15) * s, 4 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const af of G.afterimages) {
      ctx.save();
      ctx.globalAlpha = (af.life / af.max) * 0.48;
      const col = af.color === 'rainbow' ? resolveRainbow(G, af.x) : af.color;
      drawStickPose(ctx, G, af.x, af.y, af, col, col, false);
      ctx.restore();
    }

    if (G.eyeTrail.length >= 2 && !p.dead) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let i = 1; i < G.eyeTrail.length; i++) {
        const a = G.eyeTrail[i - 1], b = G.eyeTrail[i];
        const ratio = SM.clamp(b.life / b.max, 0, 1);
        ctx.globalAlpha = ratio * 0.85;
        ctx.strokeStyle = b.c;
        ctx.lineWidth = 4.6 * ratio;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5 * ratio;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      ctx.restore();
    }

    if (p.fastFalling && !p.dead) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(253, 224, 71, .65)';
      ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        const lx = p.x + i * 11;
        ctx.beginPath(); ctx.moveTo(lx, p.y - 6); ctx.lineTo(lx, p.y - 58 - Math.abs(i) * 12); ctx.stroke();
      }
      ctx.restore();
    }

    if (p.invuln > 0 && Math.floor(G.time * 20) % 2 === 0) return;

    const bodyCol = p.dead ? '#dc2626' : (G.feverTimer > 0 ? '#facc15' : (skin.body === 'rainbow' ? resolveRainbow(G, 0) : skin.body));
    const scarfCol = G.feverTimer > 0 ? '#f97316' : (skin.scarf === 'rainbow' ? resolveRainbow(G, 90) : skin.scarf);
    const glowCol = G.feverTimer > 0 ? '#facc15' : (G.dashTimer > 0 ? '#38bdf8' : (skin.glow === 'rainbow' ? resolveRainbow(G, 180) : skin.glow));
    const eyeCol = G.feverTimer > 0 ? '#fef08a' : (G.dashTimer > 0 ? '#7dd3fc' : (skin.glow === 'rainbow' ? resolveRainbow(G, 60) : (skin.glow || scarfCol)));

    const poseOpts = {
      dead: p.dead, deadRot: p.deadRot,
      dashing: G.dashTimer > 0, sliding: p.sliding, onGround: p.onGround,
      grinding: p.grinding, jetpack: p.jetpackTimer > 0,
      runPhase: p.runPhase, vy: p.vy, jumps: p.jumps,
      squashX: p.squashX, squashY: p.squashY, eyeColor: eyeCol
    };

    if (G.rgbSplit > 0.6 && !p.dead) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = SM.clamp(G.rgbSplit / 10, 0.18, 0.5);
      drawStickPose(ctx, G, p.x - G.rgbSplit, p.y, { ...poseOpts, eyeColor: null }, '#ff2a55', '#ff2a55', false);
      drawStickPose(ctx, G, p.x + G.rgbSplit, p.y, { ...poseOpts, eyeColor: null }, '#00f0ff', '#00f0ff', false);
      ctx.restore();
    }

    ctx.save();
    if (glowCol && !p.dead) {
      ctx.shadowColor = glowCol;
      ctx.shadowBlur = G.feverTimer > 0 ? 20 : 12;
    }
    drawStickPose(ctx, G, p.x, p.y, poseOpts, bodyCol, scarfCol, true);
    ctx.restore();

    // 冲刺音爆锥
    if (G.dashTimer > 0 && !p.dead) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const noseX = p.x + 28, noseY = p.y - 38;
      const cg = ctx.createLinearGradient(noseX, noseY, p.x - 42, noseY);
      cg.addColorStop(0, 'rgba(186, 230, 253, .72)');
      cg.addColorStop(0.45, 'rgba(56, 189, 248, .32)');
      cg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(noseX + 4, noseY);
      ctx.quadraticCurveTo(p.x + 4, noseY - 26, p.x - 40, noseY - 36);
      ctx.lineTo(p.x - 24, noseY);
      ctx.lineTo(p.x - 40, noseY + 34);
      ctx.quadraticCurveTo(p.x + 4, noseY + 24, noseX + 4, noseY);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(224, 242, 254, .85)'; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(p.x - 22, noseY - 26);
      ctx.quadraticCurveTo(p.x + 12, noseY - 16, noseX + 3, noseY);
      ctx.quadraticCurveTo(p.x + 12, noseY + 16, p.x - 22, noseY + 25);
      ctx.stroke();
      ctx.restore();
    }

    if (p.shield && !p.dead) {
      ctx.save();
      const cy = p.y - (p.sliding ? 15 : 34);
      const sr = p.sliding ? 28 : 39;
      ctx.strokeStyle = '#38bdf8';
      ctx.fillStyle = 'rgba(56,189,248,.14)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, cy, sr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(224,242,254,.65)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(p.x, cy, sr - 4, G.time * 3, G.time * 3 + 1.4); ctx.stroke();
      ctx.restore();
    }

    if ((p.magnetTimer > 0 || G.perks.aura_magnet > 0) && !p.dead) {
      ctx.save();
      const cy = p.y - 34;
      ctx.strokeStyle = p.magnetTimer > 0 ? 'rgba(244,114,182,.55)' : 'rgba(244,114,182,.25)';
      ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(p.x, cy, 46 + Math.sin(G.time * 10) * 4, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  function drawEffects(ctx, G) {
    for (const db of G.debris) {
      ctx.save();
      ctx.globalAlpha = SM.clamp((db.life / db.max) * 1.4, 0, 1);
      ctx.translate(db.x, db.y);
      ctx.rotate(db.rot);
      if (db.shape === 'plank') {
        ctx.fillStyle = db.c;
        ctx.fillRect(-db.w / 2, -db.h / 2, db.w, db.h);
        ctx.strokeStyle = db.border || '#451a03'; ctx.lineWidth = 1.4;
        ctx.strokeRect(-db.w / 2, -db.h / 2, db.w, db.h);
      } else if (db.shape === 'feather') {
        ctx.fillStyle = db.c;
        ctx.beginPath(); ctx.ellipse(0, 0, db.w / 2, db.h / 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-db.w / 2, 0); ctx.lineTo(db.w / 2, 0); ctx.stroke();
      } else {
        const r = db.r || 5;
        ctx.fillStyle = db.c;
        ctx.beginPath();
        ctx.moveTo(-r, -r * 0.5); ctx.lineTo(r * 0.4, -r);
        ctx.lineTo(r, r * 0.6); ctx.lineTo(-r * 0.5, r);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    for (const pa of G.particles) {
      ctx.globalAlpha = Math.max(0, pa.life / pa.max);
      ctx.fillStyle = pa.c;
      ctx.beginPath(); ctx.arc(pa.x, pa.y, pa.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const sw of G.shockwaves) {
      const ratio = Math.max(0, sw.life / sw.max);
      ctx.globalAlpha = ratio * 0.9;
      ctx.strokeStyle = sw.c;
      ctx.lineWidth = 4.5 * ratio;
      ctx.beginPath();
      ctx.ellipse(sw.x, sw.y, sw.r * (sw.ellipX || 1), sw.r * (sw.ellipY || 1), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const sl of G.slashWaves) {
      const ratio = Math.max(0, sl.life / sl.max);
      ctx.globalAlpha = ratio;
      ctx.strokeStyle = sl.c;
      ctx.lineWidth = (sl.thick || 6) * ratio;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(sl.x, sl.y, sl.r, sl.ang - sl.span / 2, sl.ang + sl.span / 2);
      ctx.stroke();
    }

    for (const sp of G.sparks) {
      const ratio = Math.max(0, sp.life / sp.max);
      const tx = sp.x - sp.vx * 0.042, ty = sp.y - sp.vy * 0.042;
      ctx.globalAlpha = ratio; ctx.lineCap = 'round';
      ctx.strokeStyle = sp.c; ctx.lineWidth = sp.w * ratio + 0.8;
      ctx.beginPath(); ctx.moveTo(sp.x, sp.y); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(0.8, sp.w * 0.45 * ratio);
      ctx.beginPath(); ctx.moveTo(sp.x, sp.y); ctx.lineTo((sp.x + tx) * 0.5, (sp.y + ty) * 0.5); ctx.stroke();
    }

    if (G.state === 'play' && !G.player.dead && (G.dashTimer > 0 || G.feverTimer > 0 || G.player.jetpackTimer > 0 || G.speed > 560)) {
      const baseAlpha = G.dashTimer > 0 ? 0.52 : (G.feverTimer > 0 ? 0.42 : SM.clamp((G.speed - 560) / 500, 0, 0.26));
      const col = G.feverTimer > 0 ? '253,224,71' : (G.dashTimer > 0 ? '125,211,252' : '255,255,255');
      for (const sl of G.speedLines) {
        const lg = ctx.createLinearGradient(sl.x, 0, sl.x + sl.len, 0);
        lg.addColorStop(0, `rgba(${col},${baseAlpha})`);
        lg.addColorStop(1, `rgba(${col},0)`);
        ctx.strokeStyle = lg;
        ctx.lineWidth = sl.w * (G.dashTimer > 0 ? 1.3 : 1);
        ctx.beginPath(); ctx.moveTo(sl.x, sl.y); ctx.lineTo(sl.x + sl.len, sl.y); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawForeground(ctx, G) {
    const b = SM.getBiome(G);
    const baseY = SM.H + 12;
    ctx.save();
    for (const fg of G.fgProps) {
      if (b.style === 'neon') {
        ctx.fillStyle = 'rgba(7, 10, 24, .68)';
        roundRect(ctx, fg.x, baseY - fg.h, fg.w * 0.48, fg.h + 24, 4); ctx.fill();
        ctx.fillStyle = fg.seed > 0.5 ? 'rgba(34, 211, 238, .55)' : 'rgba(236, 72, 153, .55)';
        ctx.fillRect(fg.x + 3, baseY - fg.h + 4, 3, fg.h * 0.6);
      } else if (b.style === 'city') {
        ctx.fillStyle = 'rgba(15, 20, 34, .62)';
        roundRect(ctx, fg.x, baseY - fg.h * 0.9, fg.w * 0.42, fg.h + 24, 5); ctx.fill();
        ctx.fillStyle = 'rgba(251, 191, 36, .5)';
        ctx.fillRect(fg.x + 2, baseY - fg.h * 0.9 + 5, fg.w * 0.42 - 4, 3);
      } else if (b.style === 'volcano') {
        ctx.fillStyle = 'rgba(24, 10, 10, .72)';
        ctx.beginPath();
        ctx.moveTo(fg.x - 8, baseY + 20);
        ctx.lineTo(fg.x + fg.w * 0.35, baseY - fg.h);
        ctx.lineTo(fg.x + fg.w * 0.85, baseY - fg.h * 0.55);
        ctx.lineTo(fg.x + fg.w + 8, baseY + 20);
        ctx.closePath(); ctx.fill();
      } else if (b.style === 'aurora') {
        ctx.fillStyle = 'rgba(186, 230, 253, .28)';
        ctx.beginPath();
        ctx.moveTo(fg.x, baseY + 20);
        ctx.lineTo(fg.x + fg.w * 0.3, baseY - fg.h);
        ctx.lineTo(fg.x + fg.w * 0.65, baseY + 20);
        ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(18, 46, 26, .55)';
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.moveTo(fg.x + k * 9, baseY + 18);
          ctx.quadraticCurveTo(fg.x + k * 12 - 8, baseY - fg.h * 0.6, fg.x + k * 15 - 14, baseY - fg.h + Math.abs(k) * 5);
          ctx.quadraticCurveTo(fg.x + k * 12 + 2, baseY - fg.h * 0.5, fg.x + k * 9 + 9, baseY + 18);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  function drawScreenFX(ctx, G) {
    const W = SM.W, H = SM.H;
    if (G.biomeWave > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const wx = (1 - G.biomeWave) * (W + 320) - 160;
      const wg = ctx.createLinearGradient(wx - 130, 0, wx + 130, 0);
      wg.addColorStop(0, 'rgba(255,255,255,0)');
      wg.addColorStop(0.5, `rgba(253, 224, 71, ${0.32 * Math.sin(G.biomeWave * Math.PI)})`);
      wg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(wx - 90, 0); ctx.lineTo(wx + 150, 0);
      ctx.lineTo(wx + 70, H); ctx.lineTo(wx - 170, H);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    if (G.player.slowmoPowerTimer > 0 && !G.player.dead) {
      const rg = ctx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, W * 0.64);
      rg.addColorStop(0, 'rgba(168, 85, 247, 0)');
      rg.addColorStop(1, 'rgba(126, 34, 206, 0.30)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    }

    if (G.dashTimer > 0 && !G.player.dead) {
      const a = SM.clamp(G.dashTimer / 0.22, 0, 1) * 0.34;
      const rg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
      rg.addColorStop(0, 'rgba(56,189,248,0)');
      rg.addColorStop(1, `rgba(14,165,233,${a})`);
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    }

    if (G.feverTimer > 0 && !G.player.dead) {
      const pulse = 0.24 + Math.sin(G.time * 18) * 0.07;
      const rg = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, W * 0.64);
      rg.addColorStop(0, 'rgba(250,204,21,0)');
      rg.addColorStop(0.75, `rgba(249,115,22,${pulse * 0.45})`);
      rg.addColorStop(1, `rgba(234,179,8,${pulse})`);
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    }

    if (G.impactTimer > 0) {
      ctx.save();
      const cx = SM.clamp(G.player.x, 80, W - 80), cy = SM.clamp(G.player.y - 34, 60, H - 60);
      ctx.fillStyle = G.impactStyle === 'gold' ? 'rgba(254, 240, 138, .28)'
        : (G.impactStyle === 'cyan' ? 'rgba(186, 230, 253, .28)' : 'rgba(255, 255, 255, .32)');
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = G.impactStyle === 'invert' ? 'rgba(15, 23, 42, .55)' : 'rgba(255, 255, 255, .65)';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 20; i++) {
        const ang = (i / 20) * Math.PI * 2 + G.time * 7;
        const r1 = 68 + (i % 3) * 22, r2 = 620;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawHUD(ctx, G) {
    const b = SM.getBiome(G);
    const W = SM.W, H = SM.H;

    // 左上角计分板
    ctx.fillStyle = 'rgba(12, 16, 28, .56)';
    roundRect(ctx, 12, 10, 276, 68, 12); ctx.fill();
    ctx.strokeStyle = G.hudPop.score > 0.2 ? 'rgba(253,224,71,.45)' : 'rgba(255,255,255,.12)';
    ctx.lineWidth = 1.2;
    roundRect(ctx, 12, 10, 276, 68, 12); ctx.stroke();

    ctx.save();
    const sScale = 1 + G.hudPop.score * 0.15;
    ctx.translate(24, 34);
    ctx.scale(sScale, sScale);
    ctx.fillStyle = G.hudPop.score > 0.25 ? '#fef08a' : '#fff';
    ctx.font = 'bold 23px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('分数 ' + Math.floor(G.score), 0, 4);
    ctx.restore();

    ctx.font = '12.5px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const modeBest = G.mode === 'timed' ? SM.saveData.bestTimed
      : (G.mode === 'daily' ? (SM.saveData.dailyBest[SM.getTodayKey()] || 0) : SM.saveData.best);
    ctx.fillText(`最高 ${modeBest} · ${Math.floor(G.runStats.dist)}m · ${b.icon}${b.name}`, 24, 62);

    // 幽灵影子领先/落后提示条
    if (SM.saveData.showGhost && G.ghostPlayback && G.ghostState && G.ghostState.visible) {
      const deltaM = Math.round((G.distance - G.ghostState.dist) / 50);
      const ahead = deltaM >= 0;
      ctx.fillStyle = 'rgba(12, 16, 28, .58)';
      roundRect(ctx, 12, 82, 126, 22, 7); ctx.fill();
      ctx.fillStyle = ahead ? '#6ee7b7' : '#fda4af';
      ctx.font = 'bold 11.5px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(`👻 ${ahead ? '领先 +' : '落后 '}${deltaM}m`, 20, 97);
    }

    // 连击徽章
    if (G.combo >= 2) {
      const mul = SM.getScoreMultiplier(G);
      const cScale = 1 + G.hudPop.combo * 0.22;
      const hot = G.combo >= 8;
      const jx = hot ? Math.sin(G.time * 42) * 1.2 : 0;
      const cyBase = (SM.saveData.showGhost && G.ghostPlayback && G.ghostState?.visible) ? 108 : 84;
      ctx.save();
      ctx.translate(81 + jx, cyBase + 17);
      ctx.scale(cScale, cScale);
      ctx.translate(-81, -(cyBase + 17));
      ctx.fillStyle = hot ? 'rgba(30, 18, 12, .78)' : 'rgba(15, 23, 42, .68)';
      roundRect(ctx, 12, cyBase, 148, 34, 9); ctx.fill();
      if (hot) {
        ctx.strokeStyle = 'rgba(251, 146, 60, .65)'; ctx.lineWidth = 1.5;
        roundRect(ctx, 12, cyBase, 148, 34, 9); ctx.stroke();
      }
      ctx.fillStyle = hot ? '#fef08a' : '#fde047';
      ctx.font = 'bold 15px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(`🔥 ${G.combo} 连击 (x${mul.toFixed(mul % 1 ? 1 : 0)})`, 22, cyBase + 20);
      ctx.fillStyle = 'rgba(255,255,255,.18)';
      ctx.fillRect(20, cyBase + 27, 132, 3);
      ctx.fillStyle = hot ? '#facc15' : '#fb923c';
      ctx.fillRect(20, cyBase + 27, 132 * SM.clamp(G.comboTimer / 3.4, 0, 1), 3);
      ctx.restore();
    }

    // 顶部居中：冲刺格（支持 2 或 3 格） + 狂热条
    const maxDash = G.maxDashCharges || 2;
    const barW = 236;
    const barX = W / 2 - barW / 2;
    ctx.fillStyle = 'rgba(12, 16, 28, .56)';
    roundRect(ctx, barX, 10, barW, 56, 12); ctx.fill();
    if (G.feverTimer > 0) {
      ctx.strokeStyle = 'rgba(250, 204, 21, .6)'; ctx.lineWidth = 1.5;
      roundRect(ctx, barX, 10, barW, 56, 12); ctx.stroke();
    }

    ctx.font = 'bold 11.5px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('⚡冲刺', barX + 12, 27);
    const totalW = 160;
    const gap = 5;
    const segW = (totalW - gap * (maxDash - 1)) / maxDash;
    for (let i = 0; i < maxDash; i++) {
      const gx = barX + 58 + i * (segW + gap);
      const fill = SM.clamp(G.dashCharges - i, 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,.15)';
      roundRect(ctx, gx, 17, segW, 11, 5); ctx.fill();
      ctx.fillStyle = fill >= 1 ? '#38bdf8' : 'rgba(56,189,248,.45)';
      if (fill > 0) { roundRect(ctx, gx, 17, segW * fill, 11, 5); ctx.fill(); }
    }

    ctx.fillStyle = G.feverTimer > 0 ? '#fde047' : '#fdba74';
    ctx.fillText('🔥狂热', barX + 12, 52);
    ctx.fillStyle = 'rgba(255,255,255,.15)';
    roundRect(ctx, barX + 58, 42, 160, 11, 5); ctx.fill();
    const fg = ctx.createLinearGradient(barX + 58, 0, barX + 218, 0);
    fg.addColorStop(0, '#f97316'); fg.addColorStop(1, '#facc15');
    ctx.fillStyle = fg;
    if (G.fever > 0) {
      ctx.save();
      if (G.fever >= 80 || G.feverTimer > 0) {
        ctx.shadowColor = '#facc15'; ctx.shadowBlur = 8 + Math.sin(G.time * 16) * 4;
      }
      roundRect(ctx, barX + 58, 42, 160 * (G.fever / 100), 11, 5); ctx.fill();
      ctx.restore();
    }

    // 60秒限时冲分倒计时大钟
    if (G.mode === 'timed') {
      const urgent = G.timedLeft <= 10;
      const pulse = urgent ? (1 + Math.sin(G.time * 14) * 0.08) : 1;
      ctx.save();
      ctx.translate(W / 2, 82);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = urgent ? 'rgba(153, 27, 27, .82)' : 'rgba(12, 16, 28, .66)';
      roundRect(ctx, -64, -14, 128, 28, 14); ctx.fill();
      ctx.strokeStyle = urgent ? '#f87171' : '#38bdf8'; ctx.lineWidth = 1.5;
      roundRect(ctx, -64, -14, 128, 28, 14); ctx.stroke();
      ctx.fillStyle = urgent ? '#fecaca' : '#fff';
      ctx.font = 'bold 16px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`⏱️ ${Math.max(0, G.timedLeft).toFixed(1)}s`, 0, 1);
      ctx.restore();
    }

    // Boss 战顶部信息条
    if (G.boss && G.boss.state !== 'leave') {
      const by = G.mode === 'timed' ? 104 : 74;
      ctx.save();
      ctx.fillStyle = 'rgba(24, 12, 24, .78)';
      roundRect(ctx, W / 2 - 135, by, 270, 26, 13); ctx.fill();
      ctx.strokeStyle = G.boss.color; ctx.lineWidth = 1.5;
      roundRect(ctx, W / 2 - 135, by, 270, 26, 13); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(`👾 ${G.boss.name}`, W / 2 - 122, by + 13);
      ctx.fillStyle = 'rgba(255,255,255,.2)';
      roundRect(ctx, W / 2 - 2, by + 8, 124, 10, 5); ctx.fill();
      ctx.fillStyle = '#ef4444';
      roundRect(ctx, W / 2 - 2, by + 8, 124 * SM.clamp(G.boss.hp / G.boss.maxHp, 0, 1), 10, 5); ctx.fill();
      ctx.restore();
    }

    // 激活中的道具胶囊（右上角）
    let px = W - 108;
    const drawBadge = (icon, ratio, col) => {
      px -= 74;
      ctx.fillStyle = 'rgba(12, 16, 28, .62)';
      roundRect(ctx, px, 12, 68, 28, 9); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 1.5;
      roundRect(ctx, px, 12, 68, 28, 9); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(icon, px + 8, 30);
      ctx.fillStyle = 'rgba(255,255,255,.2)';
      ctx.fillRect(px + 30, 23, 30, 6);
      ctx.fillStyle = col;
      ctx.fillRect(px + 30, 23, 30 * SM.clamp(ratio, 0, 1), 6);
    };
    const magDur = 9 + SM.getUpgradeLv('magnet') * 1.2;
    const dblDur = 9 + SM.getUpgradeLv('double') * 1.2;
    const slwDur = 4.5 + SM.getUpgradeLv('double') * 0.6;
    if (G.player.shield) drawBadge('🛡️', 1, '#38bdf8');
    if (G.reviveAvailable) drawBadge('💓', 1, '#fb7185');
    if (G.player.magnetTimer > 0) drawBadge('🧲', G.player.magnetTimer / magDur, '#f472b6');
    if (G.player.doubleTimer > 0) drawBadge('2x', G.player.doubleTimer / dblDur, '#facc15');
    if (G.player.slowmoPowerTimer > 0) drawBadge('⏱️', G.player.slowmoPowerTimer / slwDur, '#c084fc');
    if (G.player.jetpackTimer > 0) drawBadge('🚀', G.player.jetpackTimer / 5.5, '#fb923c');

    // 左下角已选局内肉鸽强化卡图标条
    const perkIds = Object.keys(G.perks).filter(k => G.perks[k] > 0);
    if (perkIds.length > 0) {
      let pkx = 12;
      for (const pid of perkIds) {
        const card = SM.ROGUELIKE_CARDS.find(c => c.id === pid);
        if (!card) continue;
        const lv = G.perks[pid];
        ctx.fillStyle = 'rgba(12, 16, 28, .66)';
        roundRect(ctx, pkx, H - 38, 42, 26, 8); ctx.fill();
        ctx.strokeStyle = card.color; ctx.lineWidth = 1.4;
        roundRect(ctx, pkx, H - 38, 42, 26, 8); ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(card.icon + (lv > 1 ? `×${lv}` : ''), pkx + 21, H - 25);
        pkx += 48;
      }
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }

    // 每日词条小徽章
    if (G.mode === 'daily' && G.dailyMod) {
      ctx.save();
      ctx.fillStyle = 'rgba(12, 16, 28, .6)';
      roundRect(ctx, W - 210, 48, 198, 24, 12); ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 11.5px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`📅 ${G.dailyMod.name}`, W - 111, 60);
      ctx.restore();
    }

    // 飘字与横幅
    for (const f of G.floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life * 2.2);
      ctx.translate(f.x, f.y);
      const sc = f.pop || 1;
      if (sc !== 1) ctx.scale(sc, sc);
      ctx.textAlign = 'center';
      if (f.big) {
        ctx.font = 'bold 28px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.65)';
        ctx.strokeText(f.text, 0, 0);
        ctx.fillStyle = f.color || '#ffd34d';
        ctx.fillText(f.text, 0, 0);
      } else if (f.banner) {
        ctx.font = 'bold 14.5px "PingFang SC","Microsoft YaHei",sans-serif';
        const tw = ctx.measureText(f.text).width + 28;
        ctx.fillStyle = 'rgba(15, 23, 42, .88)';
        roundRect(ctx, -tw / 2, -20, tw, 30, 15); ctx.fill();
        ctx.strokeStyle = f.borderColor || 'rgba(110, 231, 183, .55)'; ctx.lineWidth = 1.4;
        roundRect(ctx, -tw / 2, -20, tw, 30, 15); ctx.stroke();
        ctx.fillStyle = f.color || '#6ee7b7';
        ctx.fillText(f.text, 0, 0);
      } else {
        ctx.font = 'bold 16px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(0,0,0,.55)';
        ctx.strokeText(f.text, 0, 0);
        ctx.fillStyle = f.color || '#fff3a0';
        ctx.fillText(f.text, 0, 0);
      }
      ctx.restore();
    }
    ctx.textAlign = 'left';

    if (G.state === 'play' && G.time < 5.0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (5.0 - G.time) * 0.9);
      ctx.fillStyle = 'rgba(10,14,26,.62)';
      roundRect(ctx, W / 2 - 325, H - 46, 650, 30, 15); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      ctx.font = '13px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText('空格/↑ 跳跃 · ↓ 滑铲/高台下穿/空中重砸破障(落地秒跳反跳!) · Shift/D 冲刺破障与弹反Boss', W / 2, H - 26);
      ctx.restore();
    }
  }

  SM.render = function (ctx, G) {
    ctx.save();
    const pivotX = 240, pivotY = SM.H * 0.58;
    const sx = G.shake > 0 ? SM.vrand(-G.shake, G.shake) : 0;
    const sy = G.shake > 0 ? SM.vrand(-G.shake, G.shake) * 0.85 : 0;
    ctx.translate(pivotX, pivotY);
    if (G.camZoom !== 1) ctx.scale(G.camZoom, G.camZoom);
    if (Math.abs(G.camTilt) > 0.0004) ctx.rotate(G.camTilt);
    ctx.translate(-pivotX + G.camKickX + sx, -pivotY + G.camKickY + G.camPanY + sy);

    drawBackground(ctx, G);
    drawZones(ctx, G);
    drawGround(ctx, G);
    drawPlatforms(ctx, G);
    drawCoinsAndPowerups(ctx, G);
    drawObstacles(ctx, G);
    drawBossAndProjectiles(ctx, G);
    drawGhost(ctx, G);
    drawStickman(ctx, G);
    drawEffects(ctx, G);
    drawForeground(ctx, G);
    ctx.restore();

    drawScreenFX(ctx, G);
    if (G.flash > 0) {
      ctx.fillStyle = G.flashColor
        ? G.flashColor.replace('ALPHA', (G.flash * 0.9).toFixed(3))
        : (G.feverTimer > 0 ? `rgba(250,204,21,${G.flash * 0.9})` : `rgba(239,68,68,${G.flash * 1.3})`);
      ctx.fillRect(0, 0, SM.W, SM.H);
    }
    if (G.state !== 'menu') drawHUD(ctx, G);
  };
})();
