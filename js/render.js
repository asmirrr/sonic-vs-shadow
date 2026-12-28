/* Sonic vs Shadow: Emerald Clash — canvas helpers, portraits and battle drawing. */
'use strict';

  // ---------------------------------------------------------------- canvas drawing helpers
  const rgbCache = new Map();
  function withAlpha(hex, a) {
    if (!hex || hex[0] !== '#') return hex;
    if (!rgbCache.has(hex)) {
      const n = parseInt(hex.slice(1), 16);
      rgbCache.set(hex, [(n >> 16) & 255, (n >> 8) & 255, n & 255]);
    }
    const [r, g, b] = rgbCache.get(hex);
    return `rgba(${r},${g},${b},${a})`;
  }

  function prepareCanvas() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    ctx.clearRect(0, 0, W, H);
  }

  function drawPortrait(canvasEl, charId, facing = 1) {
    const pctx = canvasEl.getContext('2d');
    const cw = canvasEl.width, ch = canvasEl.height;
    const cfg = CHARACTERS[charId];
    const col = cfg.colors;
    pctx.setTransform(1, 0, 0, 1, 0, 0);
    pctx.clearRect(0, 0, cw, ch);
    pctx.imageSmoothingEnabled = true;

    const s = (ch / 240) * 5.1;
    const px = facing > 0 ? cw * 0.45 : cw * 0.55;
    const py = ch - ch * 0.085;
    const cy = py - ch * 0.42;

    // aura
    const gg = pctx.createRadialGradient(px, cy, 4, px, cy, ch * 0.68);
    gg.addColorStop(0, charId === 'sonic' ? 'rgba(72,180,255,0.5)' : 'rgba(255,70,110,0.48)');
    gg.addColorStop(0.55, charId === 'sonic' ? 'rgba(45,110,255,0.17)' : 'rgba(190,40,85,0.17)');
    gg.addColorStop(1, 'rgba(0,0,0,0)');
    pctx.fillStyle = gg;
    pctx.beginPath(); pctx.arc(px, cy, ch * 0.68, 0, TAU); pctx.fill();

    // speed arcs
    pctx.save();
    pctx.translate(px, py - ch * 0.3);
    pctx.strokeStyle = withAlpha(col.glow, 0.3);
    pctx.lineWidth = Math.max(3, ch * 0.018);
    pctx.lineCap = 'round';
    pctx.setLineDash([ch * 0.07, ch * 0.075]);
    pctx.beginPath(); pctx.arc(0, 0, ch * 0.37, -2.55, -1.15); pctx.stroke();
    pctx.strokeStyle = 'rgba(255,220,110,0.3)';
    pctx.beginPath(); pctx.arc(0, 0, ch * 0.42, 0.35, 1.2); pctx.stroke();
    pctx.setLineDash([]);
    pctx.restore();

    // decorative golden ring
    pctx.save();
    pctx.translate(facing > 0 ? cw - cw * 0.155 : cw * 0.155, ch * 0.19);
    pctx.rotate(facing > 0 ? -0.35 : 0.35);
    pctx.strokeStyle = '#ffd447';
    pctx.lineWidth = Math.max(5, ch * 0.032);
    pctx.shadowColor = 'rgba(255,190,50,0.85)';
    pctx.shadowBlur = 14;
    pctx.beginPath(); pctx.ellipse(0, 0, ch * 0.088, ch * 0.058, 0, 0, TAU); pctx.stroke();
    pctx.shadowBlur = 0;
    pctx.strokeStyle = '#fff3b0'; pctx.lineWidth = 2.4;
    pctx.beginPath(); pctx.ellipse(0, 0, ch * 0.088, ch * 0.058, 0, Math.PI * 1.05, Math.PI * 1.62); pctx.stroke();
    pctx.restore();

    // ground shadow
    pctx.fillStyle = 'rgba(0,0,0,0.34)';
    pctx.beginPath(); pctx.ellipse(px, py + 2, ch * 0.22, ch * 0.042, 0, 0, TAU); pctx.fill();

    if (!SPRITES.ready) return;
    const fake = {
      charId, cfg, x: px, y: py, facing, state: 'idle', animTime: 0.65,
      vx: 0, vy: 0, runPhase: 0, invuln: 0, specialReady: false, index: 0
    };
    renderFighter(pctx, fake, 0.75, { scale: s, portrait: true, facing, state: 'idle' });
  }

  function drawDecoRing(x, y, rot, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(rot * 0.4) * 0.2);
    ctx.scale(0.45 + 0.55 * Math.abs(Math.cos(rot)), 1);
    ctx.strokeStyle = '#ffd447';
    ctx.lineWidth = 8 * scale;
    ctx.globalAlpha = 0.8;
    ctx.shadowColor = '#ffb02e';
    ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(0, 0, 24 * scale, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  function drawScreenFx(useFlash = true) {
    ctx.save();
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.84);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(0.72, 'rgba(2,4,16,0.16)');
    vg.addColorStop(1, 'rgba(2,4,16,0.48)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    if (useFlash && game.flash > 0.006) {
      ctx.fillStyle = `rgba(${game.flashColor},${Math.min(0.8, game.flash)})`;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  function drawMenuScene() {
    prepareCanvas();
    const t = game.time;
    drawBackground(t);

    drawDecoRing(474, 246 + Math.sin(t * 0.9) * 8, t * 2.2, 1.0);
    drawDecoRing(642, 292 + Math.sin(t * 0.8 + 1) * 7, -t * 1.8, 0.8);
    drawDecoRing(808, 240 + Math.sin(t * 0.95 + 2) * 8, t * 2.0, 1.0);

    const fs = {
      charId: 'sonic', cfg: CHARACTERS.sonic, x: 286, y: FLOOR_Y, facing: 1, state: 'idle',
      animTime: t, vx: 0, vy: 0, runPhase: 0, invuln: 0, specialReady: false, index: 0
    };
    const fh = {
      charId: 'shadow', cfg: CHARACTERS.shadow, x: 994, y: FLOOR_Y, facing: -1, state: 'idle',
      animTime: t + 1.2, vx: 0, vy: 0, runPhase: 0, invuln: 0, specialReady: false, index: 1
    };
    for (const f of [fs, fh]) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath(); ctx.ellipse(f.x, f.y + 3, 50, 10, 0, 0, TAU); ctx.fill();
      ctx.restore();
      renderFighter(ctx, f, t, { scale: 2.9 });
    }
    drawScreenFx(false);
  }

  function drawGroundShadow(f) {
    if (f.state === 'ko') return;
    let sy = FLOOR_Y;
    let alpha = 0.34, rx = 32;
    if (f.onGround) {
      sy = f.y;
    } else {
      const h = FLOOR_Y - f.y;
      alpha = clamp(0.3 - h * 0.00045, 0.07, 0.3);
      rx = clamp(32 - h * 0.045, 14, 32);
    }
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${alpha})`;
    ctx.beginPath(); ctx.ellipse(f.x, sy + 2, rx, 7.5, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawFighterTrails(c, f) {
    if (f.trail && f.trail.length) {
      c.save();
      c.globalCompositeOperation = 'screen';
      for (const tr of f.trail) {
        const a = clamp(1 - tr.age / 0.24, 0, 1) * 0.46;
        const x = tr.x, y = tr.y - 44;
        const gr = c.createRadialGradient(x, y, 2, x, y, 46);
        gr.addColorStop(0, `rgba(150,228,255,${a})`);
        gr.addColorStop(0.55, `rgba(48,138,255,${a * 0.55})`);
        gr.addColorStop(1, 'rgba(40,100,255,0)');
        c.fillStyle = gr;
        c.beginPath(); c.ellipse(x, y, 44, 36, 0, 0, TAU); c.fill();
      }
      c.restore();
    }
    if (f.state === 'special' && f.cfg.special === 'spinDash') {
      c.save();
      c.globalCompositeOperation = 'screen';
      const dir = f.facing || 1;
      const x0 = f.x - dir * 180, x1 = f.x - dir * 10, yy = f.y - 42;
      const g = c.createLinearGradient(x0, yy, x1, yy);
      g.addColorStop(0, 'rgba(60,150,255,0)');
      g.addColorStop(0.55, 'rgba(80,185,255,0.3)');
      g.addColorStop(1, 'rgba(180,238,255,0.7)');
      c.strokeStyle = g; c.lineCap = 'round';
      c.lineWidth = 30; c.beginPath(); c.moveTo(x0, yy); c.lineTo(x1, yy); c.stroke();
      c.lineWidth = 8; c.strokeStyle = 'rgba(220,250,255,0.55)';
      c.beginPath(); c.moveTo(x0 + dir * 50, yy - 6); c.lineTo(x1, yy - 6); c.stroke();
      c.restore();
    }
  }

  function drawAttackFx(c, f) {
    if (f.state !== 'attack') return;
    const prog = 1 - clamp(f.attackTimer / f.attackDur, 0, 1);
    if (prog < 0.13 || prog > 0.8) return;
    const fade = prog < 0.5 ? (prog - 0.13) / 0.37 : (0.8 - prog) / 0.3;
    const isShadow = f.cfg.id === 'shadow';
    c.save();
    c.translate(f.x + f.facing * 6, f.y - 46);
    c.scale(f.facing, 1);
    c.globalCompositeOperation = 'screen';
    c.globalAlpha = clamp(fade, 0, 1);
    c.lineCap = 'round';
    c.strokeStyle = withAlpha(f.cfg.colors.glow, 0.8);
    c.shadowColor = f.cfg.colors.glow;
    c.shadowBlur = 16;
    c.lineWidth = isShadow ? 10 : 8;
    c.beginPath(); c.arc(0, 0, 44, -0.98, 0.76); c.stroke();
    c.shadowBlur = 0;
    c.strokeStyle = 'rgba(255,255,255,0.85)';
    c.lineWidth = 3;
    c.beginPath(); c.arc(0, 0, 39, -0.75, 0.5); c.stroke();
    c.restore();
  }

  function drawPickup(c, p, t) {
    const y = ringY(p, t);
    let fade = 1;
    if (p.ttl !== Infinity && p.ttl < 1.5) fade = clamp(p.ttl / 1.5, 0, 1) * (0.55 + 0.45 * Math.abs(Math.sin(t * 22)));
    c.save();
    c.translate(p.x, y);
    c.globalAlpha *= fade;

    c.save();
    c.globalCompositeOperation = 'screen';
    const gg = c.createRadialGradient(0, 0, 2, 0, 0, 32);
    gg.addColorStop(0, 'rgba(255,220,100,0.42)');
    gg.addColorStop(1, 'rgba(255,190,60,0)');
    c.fillStyle = gg;
    c.beginPath(); c.arc(0, 0, 32, 0, TAU); c.fill();
    c.restore();

    const sx = 0.32 + 0.68 * Math.abs(Math.cos(p.rot));
    c.save();
    c.scale(sx, 1);
    c.rotate(0.1);
    c.strokeStyle = '#ffcf3f';
    c.lineWidth = 7;
    c.shadowColor = 'rgba(255,190,40,0.9)';
    c.shadowBlur = 12;
    c.beginPath(); c.arc(0, 0, 13.5, 0, TAU); c.stroke();
    c.shadowBlur = 0;
    c.strokeStyle = '#fff3b0';
    c.lineWidth = 2.2;
    c.lineCap = 'round';
    c.beginPath(); c.arc(0, 0, 13.5, Math.PI * 1.04, Math.PI * 1.62); c.stroke();
    c.restore();

    // tiny glint
    c.fillStyle = 'rgba(255,255,255,0.9)';
    const gx = -8, gy = -11;
    c.beginPath(); c.moveTo(gx, gy - 4); c.lineTo(gx + 1.2, gy - 1.2); c.lineTo(gx + 4, gy); c.lineTo(gx + 1.2, gy + 1.2); c.lineTo(gx, gy + 4); c.lineTo(gx - 1.2, gy + 1.2); c.lineTo(gx - 4, gy); c.lineTo(gx - 1.2, gy - 1.2); c.closePath(); c.fill();
    c.restore();
  }

  function drawProjectiles(c, t) {
    for (const p of game.projectiles) {
      const dir = Math.sign(p.vx) || 1;
      c.save();
      c.globalCompositeOperation = 'screen';

      const tailX = p.x - dir * 165;
      const g = c.createLinearGradient(tailX, p.y, p.x + dir * 16, p.y);
      g.addColorStop(0, 'rgba(255,40,80,0)');
      g.addColorStop(0.45, 'rgba(255,60,90,0.4)');
      g.addColorStop(0.82, 'rgba(255,150,80,0.88)');
      g.addColorStop(1, 'rgba(255,245,210,1)');
      c.strokeStyle = g;
      c.lineCap = 'round';
      c.lineWidth = 19;
      c.shadowColor = '#ff3d61';
      c.shadowBlur = 24;
      c.beginPath(); c.moveTo(tailX, p.y); c.lineTo(p.x, p.y); c.stroke();
      c.shadowBlur = 0;

      c.strokeStyle = 'rgba(255,255,255,0.95)';
      c.lineWidth = 4.5;
      c.beginPath(); c.moveTo(p.x - dir * 92, p.y); c.lineTo(p.x, p.y); c.stroke();

      const og = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, 36);
      og.addColorStop(0, 'rgba(255,250,235,1)');
      og.addColorStop(0.3, 'rgba(255,150,100,0.9)');
      og.addColorStop(0.65, 'rgba(255,50,90,0.42)');
      og.addColorStop(1, 'rgba(255,50,90,0)');
      c.fillStyle = og;
      c.beginPath(); c.arc(p.x, p.y, 36, 0, TAU); c.fill();

      c.strokeStyle = 'rgba(255,235,200,0.9)';
      c.lineWidth = 3;
      c.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const a = t * 20 + i * TAU / 5;
        c.beginPath();
        c.moveTo(p.x + Math.cos(a) * 10, p.y + Math.sin(a) * 10);
        c.lineTo(p.x + Math.cos(a) * 24, p.y + Math.sin(a) * 24);
        c.stroke();
      }
      c.restore();
    }
  }

  function drawParticles(c) {
    if (!game.particles.length) return;
    c.save();
    for (const p of game.particles) {
      const a = clamp(p.life / (p.maxLife * 0.45), 0, 1);
      if (a <= 0) continue;
      c.globalAlpha = a;
      if (p.shape === 'spark') {
        c.globalCompositeOperation = 'screen';
        const sp = Math.hypot(p.vx, p.vy);
        const k = sp > 10 ? 0.042 : 0;
        let tx = p.x - p.vx * k, ty = p.y - p.vy * k;
        if (sp <= 10) ty += p.len;
        c.strokeStyle = p.color;
        c.lineWidth = p.size;
        c.lineCap = 'round';
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(tx, ty); c.stroke();
      } else if (p.shape === 'glow') {
        c.globalCompositeOperation = 'screen';
        const R = p.size * 2.1;
        const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
        g.addColorStop(0, withAlpha(p.color, 0.85));
        g.addColorStop(0.45, withAlpha(p.color, 0.35));
        g.addColorStop(1, withAlpha(p.color, 0));
        c.fillStyle = g;
        c.beginPath(); c.arc(p.x, p.y, R, 0, TAU); c.fill();
      } else if (p.shape === 'dust') {
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = a * 0.34;
        c.fillStyle = p.color;
        c.beginPath(); c.arc(p.x, p.y, p.size * (1 + (1 - p.life / p.maxLife) * 1.2), 0, TAU); c.fill();
      } else if (p.shape === 'ring') {
        c.globalCompositeOperation = 'source-over';
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.scale(0.35 + 0.65 * Math.abs(Math.cos(p.rot * 1.4)), 1);
        c.strokeStyle = p.color;
        c.lineWidth = 4.5;
        c.shadowColor = 'rgba(255,180,40,0.8)'; c.shadowBlur = 8;
        c.beginPath(); c.arc(0, 0, p.size, 0, TAU); c.stroke();
        c.shadowBlur = 0;
        c.strokeStyle = '#fff6c8'; c.lineWidth = 1.6;
        c.beginPath(); c.arc(0, 0, p.size, Math.PI * 1.05, Math.PI * 1.6); c.stroke();
        c.restore();
      } else if (p.shape === 'shard') {
        c.globalCompositeOperation = 'source-over';
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.fillStyle = p.color;
        c.shadowColor = p.color; c.shadowBlur = 8;
        c.fillRect(-p.size, -p.size * 0.42, p.size * 2, p.size * 0.84);
        c.restore();
      } else if (p.shape === 'star') {
        c.globalCompositeOperation = 'screen';
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.fillStyle = p.color;
        c.beginPath();
        for (let i = 0; i < 8; i++) {
          const rr = i % 2 === 0 ? p.size : p.size * 0.34;
          const ang = i * Math.PI / 4;
          if (i === 0) c.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
          else c.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        }
        c.closePath(); c.fill();
        c.restore();
      } else if (p.shape === 'text') {
        c.globalCompositeOperation = 'source-over';
        c.font = `700 ${p.size}px Rajdhani, Trebuchet MS, sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.lineJoin = 'round';
        c.lineWidth = 5;
        c.strokeStyle = 'rgba(18,12,40,0.85)';
        c.strokeText(p.text, p.x, p.y);
        c.fillStyle = p.color;
        c.fillText(p.text, p.x, p.y);
      }
    }
    c.restore();
  }

  function drawEffects(c) {
    for (const e of game.effects) {
      const p = clamp(e.age / e.life, 0, 1);
      const inv = 1 - p;
      c.save();
      c.globalCompositeOperation = 'screen';
      if (e.type === 'impact') {
        c.translate(e.x, e.y);
        const R = e.size * (0.4 + p * 0.95);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, R);
        g.addColorStop(0, `rgba(255,255,255,${inv * 0.9})`);
        g.addColorStop(0.35, withAlpha(e.color, inv * 0.6));
        g.addColorStop(1, withAlpha(e.color, 0));
        c.fillStyle = g;
        c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
        c.strokeStyle = `rgba(255,255,255,${inv * 0.85})`;
        c.lineWidth = 3.2 * inv + 1;
        c.lineCap = 'round';
        for (let i = 0; i < 8; i++) {
          const a = i * TAU / 8 + 0.3;
          const r1 = e.size * (0.25 + p * 0.55), r2 = e.size * (0.45 + p * 0.95);
          c.beginPath(); c.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); c.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); c.stroke();
        }
      } else if (e.type === 'shock') {
        c.strokeStyle = withAlpha(e.color, inv * 0.8);
        c.lineWidth = 10 * inv + 2;
        c.shadowColor = e.color; c.shadowBlur = 18;
        c.beginPath(); c.ellipse(e.x, e.y, e.maxR * p, e.maxR * p * 0.56, 0, 0, TAU); c.stroke();
        c.shadowBlur = 0;
        c.strokeStyle = `rgba(255,255,255,${inv * 0.5})`;
        c.lineWidth = 2.5;
        c.beginPath(); c.ellipse(e.x, e.y, e.maxR * p * 0.86, e.maxR * p * 0.48, 0, 0, TAU); c.stroke();
      }
      c.restore();
    }
  }

  function drawBattle() {
    prepareCanvas();
    const t = game.time;
    drawBackground(t);

    ctx.save();
    if (game.shake > 0.1) {
      ctx.translate(rand(-1, 1) * game.shake, rand(-1, 1) * game.shake * 0.72);
    }
    for (const p of game.pickups) drawPickup(ctx, p, t);

    const order = game.fighters.slice().sort((a, b) => a.y - b.y);
    for (const f of order) { drawGroundShadow(f); drawFighterTrails(ctx, f); }
    for (const f of order) {
      renderFighter(ctx, f, t, { scale: SPRITE_SCALE });
      drawAttackFx(ctx, f);
    }
    drawProjectiles(ctx, t);
    drawParticles(ctx);
    drawEffects(ctx);
    ctx.restore();

    drawScreenFx(true);
  }
