/* Sonic vs Shadow: Emerald Clash — DOM references, game state and arena background. */
'use strict';

  // ---------------------------------------------------------------- DOM refs
  const $ = (id) => document.getElementById(id);
  const canvas = $('gameCanvas');
  const ctx = canvas.getContext('2d');
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);

  const hud = $('hud');
  const menuOverlay = $('menuOverlay');
  const pauseOverlay = $('pauseOverlay');
  const resultOverlay = $('resultOverlay');
  const battleActions = $('battleActions');
  const announceEl = $('announce');
  const announceMain = $('announceMain');
  const announceSub = $('announceSub');
  const sideEls = [$('p1Side'), $('p2Side')];
  const badgeEls = [$('p1Badge'), $('p2Badge')];
  const nameEls = [$('p1Name'), $('p2Name')];
  const subEls = [$('p1Sub'), $('p2Sub')];
  const pipsEls = [$('p1Pips'), $('p2Pips')];
  const countEls = [$('p1Count'), $('p2Count')];
  const meterEls = [$('p1Meter'), $('p2Meter')];
  const meterBoxEls = [$('p1MeterBox'), $('p2MeterBox')];
  const winEls = [Array.from($('p1Wins').children), Array.from($('p2Wins').children)];
  const roundTextEl = $('roundText');
  const soundBtns = [$('btnSoundMenu'), $('btnSoundBattle')];
  const pauseBtn = $('btnPause');
  const fighterCards = Array.from(document.querySelectorAll('.fighter-card'));
  const modeBtns = Array.from(document.querySelectorAll('#modeGroup button'));
  const diffBtns = Array.from(document.querySelectorAll('#difficultyGroup button'));

  // ---------------------------------------------------------------- state
  const game = {
    scene: 'menu',          // 'menu' | 'battle'
    phase: 'intro',         // 'intro' | 'fight' | 'ko' | 'over'
    paused: false,
    mode: 'cpu',            // 'cpu' | '2p'
    difficulty: 'normal',
    selection: 'sonic',     // P1's fighter
    fighters: [],
    projectiles: [],
    pickups: [],
    particles: [],
    effects: [],
    round: 1,
    phaseTimer: 0,
    introFightShown: false,
    ringSpawnTimer: 3.2,
    time: 0,
    freeze: 0,
    slowmo: 0,
    shake: 0,
    flash: 0,
    flashColor: '255,255,255',
    hitPause: 0
  };
  let announceTimeout = null;

  // ---------------------------------------------------------------- seeded decor
  function makeRng(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }
  const decorRng = makeRng(20261228);
  const STARS = Array.from({ length: 74 }, () => ({
    x: decorRng() * W, y: 12 + decorRng() * 390, r: 0.5 + decorRng() * 1.7,
    ph: decorRng() * TAU, sp: 0.5 + decorRng() * 1.6
  }));
  const EMBERS = Array.from({ length: 26 }, () => ({
    x: decorRng() * W, y: decorRng() * 500, sp: 10 + decorRng() * 26,
    size: 1.2 + decorRng() * 2.6, ph: decorRng() * TAU,
    color: decorRng() < 0.5 ? '255,205,95' : '105,215,255'
  }));
  const ISLANDS = [
    { x: 162, y: 396, w: 196, ph: 0.2 },
    { x: 1104, y: 360, w: 214, ph: 1.9 },
    { x: 642, y: 424, w: 118, ph: 3.2 }
  ];

  // ---------------------------------------------------------------- background
  function drawEclipse(t) {
    const cx = 640, cy = 326 + Math.sin(t * 0.35) * 4;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    let glow = ctx.createRadialGradient(cx, cy, 70, cx, cy, 360);
    glow.addColorStop(0, 'rgba(255,150,85,0.30)');
    glow.addColorStop(0.45, 'rgba(255,75,115,0.13)');
    glow.addColorStop(1, 'rgba(255,75,115,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 380, cy - 380, 760, 760);
    ctx.restore();

    ctx.save();
    ctx.translate(cx, cy);
    const disk = ctx.createRadialGradient(-34, -42, 8, 0, 0, 155);
    disk.addColorStop(0, '#311760');
    disk.addColorStop(0.68, '#170b3a');
    disk.addColorStop(1, '#0a0524');
    ctx.fillStyle = disk;
    ctx.beginPath(); ctx.arc(0, 0, 148, 0, TAU); ctx.fill();

    let ring;
    if (ctx.createConicGradient) {
      ring = ctx.createConicGradient(t * 0.22, 0, 0);
      ring.addColorStop(0, '#ffe680'); ring.addColorStop(0.2, '#ffb238');
      ring.addColorStop(0.45, '#ff4f6e'); ring.addColorStop(0.7, '#b35cff');
      ring.addColorStop(0.88, '#ffcf5a'); ring.addColorStop(1, '#ffe680');
    } else {
      ring = ctx.createLinearGradient(-170, -170, 170, 170);
      ring.addColorStop(0, '#ffe680'); ring.addColorStop(0.5, '#ff4f6e'); ring.addColorStop(1, '#ffb238');
    }
    ctx.strokeStyle = ring;
    ctx.lineWidth = 25;
    ctx.shadowColor = 'rgba(255,160,60,0.85)';
    ctx.shadowBlur = 34;
    ctx.beginPath(); ctx.arc(0, 0, 170, 0, TAU); ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,244,205,0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 22]);
    ctx.lineDashOffset = -t * 24;
    ctx.beginPath(); ctx.arc(0, 0, 193, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawIsland(isl, t) {
    const bob = Math.sin(t * 0.45 + isl.ph) * 6;
    const w = isl.w;
    ctx.save();
    ctx.translate(isl.x, isl.y + bob);

    // waterfall-like light beam
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const wf = ctx.createLinearGradient(0, 6, 0, 150);
    wf.addColorStop(0, 'rgba(110,225,255,0.22)');
    wf.addColorStop(1, 'rgba(110,225,255,0)');
    ctx.fillStyle = wf;
    ctx.beginPath();
    ctx.moveTo(-w * 0.12, 6); ctx.lineTo(w * 0.04, 6);
    ctx.lineTo(w * 0.01, 150); ctx.lineTo(-w * 0.07, 150);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    // rock underside
    const rock = ctx.createLinearGradient(0, 0, 0, 90);
    rock.addColorStop(0, '#2c2066'); rock.addColorStop(0.55, '#1a1244'); rock.addColorStop(1, '#0d0a2b');
    ctx.fillStyle = rock;
    ctx.beginPath();
    ctx.moveTo(-w / 2, 4);
    ctx.lineTo(w / 2, 4);
    ctx.lineTo(w * 0.32, 34);
    ctx.lineTo(w * 0.18, 70);
    ctx.lineTo(w * 0.02, 96);
    ctx.lineTo(-w * 0.14, 62);
    ctx.lineTo(-w * 0.3, 42);
    ctx.lineTo(-w * 0.4, 24);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(140,150,255,0.2)'; ctx.lineWidth = 1.5; ctx.stroke();

    // rock facets
    ctx.fillStyle = 'rgba(255,255,255,0.055)';
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, 10); ctx.lineTo(-w * 0.06, 10); ctx.lineTo(-w * 0.14, 58); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.16, 10); ctx.lineTo(w * 0.36, 10); ctx.lineTo(w * 0.2, 62); ctx.closePath(); ctx.fill();

    // emerald checker top
    ctx.save();
    roundRect(ctx, -w / 2, -9, w, 16, 7);
    ctx.clip();
    const cw = 16;
    for (let i = 0, x = -w / 2; x < w / 2; i++, x += cw) {
      ctx.fillStyle = i % 2 === 0 ? '#32b89a' : '#176c7a';
      ctx.fillRect(x, -9, cw, 16);
    }
    const gloss = ctx.createLinearGradient(0, -9, 0, 7);
    gloss.addColorStop(0, 'rgba(255,255,255,0.34)');
    gloss.addColorStop(0.45, 'rgba(255,255,255,0.02)');
    gloss.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = gloss; ctx.fillRect(-w / 2, -9, w, 16);
    ctx.restore();
    roundRect(ctx, -w / 2, -9, w, 16, 7);
    ctx.strokeStyle = 'rgba(160,240,230,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();

    // tiny crystal spires
    for (const [cx, hh] of [[-w * 0.22, 16], [w * 0.18, 22], [w * 0.3, 12]]) {
      ctx.fillStyle = 'rgba(120,230,255,0.65)';
      ctx.beginPath();
      ctx.moveTo(cx, -8); ctx.lineTo(cx + 5, -8 - hh); ctx.lineTo(cx + 9, -8);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawPillar(isLeft, t) {
    const x = isLeft ? 18 : W - 60;
    const w = 42;
    const topY = 484;
    const baseY = FLOOR_Y + 2;
    const accent = isLeft ? '#35c6ff' : '#ff3d61';
    const dark = isLeft ? '#0f2a6e' : '#43122a';
    const cx = x + w / 2;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const gg = ctx.createRadialGradient(cx, topY - 20, 0, cx, topY - 20, 150);
    gg.addColorStop(0, isLeft ? 'rgba(53,198,255,0.28)' : 'rgba(255,61,97,0.26)');
    gg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.ellipse(cx, topY - 20, 130, 150, 0, 0, TAU); ctx.fill();
    ctx.restore();

    // base step
    ctx.fillStyle = '#0a0e2b';
    roundRect(ctx, x - 7, baseY - 18, w + 14, 20, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(150,180,255,0.3)'; ctx.lineWidth = 1.5; ctx.stroke();

    // column
    const bg = ctx.createLinearGradient(x, 0, x + w, 0);
    bg.addColorStop(0, '#0c1235'); bg.addColorStop(0.3, dark); bg.addColorStop(0.55, '#202b63'); bg.addColorStop(1, '#070a22');
    ctx.fillStyle = bg;
    roundRect(ctx, x, topY, w, baseY - 16 - topY, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(170,195,255,0.28)'; ctx.lineWidth = 2; ctx.stroke();

    // rune strip
    ctx.save();
    ctx.strokeStyle = accent; ctx.shadowColor = accent; ctx.shadowBlur = 14; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, topY + 20); ctx.lineTo(cx, baseY - 36); ctx.stroke();
    ctx.shadowBlur = 0;
    for (let yy = topY + 44; yy < baseY - 34; yy += 38) {
      ctx.fillStyle = '#cfe9ff';
      ctx.beginPath(); ctx.moveTo(cx, yy - 6); ctx.lineTo(cx + 5, yy); ctx.lineTo(cx, yy + 6); ctx.lineTo(cx - 5, yy); ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // cap
    const cap = ctx.createLinearGradient(0, topY - 9, 0, topY + 8);
    cap.addColorStop(0, '#3a4a8c'); cap.addColorStop(1, '#12183f');
    ctx.fillStyle = cap;
    roundRect(ctx, x - 7, topY - 9, w + 14, 17, 5); ctx.fill();
    ctx.strokeStyle = accent; ctx.globalAlpha = 0.7; ctx.lineWidth = 1.5; ctx.stroke(); ctx.globalAlpha = 1;

    // floating crystal
    const cy = topY - 54 + Math.sin(t * 1.8 + (isLeft ? 0 : 1.4)) * 5;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(t * 0.9 + (isLeft ? 0.4 : 2)) * 0.12);
    ctx.shadowColor = accent; ctx.shadowBlur = 24;
    const cg = ctx.createLinearGradient(-14, -18, 14, 18);
    cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.35, accent); cg.addColorStop(1, dark);
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(14, -4); ctx.lineTo(8, 18); ctx.lineTo(-8, 18); ctx.lineTo(-14, -4); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(3, -2); ctx.lineTo(-14, -4); ctx.closePath(); ctx.fill();
    ctx.restore();

    // pedestal glow
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const pg = ctx.createRadialGradient(cx, topY - 7, 0, cx, topY - 7, 44);
    pg.addColorStop(0, isLeft ? 'rgba(80,210,255,0.42)' : 'rgba(255,80,115,0.4)');
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(cx, topY - 7, 46, 24, 0, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function drawArenaFloor(t) {
    const y = FLOOR_Y;
    const fg = ctx.createLinearGradient(0, y, 0, H);
    fg.addColorStop(0, '#172357'); fg.addColorStop(0.38, '#0c1338'); fg.addColorStop(1, '#050719');
    ctx.fillStyle = fg;
    ctx.fillRect(0, y, W, H - y);

    // perspective grid
    ctx.save();
    ctx.strokeStyle = 'rgba(100,145,255,0.11)'; ctx.lineWidth = 1.5;
    for (let i = -9; i <= 9; i++) {
      ctx.beginPath(); ctx.moveTo(W / 2 + i * 68, y + 44); ctx.lineTo(W / 2 + i * 185, H); ctx.stroke();
    }
    for (const yy of [y + 48, y + 86, y + 124]) {
      ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke();
    }
    ctx.restore();

    // center sigil
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.translate(640, y + 64);
    ctx.scale(1, 0.3);
    ctx.strokeStyle = 'rgba(255,205,90,0.2)'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(0, 0, 330, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(80,210,255,0.17)'; ctx.lineWidth = 5;
    ctx.setLineDash([26, 18]); ctx.lineDashOffset = t * 18;
    ctx.beginPath(); ctx.arc(0, 0, 255, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // top checker strip
    const cell = 22;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, y, W, cell * 2); ctx.clip();
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < Math.ceil(W / cell); c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#233f90' : '#14255a';
        ctx.fillRect(c * cell, y + r * cell, cell, cell);
      }
    }
    const sg = ctx.createLinearGradient(0, y, 0, y + cell * 2);
    sg.addColorStop(0, 'rgba(255,255,255,0.16)');
    sg.addColorStop(0.22, 'rgba(255,255,255,0)');
    sg.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = sg; ctx.fillRect(0, y, W, cell * 2);
    ctx.restore();

    // golden trim + glowing cyan edge
    ctx.fillStyle = 'rgba(255,207,90,0.72)';
    ctx.fillRect(0, y + cell * 2, W, 2);
    ctx.save();
    ctx.fillStyle = '#def7ff'; ctx.shadowColor = '#55c8ff'; ctx.shadowBlur = 18;
    ctx.fillRect(0, y - 2, W, 3);
    ctx.restore();

    // rivets on lower floor
    ctx.fillStyle = 'rgba(150,180,255,0.35)';
    for (let x = 40; x < W; x += 80) {
      ctx.beginPath(); ctx.arc(x, y + cell * 2 + 14, 2.2, 0, TAU); ctx.fill();
    }
  }

  function drawPlatform(p, i, t) {
    const h = 18;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const ug = ctx.createRadialGradient(p.x + p.w / 2, p.y + h + 16, 10, p.x + p.w / 2, p.y + h + 16, p.w * 0.56);
    ug.addColorStop(0, 'rgba(64,210,255,0.2)'); ug.addColorStop(1, 'rgba(64,210,255,0)');
    ctx.fillStyle = ug; ctx.fillRect(p.x - 50, p.y + h, p.w + 100, 80);
    ctx.restore();

    // soft shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    roundRect(ctx, p.x + 5, p.y + 11, p.w, h + 8, 10); ctx.fill();

    // slab
    const body = ctx.createLinearGradient(0, p.y, 0, p.y + h + 9);
    body.addColorStop(0, '#2e3e82'); body.addColorStop(0.38, '#151d4c'); body.addColorStop(1, '#080b24');
    roundRect(ctx, p.x, p.y, p.w, h + 8, 9);
    ctx.fillStyle = body; ctx.fill();
    ctx.strokeStyle = 'rgba(155,195,255,0.36)'; ctx.lineWidth = 2; ctx.stroke();

    // checker top
    ctx.save();
    roundRect(ctx, p.x, p.y, p.w, 11, 6); ctx.clip();
    const cw = 20;
    for (let x = p.x, n = 0; x < p.x + p.w; x += cw, n++) {
      ctx.fillStyle = n % 2 === 0 ? '#35d6ae' : '#137a86';
      ctx.fillRect(x, p.y, Math.min(cw, p.x + p.w - x), 11);
    }
    const gloss = ctx.createLinearGradient(0, p.y, 0, p.y + 11);
    gloss.addColorStop(0, 'rgba(255,255,255,0.4)'); gloss.addColorStop(0.5, 'rgba(255,255,255,0.02)'); gloss.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = gloss; ctx.fillRect(p.x, p.y, p.w, 11);
    ctx.restore();

    // rim + neon underline
    ctx.fillStyle = 'rgba(205,255,245,0.85)';
    ctx.fillRect(p.x + 9, p.y, p.w - 18, 1.5);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = 'rgba(80,220,255,0.6)'; ctx.shadowColor = '#43c6ff'; ctx.shadowBlur = 12; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x + 18, p.y + h + 5); ctx.lineTo(p.x + p.w - 18, p.y + h + 5); ctx.stroke();
    ctx.restore();

    // hover thrusters
    const pulse = 0.55 + 0.45 * Math.sin(t * 4 + i * 2.1);
    for (const lx of [p.x + 28, p.x + p.w - 28]) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const tg = ctx.createRadialGradient(lx, p.y + h + 12, 0, lx, p.y + h + 12, 20);
      tg.addColorStop(0, `rgba(125,228,255,${0.5 * pulse})`);
      tg.addColorStop(1, 'rgba(70,180,255,0)');
      ctx.fillStyle = tg;
      ctx.beginPath(); ctx.ellipse(lx, p.y + h + 12, 24, 11, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }

    // end caps
    for (const cx of [p.x + 2, p.x + p.w - 2]) {
      ctx.fillStyle = '#c7d4ff';
      ctx.beginPath(); ctx.arc(cx, p.y + 9, 3, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawBackground(t) {
    // sky
    const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    sky.addColorStop(0, '#04061e');
    sky.addColorStop(0.32, '#141046');
    sky.addColorStop(0.58, '#4a1c6d');
    sky.addColorStop(0.82, '#b83a6e');
    sky.addColorStop(1, '#ff8d5c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, FLOOR_Y + 2);

    // soft nebulas
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const n1 = ctx.createRadialGradient(220, 190, 0, 220, 190, 430);
    n1.addColorStop(0, 'rgba(48,125,255,0.22)'); n1.addColorStop(1, 'rgba(48,125,255,0)');
    ctx.fillStyle = n1; ctx.fillRect(0, 0, 700, 560);
    const n2 = ctx.createRadialGradient(1060, 230, 0, 1060, 230, 420);
    n2.addColorStop(0, 'rgba(255,60,115,0.17)'); n2.addColorStop(1, 'rgba(255,60,115,0)');
    ctx.fillStyle = n2; ctx.fillRect(620, 0, 660, 580);
    ctx.restore();

    // stars
    for (const s of STARS) {
      const a = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
      ctx.globalAlpha = a * (1 - s.y / 620);
      ctx.fillStyle = '#eaf3ff';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
      if (s.r > 1.55) {
        ctx.globalAlpha *= 0.55;
        ctx.fillRect(s.x - s.r * 3.5, s.y - 0.5, s.r * 7, 1);
        ctx.fillRect(s.x - 0.5, s.y - s.r * 3.5, 1, s.r * 7);
      }
    }
    ctx.globalAlpha = 1;

    drawEclipse(t);

    // far mountain silhouettes
    ctx.fillStyle = '#2b195d';
    ctx.beginPath();
    ctx.moveTo(-20, 548); ctx.lineTo(72, 486); ctx.lineTo(150, 514); ctx.lineTo(252, 446); ctx.lineTo(332, 508);
    ctx.lineTo(430, 462); ctx.lineTo(522, 520); ctx.lineTo(642, 474); ctx.lineTo(744, 524); ctx.lineTo(858, 458);
    ctx.lineTo(956, 514); ctx.lineTo(1068, 448); ctx.lineTo(1162, 510); ctx.lineTo(1310, 464); ctx.lineTo(1310, 640);
    ctx.lineTo(-20, 640); ctx.closePath(); ctx.fill();

    // snow-lit ridges
    ctx.fillStyle = 'rgba(255,190,160,0.16)';
    for (const [mx, my, mw] of [[252, 446, 38], [430, 462, 30], [858, 458, 34], [1068, 448, 36]]) {
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + mw, my + 24); ctx.lineTo(mx + mw * 0.18, my + 17); ctx.closePath(); ctx.fill();
    }

    // nearer ridge
    ctx.fillStyle = '#1a1040';
    ctx.beginPath();
    ctx.moveTo(-20, 578); ctx.lineTo(120, 536); ctx.lineTo(230, 566); ctx.lineTo(360, 528); ctx.lineTo(470, 566); ctx.lineTo(590, 540);
    ctx.lineTo(720, 574); ctx.lineTo(840, 538); ctx.lineTo(980, 570); ctx.lineTo(1120, 530); ctx.lineTo(1310, 566); ctx.lineTo(1310, 660);
    ctx.lineTo(-20, 660); ctx.closePath(); ctx.fill();

    // floating islands
    for (const isl of ISLANDS) drawIsland(isl, t);

    // horizon lake
    const lake = ctx.createLinearGradient(0, 528, 0, FLOOR_Y + 2);
    lake.addColorStop(0, 'rgba(126,48,118,0.75)');
    lake.addColorStop(0.35, 'rgba(52,27,94,0.86)');
    lake.addColorStop(1, '#0a0c2a');
    ctx.fillStyle = lake;
    ctx.fillRect(0, 528, W, FLOOR_Y - 528 + 2);

    // water shimmer
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 9; i++) {
      const yy = 540 + i * 7.5;
      const off = Math.sin(t * 0.35 + i * 1.3) * 90;
      ctx.fillStyle = `rgba(255,${150 + i * 6},${170 + i * 4},${0.075 - i * 0.005})`;
      ctx.beginPath();
      ctx.ellipse(640 + off + Math.sin(i * 2.3) * 210, yy, 150 - i * 8, 2, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // drifting embers
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const e of EMBERS) {
      const ey = 600 - ((e.y + t * e.sp) % 500);
      const ex = e.x + Math.sin(t * 0.6 + e.ph) * 22;
      const a = Math.sin(clamp((600 - ey) / 500, 0, 1) * Math.PI) * 0.55;
      if (a <= 0.01) continue;
      const eg = ctx.createRadialGradient(ex, ey, 0, ex, ey, e.size * 4.5);
      eg.addColorStop(0, `rgba(${e.color},${a})`); eg.addColorStop(1, `rgba(${e.color},0)`);
      ctx.fillStyle = eg;
      ctx.beginPath(); ctx.arc(ex, ey, e.size * 4.5, 0, TAU); ctx.fill();
    }
    ctx.restore();

    drawArenaFloor(t);
    drawPillar(true, t);
    drawPillar(false, t);
    for (let i = 0; i < PLATFORMS.length; i++) drawPlatform(PLATFORMS[i], i, t);
  }
