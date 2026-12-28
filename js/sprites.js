/* Sonic vs Shadow: Emerald Clash — character drawing. */
'use strict';

  // ---------------------------------------------------------------- character drawing
  const shadeCache = new Map();
  function shade(hex, factor) {
    const key = hex + factor;
    if (shadeCache.has(key)) return shadeCache.get(key);
    const n = parseInt(hex.slice(1), 16);
    const r = clamp(Math.round(((n >> 16) & 255) * factor), 0, 255);
    const g = clamp(Math.round(((n >> 8) & 255) * factor), 0, 255);
    const b = clamp(Math.round((n & 255) * factor), 0, 255);
    const val = `rgb(${r},${g},${b})`;
    shadeCache.set(key, val);
    return val;
  }

  function drawLimb(c, pts, width, color, outline) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = outline; c.lineWidth = width + 5;
    c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
    c.stroke();
    c.strokeStyle = color; c.lineWidth = width;
    c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
    c.stroke();
  }

  function drawShoe(c, cx, cy, rot, cfg, far) {
    const col = cfg.colors;
    const isShadow = cfg.id === 'shadow';
    c.save();
    c.translate(cx, cy);
    c.rotate(rot);
    if (far) c.globalAlpha *= 0.84;

    if (isShadow) {
      c.save();
      c.globalCompositeOperation = 'screen';
      const hg = c.createRadialGradient(5, 13, 0, 5, 13, 28);
      hg.addColorStop(0, 'rgba(255,64,96,0.6)');
      hg.addColorStop(1, 'rgba(255,64,96,0)');
      c.fillStyle = hg;
      c.beginPath(); c.ellipse(5, 13, 27, 9, 0, 0, TAU); c.fill();
      c.restore();
    }

    // sole
    c.fillStyle = isShadow ? '#c9cede' : '#f2f3f7';
    c.beginPath(); c.ellipse(5, 9, 19.5, 4.6, 0, 0, TAU); c.fill();
    c.strokeStyle = col.outline; c.lineWidth = 2.2; c.stroke();

    // shoe body
    const g = c.createLinearGradient(0, -13, 0, 12);
    g.addColorStop(0, shade(col.shoe, 1.0));
    g.addColorStop(0.45, col.shoe);
    g.addColorStop(1, shade(col.shoe, 0.62));
    c.beginPath();
    c.moveTo(-15, -7);
    c.quadraticCurveTo(-4, -15, 8, -10.5);
    c.quadraticCurveTo(20, -7, 29, 1);
    c.quadraticCurveTo(33.5, 7, 25, 10);
    c.lineTo(-12, 10);
    c.quadraticCurveTo(-19, 9, -18, 1);
    c.closePath();
    c.fillStyle = g; c.fill();
    c.strokeStyle = col.outline; c.lineWidth = 2.6; c.lineJoin = 'round'; c.stroke();

    if (isShadow) {
      // red stripe + gold hover ring
      c.beginPath();
      c.moveTo(1, -11); c.quadraticCurveTo(8, -2, 6, 10.2);
      c.lineTo(13, 10.2); c.quadraticCurveTo(15, -2, 9, -11.5);
      c.closePath();
      c.fillStyle = col.shoeAccent; c.fill();
      c.strokeStyle = col.outline; c.lineWidth = 1.6; c.stroke();
      c.fillStyle = '#ffd447';
      c.beginPath(); c.ellipse(23, 3, 4.5, 3, -0.2, 0, TAU); c.fill();
      c.strokeStyle = col.outline; c.lineWidth = 1.4; c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.75)';
      c.beginPath(); c.ellipse(17, -2, 8, 2.2, -0.2, 0, TAU); c.fill();
    } else {
      // white strap + gold buckle
      c.beginPath();
      c.moveTo(1, -11.5); c.quadraticCurveTo(8, -2, 6, 10.2);
      c.lineTo(14, 10.2); c.quadraticCurveTo(16, -2, 9.5, -11.5);
      c.closePath();
      c.fillStyle = col.shoeAccent; c.fill();
      c.strokeStyle = col.outline; c.lineWidth = 1.6; c.stroke();
      c.fillStyle = '#ffd447';
      c.beginPath(); c.arc(10.6, 2.5, 3.8, 0, TAU); c.fill();
      c.strokeStyle = col.outline; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.8)';
      c.beginPath(); c.ellipse(19, -3, 7, 2, -0.25, 0, TAU); c.fill();
    }

    // cuff
    c.fillStyle = col.cuff;
    roundRect(c, -24, -11, 10, 21, 4); c.fill();
    c.strokeStyle = col.outline; c.lineWidth = 2.2; c.stroke();
    c.fillStyle = isShadow ? '#ffd447' : col.shoeAccent;
    c.fillRect(-24, -2.5, 10, 3.2);
    c.strokeStyle = col.outline; c.lineWidth = 1; c.strokeRect(-24, -2.5, 10, 3.2);
    c.restore();
  }

  function drawGlove(c, x, y, rot, cfg, far) {
    const col = cfg.colors;
    const isShadow = cfg.id === 'shadow';
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    if (far) c.globalAlpha *= 0.84;

    // cuff
    c.fillStyle = isShadow ? '#232330' : col.cuff;
    roundRect(c, -15, -9.5, 10, 19, 4); c.fill();
    c.strokeStyle = col.outline; c.lineWidth = 2.2; c.stroke();
    c.fillStyle = col.cuff;
    roundRect(c, -14, -8, 6, 16, 2.5); c.fill();
    c.fillStyle = '#ffd447';
    c.fillRect(-15, -2, 11, 2.8);

    // hand
    const gg = c.createRadialGradient(4, -4, 1, 2, 1, 14);
    gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.68, col.cuff); gg.addColorStop(1, shade(col.cuff, 0.72));
    c.fillStyle = gg;
    c.beginPath(); c.ellipse(2, 0, 12, 11, 0, 0, TAU); c.fill();
    c.strokeStyle = col.outline; c.lineWidth = 2.4; c.stroke();

    // thumb + knuckle detail
    c.beginPath(); c.ellipse(1.5, -9.5, 5.2, 6, -0.3, 0, TAU); c.fill(); c.stroke();
    c.strokeStyle = shade(col.cuff, 0.62); c.lineWidth = 1.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(8, -4); c.lineTo(11, -1.5); c.moveTo(7.5, 2); c.lineTo(10.5, 4); c.stroke();
    c.restore();
  }

  function drawArm(c, shoulder, elbow, hand, handRot, color, cfg, far) {
    const col = cfg.colors;
    const end = { x: lerp(elbow.x, hand.x, 0.76), y: lerp(elbow.y, hand.y, 0.76) };
    c.save();
    if (far) c.globalAlpha *= 0.84;
    drawLimb(c, [shoulder, elbow, end], 10, color, col.outline);
    drawGlove(c, hand.x, hand.y, handRot, cfg, false);
    c.restore();
  }

  function drawQuill(c, angle, len, w, cfg, anchor, sway) {
    const col = cfg.colors;
    const isShadow = cfg.id === 'shadow';
    c.save();
    c.translate(anchor.x, anchor.y);
    c.rotate(angle + sway);
    c.beginPath();
    c.moveTo(0, -w * 0.5);
    c.bezierCurveTo(-len * 0.3, -w * 0.78, -len * 0.72, -w * 0.6, -len, -w * 0.08);
    c.bezierCurveTo(-len * 0.68, w * 0.44, -len * 0.28, w * 0.58, 0, w * 0.5);
    c.closePath();
    const g = c.createLinearGradient(0, 0, -len, 0);
    g.addColorStop(0, col.main); g.addColorStop(0.6, col.main); g.addColorStop(1, col.dark);
    c.fillStyle = g; c.fill();
    c.strokeStyle = col.outline; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke();
    if (isShadow) {
      c.strokeStyle = col.stripe; c.lineWidth = w * 0.24; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-len * 0.16, -w * 0.04);
      c.quadraticCurveTo(-len * 0.48, -w * 0.24, -len * 0.8, -w * 0.13); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(-len * 0.2, -w * 0.28); c.quadraticCurveTo(-len * 0.5, -w * 0.42, -len * 0.75, -w * 0.3); c.stroke();
    } else {
      c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 2.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-len * 0.2, -w * 0.2); c.quadraticCurveTo(-len * 0.48, -w * 0.36, -len * 0.72, -w * 0.22); c.stroke();
    }
    c.restore();
  }

  function drawEar(c, ax, ay, tx, ty, spread, cfg, innerColor) {
    const col = cfg.colors;
    c.save();
    c.beginPath();
    c.moveTo(ax - spread, ay + 4); c.lineTo(tx, ty); c.lineTo(ax + spread, ay + 4); c.closePath();
    c.fillStyle = col.main; c.fill();
    c.strokeStyle = col.outline; c.lineWidth = 2.6; c.lineJoin = 'round'; c.stroke();
    c.beginPath();
    c.moveTo(ax - spread * 0.48, ay + 2);
    c.lineTo(lerp(ax, tx, 0.72), lerp(ay + 2, ty, 0.72));
    c.lineTo(ax + spread * 0.48, ay + 2); c.closePath();
    c.fillStyle = innerColor; c.fill();
    c.restore();
  }

  function drawSpinBall(c, f, cfg, t) {
    const col = cfg.colors;
    const ang = t * 25 * (f.facing || 1);
    const r = 35;
    c.save();
    c.translate(0, -50);

    c.save();
    c.globalCompositeOperation = 'screen';
    const gg = c.createRadialGradient(0, 0, 8, 0, 0, 74);
    gg.addColorStop(0, 'rgba(95,205,255,0.6)');
    gg.addColorStop(0.55, 'rgba(40,120,255,0.26)');
    gg.addColorStop(1, 'rgba(40,120,255,0)');
    c.fillStyle = gg; c.beginPath(); c.arc(0, 0, 74, 0, TAU); c.fill();
    c.restore();

    // whirling quills
    for (let i = 0; i < 5; i++) {
      c.save();
      c.rotate(ang * 0.85 + i * TAU / 5);
      c.beginPath();
      c.moveTo(20, -10);
      c.quadraticCurveTo(44, -15 + Math.sin(t * 30 + i) * 2.5, 58 + Math.sin(t * 37 + i * 2) * 3, 0);
      c.quadraticCurveTo(43, 10, 20, 9);
      c.closePath();
      c.fillStyle = i % 2 ? col.main : col.dark; c.fill();
      c.strokeStyle = col.outline; c.lineWidth = 2.4; c.lineJoin = 'round'; c.stroke();
      c.restore();
    }

    const bg = c.createRadialGradient(11, -14, 4, 0, 0, 39);
    bg.addColorStop(0, '#d4f3ff'); bg.addColorStop(0.3, col.light); bg.addColorStop(0.67, col.main); bg.addColorStop(1, col.dark);
    c.fillStyle = bg; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.strokeStyle = col.outline; c.lineWidth = 3; c.stroke();

    // spin arcs
    c.save();
    c.globalCompositeOperation = 'screen';
    c.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      c.strokeStyle = `rgba(225,250,255,${0.58 - i * 0.08})`;
      c.lineWidth = 5.2 - i * 0.8;
      c.beginPath(); c.arc(0, 0, r - 6 - i * 4, ang + i * 1.57, ang + i * 1.57 + 1.72); c.stroke();
    }
    c.restore();

    // blurred shoe inside the ball
    c.save();
    c.rotate(-ang * 1.35);
    c.fillStyle = 'rgba(255,255,255,0.88)';
    c.beginPath(); c.ellipse(9, 3, 12, 6, 0.5, 0, TAU); c.fill();
    c.fillStyle = col.shoe;
    c.beginPath(); c.ellipse(15, 8.5, 9, 4.4, 0.6, 0, TAU); c.fill();
    c.restore();
    c.restore();
  }

  function renderFighter(c, f, t, opts = {}) {
    const cfg = f.cfg || CHARACTERS[f.charId];
    const col = cfg.colors;
    const isShadow = cfg.id === 'shadow';
    const scale = opts.scale || 0.92;
    const facing = opts.facing || f.facing || 1;
    const state = opts.state || f.state || 'idle';
    const x = f.x, y = f.y;
    const portrait = !!opts.portrait;
    const stateTimer = f.attackTimer !== undefined ? f.attackTimer : 0;

    // soft energy aura
    if (!portrait && state !== 'ko') {
      c.save();
      c.globalCompositeOperation = 'screen';
      const ax = x, ay = y - 52 * scale;
      if (state === 'special' && cfg.special === 'chaosSpear') {
        const ag = c.createRadialGradient(ax, ay, 4, ax, ay, 92 * scale);
        ag.addColorStop(0, 'rgba(255,55,95,0.36)'); ag.addColorStop(0.55, 'rgba(255,55,95,0.14)'); ag.addColorStop(1, 'rgba(255,55,95,0)');
        c.fillStyle = ag; c.beginPath(); c.arc(ax, ay, 92 * scale, 0, TAU); c.fill();
      } else if (f.specialReady) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 7 + (f.index || 0) * 2);
        const ag = c.createRadialGradient(ax, ay, 4, ax, ay, 84 * scale);
        ag.addColorStop(0, `rgba(255,220,110,${0.16 + pulse * 0.1})`);
        ag.addColorStop(0.6, `rgba(255,190,60,${0.05 + pulse * 0.05})`);
        ag.addColorStop(1, 'rgba(255,190,60,0)');
        c.fillStyle = ag; c.beginPath(); c.arc(ax, ay, 84 * scale, 0, TAU); c.fill();
      }
      c.restore();
    }

    c.save();
    c.translate(x, y);
    if (state === 'ko') {
      c.translate(0, -48);
      c.rotate(f.koAngle || 0);
      c.translate(0, 48);
    }
    c.scale(facing * scale, scale);

    if (!portrait && f.invuln > 0 && state !== 'ko' && Math.floor(t * 26) % 2 === 0) c.globalAlpha *= 0.45;

    if (state === 'special' && cfg.special === 'spinDash') {
      drawSpinBall(c, f, cfg, t);
      c.restore();
      return;
    }

    // ---- pose
    let bob = 0, lean = 0, headTilt = 0, rootX = 0;
    let nearFoot = { x: 11, y: -9, rot: 0.06 }, farFoot = { x: -11, y: -9, rot: -0.1 };
    let nearKnee = { x: 10, y: -23 }, farKnee = { x: -12, y: -22 };
    let nearHip = { x: 1, y: -37 }, farHip = { x: -4, y: -37 };
    let nearShoulder = { x: 2, y: -70 }, farShoulder = { x: -3, y: -70 };
    let nearElbow = { x: 12, y: -60 }, farElbow = { x: -13, y: -60 };
    let nearHand = { x: 13, y: -46, rot: 0.25 }, farHand = { x: -10, y: -47, rot: -0.2 };
    let xEyes = false, squint = false, mouthOpen = false, blink = false, kickActive = false;
    let handGlow = null;
    let quillWind = 0;

    if (state === 'idle' || state === 'menu') {
      bob = -Math.abs(Math.sin(t * 2.5 + (isShadow ? 1.4 : 0))) * 1.4;
      blink = ((t + (isShadow ? 1.7 : 0)) % 4.3) > 4.14;
    } else if (state === 'run') {
      const s = Math.sin(f.runPhase || 0), cs = Math.cos(f.runPhase || 0);
      bob = -Math.abs(s) * 3.2;
      lean = 0.13;
      quillWind = -0.22;
      nearFoot = { x: 2 + s * 25, y: -9 - Math.max(0, cs) * 15, rot: -s * 0.35 - (cs > 0 ? 0.25 : 0) };
      farFoot = { x: 2 - s * 25, y: -9 - Math.max(0, -cs) * 15, rot: s * 0.35 - (cs < 0 ? 0.25 : 0) };
      nearKnee = { x: 8 + s * 11, y: -24 - Math.max(0, cs) * 4 };
      farKnee = { x: -2 - s * 10, y: -24 - Math.max(0, -cs) * 4 };
      nearElbow = { x: 4 - s * 12, y: -62 }; nearHand = { x: 4 - s * 23, y: -47 - Math.max(0, -s) * 8, rot: -s * 0.4 };
      farElbow = { x: -3 + s * 12, y: -62 }; farHand = { x: -3 + s * 23, y: -48 - Math.max(0, s) * 8, rot: s * 0.4 };
    } else if (state === 'air') {
      if ((f.vy || 0) < -40) {
        nearFoot = { x: 16, y: -24, rot: -0.5 }; farFoot = { x: -10, y: -17, rot: 0.35 };
        nearKnee = { x: 13, y: -34 }; farKnee = { x: -11, y: -28 };
        nearElbow = { x: 14, y: -68 }; nearHand = { x: 13, y: -62, rot: 0.5 };
        farElbow = { x: -13, y: -64 }; farHand = { x: -16, y: -56, rot: -0.6 };
        quillWind = -0.1;
      } else {
        nearFoot = { x: 9, y: -7, rot: 0.16 }; farFoot = { x: -12, y: -15, rot: 0.4 };
        nearKnee = { x: 10, y: -25 }; farKnee = { x: -10, y: -27 };
        nearElbow = { x: 15, y: -67 }; nearHand = { x: 20, y: -75, rot: 0.55 };
        farElbow = { x: -15, y: -65 }; farHand = { x: -21, y: -72, rot: -0.6 };
      }
    } else if (state === 'hit') {
      lean = -0.2; headTilt = -0.14; mouthOpen = true; squint = true;
      nearFoot = { x: 13, y: -9, rot: 0.2 }; farFoot = { x: -15, y: -9, rot: -0.2 };
      nearKnee = { x: 12, y: -23 }; farKnee = { x: -14, y: -22 };
      nearElbow = { x: 15, y: -58 }; nearHand = { x: 22, y: -50, rot: 0.8 };
      farElbow = { x: -16, y: -62 }; farHand = { x: -24, y: -58, rot: -0.7 };
      quillWind = 0.1;
    } else if (state === 'attack') {
      const prog = 1 - clamp(stateTimer / cfg.attackDuration, 0, 1);
      if (prog < 0.2) {
        lean = -0.08; bob = -1; quillWind = 0.04;
        nearFoot = { x: 6, y: -9, rot: 0 }; farFoot = { x: -11, y: -9, rot: -0.1 };
        nearKnee = { x: 6, y: -23 }; farKnee = { x: -12, y: -22 };
        nearElbow = { x: 0, y: -63 }; nearHand = { x: -8, y: -58, rot: -0.5 };
        farElbow = { x: -14, y: -61 }; farHand = { x: -15, y: -49, rot: -0.3 };
      } else if (prog < 0.72) {
        bob = -2; lean = 0.1; rootX = 7; kickActive = true; mouthOpen = true; quillWind = 0.12;
        nearKnee = { x: 24, y: -47 }; nearFoot = { x: 46, y: -58, rot: -0.56 };
        farKnee = { x: -10, y: -23 }; farFoot = { x: -9, y: -9, rot: -0.18 };
        nearElbow = { x: -10, y: -64 }; nearHand = { x: -20, y: -58, rot: -0.5 };
        farElbow = { x: -17, y: -58 }; farHand = { x: -25, y: -48, rot: -0.2 };
      } else {
        bob = -1; lean = 0.03;
        nearFoot = { x: 15, y: -9, rot: 0.05 }; farFoot = { x: -11, y: -9, rot: -0.12 };
        nearKnee = { x: 14, y: -23 }; farKnee = { x: -11, y: -22 };
        nearElbow = { x: 8, y: -61 }; nearHand = { x: 8, y: -48, rot: 0.2 };
        farElbow = { x: -12, y: -60 }; farHand = { x: -10, y: -47, rot: -0.2 };
      }
    } else if (state === 'special' && cfg.special === 'chaosSpear') {
      const dur = f.specialDur || SPEAR_DURATION;
      const prog = 1 - clamp(stateTimer / dur, 0, 1);
      const fireProg = SPEAR_FIRE_AT / SPEAR_DURATION;
      quillWind = 0.16;
      if (prog < fireProg) {
        bob = -1; lean = -0.06; squint = true;
        nearFoot = { x: 11, y: -9, rot: 0.05 }; farFoot = { x: -13, y: -9, rot: -0.16 };
        nearKnee = { x: 11, y: -23 }; farKnee = { x: -13, y: -22 };
        nearElbow = { x: -8, y: -64 }; nearHand = { x: -18, y: -62, rot: 0.2 };
        farElbow = { x: -14, y: -60 }; farHand = { x: -22, y: -52, rot: -0.3 };
        handGlow = { x: -18, y: -62, size: 10 + 10 * (prog / fireProg) };
      } else {
        bob = -1; lean = 0.13; rootX = -4;
        const after = prog - fireProg;
        mouthOpen = after < 0.16;
        nearFoot = { x: 16, y: -9, rot: 0.05 }; farFoot = { x: -15, y: -9, rot: -0.2 };
        nearKnee = { x: 15, y: -23 }; farKnee = { x: -14, y: -22 };
        nearElbow = { x: 26, y: -68 }; nearHand = { x: 48, y: -63, rot: 0.02 };
        farElbow = { x: -12, y: -58 }; farHand = { x: -22, y: -50, rot: -0.4 };
        handGlow = { x: 48, y: -63, size: Math.max(3, 14 - after * 90) };
      }
    } else if (state === 'ko') {
      xEyes = true; mouthOpen = true; quillWind = 0.18;
      nearFoot = { x: 14, y: -16, rot: 0.5 }; farFoot = { x: -18, y: -12, rot: -0.5 };
      nearKnee = { x: 10, y: -30 }; farKnee = { x: -14, y: -27 };
      nearElbow = { x: 16, y: -74 }; nearHand = { x: 22, y: -84, rot: 0.9 };
      farElbow = { x: -16, y: -72 }; farHand = { x: -25, y: -78, rot: -0.8 };
    }

    c.translate(rootX, 0);

    // ---- legs (hips follow the upper body bob)
    const dHip = bob;
    const drawLeg = (hip, knee, foot, color, far) => {
      c.save();
      if (far) c.globalAlpha *= 0.84;
      const end = { x: lerp(knee.x, foot.x, 0.72), y: lerp(knee.y, foot.y, 0.72) };
      drawLimb(c, [{ x: hip.x, y: hip.y + dHip }, knee, end], 11, color, col.outline);
      drawShoe(c, foot.x, foot.y, foot.rot, cfg, far);
      c.restore();
    };
    drawLeg(farHip, farKnee, farFoot, col.dark, true);
    drawLeg(nearHip, nearKnee, nearFoot, col.main, false);

    // ---- upper body group
    c.save();
    c.translate(0, bob);
    if (lean) c.rotate(lean * 0.55);

    // far arm
    drawArm(c, farShoulder, farElbow, farHand, farHand.rot, col.dark, cfg, true);

    // torso
    const tg = c.createRadialGradient(-7, -68, 3, 0, -55, 36);
    tg.addColorStop(0, col.light); tg.addColorStop(0.38, col.main); tg.addColorStop(1, col.dark);
    c.fillStyle = tg;
    c.beginPath(); c.ellipse(0, -56, 22, 27, -0.05, 0, TAU); c.fill();
    c.strokeStyle = col.outline; c.lineWidth = 2.8; c.stroke();

    // belly
    const bg = c.createLinearGradient(0, -67, 12, -34);
    bg.addColorStop(0, col.skin); bg.addColorStop(1, col.skinShade);
    c.fillStyle = bg;
    c.beginPath(); c.ellipse(8.5, -51, 13.5, 17, -0.12, 0, TAU); c.fill();
    c.strokeStyle = col.outline; c.lineWidth = 2.1; c.stroke();

    // Shadow's white chest tuft
    if (isShadow) {
      c.beginPath();
      c.moveTo(4, -76); c.lineTo(17, -72); c.lineTo(12, -65); c.lineTo(23, -60);
      c.lineTo(13, -55); c.lineTo(19, -46); c.lineTo(7, -51); c.lineTo(1, -61);
      c.closePath();
      c.fillStyle = col.chest; c.fill();
      c.strokeStyle = col.outline; c.lineWidth = 2.2; c.lineJoin = 'round'; c.stroke();
    }

    // quills
    const quillAnchor = { x: -9, y: -101 };
    const sway = Math.sin(t * 2.3 + (isShadow ? 1.2 : 0)) * 0.022;
    const quills = isShadow
      ? [[0.98, 52, 19], [0.66, 62, 22], [0.34, 58, 21], [0.04, 46, 18]]
      : [[0.52, 50, 21], [0.2, 58, 23], [-0.14, 56, 22], [-0.48, 42, 18]];
    for (const [a, len, w] of quills) drawQuill(c, a + quillWind, len + (quillWind ? 4 : 0), w, cfg, quillAnchor, sway);

    // ears behind the head
    if (isShadow) {
      drawEar(c, -5, -117, -17, -145, 9.5, cfg, col.stripe);
      drawEar(c, 22, -120, 27, -149, 9.5, cfg, col.stripe);
    } else {
      drawEar(c, -5, -115, -13, -138, 9, cfg, col.skin);
      drawEar(c, 22, -118, 27, -143, 9, cfg, col.skin);
    }

    // head (tilts slightly in hit/lean poses)
    c.save();
    c.translate(8, -97);
    if (headTilt) c.rotate(headTilt);
    c.translate(-8, 97);
    const hg = c.createRadialGradient(-3, -113, 3, 8, -97, 42);
    hg.addColorStop(0, col.light); hg.addColorStop(0.35, col.main); hg.addColorStop(1, col.dark);
    c.fillStyle = hg;
    c.beginPath(); c.ellipse(8, -97, 29.5, 27.5, -0.05, 0, TAU); c.fill();
    c.strokeStyle = col.outline; c.lineWidth = 2.8; c.stroke();

    if (isShadow) {
      // red head marking
      c.beginPath();
      c.moveTo(0, -117); c.quadraticCurveTo(10, -115, 16, -105);
      c.quadraticCurveTo(8, -108, -1, -108); c.closePath();
      c.fillStyle = col.stripe; c.fill();
      c.strokeStyle = col.outline; c.lineWidth = 1.4; c.stroke();
    }

    // muzzle
    const mg = c.createRadialGradient(26, -93, 2, 29, -88, 23);
    mg.addColorStop(0, '#ffe3bd'); mg.addColorStop(0.55, col.skin); mg.addColorStop(1, col.skinShade);
    c.fillStyle = mg;
    c.beginPath(); c.ellipse(29, -88.5, 17.5, 12.5, 0.07, 0, TAU); c.fill();
    c.strokeStyle = col.outline; c.lineWidth = 2.1; c.stroke();

    // mouth
    if (mouthOpen) {
      c.fillStyle = '#3c0d1b';
      c.beginPath(); c.ellipse(34.5, -81.5, 6.2, 4.2, 0.08, 0, TAU); c.fill();
      c.strokeStyle = col.outline; c.lineWidth = 1.8; c.stroke();
      c.fillStyle = '#f2f3fa';
      c.beginPath(); c.ellipse(34, -84.1, 4.5, 1.4, 0.08, 0, TAU); c.fill();
    } else {
      c.strokeStyle = col.outline; c.lineWidth = 2.1; c.lineCap = 'round';
      c.beginPath(); c.moveTo(27.5, -82.5); c.quadraticCurveTo(34, -77.8, 42.5, -84.2); c.stroke();
    }

    // nose
    c.fillStyle = '#0e1120';
    c.beginPath(); c.ellipse(45.5, -94, 6, 4.2, -0.22, 0, TAU); c.fill();
    c.strokeStyle = col.outline; c.lineWidth = 1.4; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.72)';
    c.beginPath(); c.arc(44, -95.4, 1.5, 0, TAU); c.fill();

    // eyes
    if (xEyes) {
      for (const ex of [20, 35.5]) {
        c.fillStyle = '#fff'; c.strokeStyle = col.outline; c.lineWidth = 1.8;
        c.beginPath(); c.arc(ex, -102, 6.3, 0, TAU); c.fill(); c.stroke();
        c.strokeStyle = col.outline; c.lineWidth = 2.8; c.lineCap = 'round';
        c.beginPath(); c.moveTo(ex - 3.4, -105.4); c.lineTo(ex + 3.4, -98.6); c.moveTo(ex + 3.4, -105.4); c.lineTo(ex - 3.4, -98.6); c.stroke();
      }
    } else if (squint) {
      c.strokeStyle = col.outline; c.lineWidth = 3.2; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(22, -108); c.lineTo(14.5, -101.5); c.lineTo(22, -95.5);
      c.moveTo(33.5, -107); c.lineTo(40.5, -101); c.lineTo(33.5, -95); c.stroke();
    } else if (blink) {
      c.strokeStyle = col.outline; c.lineWidth = 2.6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(13.5, -101); c.quadraticCurveTo(20, -96.5, 26.5, -101);
      c.moveTo(30.5, -101); c.quadraticCurveTo(36, -97, 42, -101.5); c.stroke();
    } else {
      const eyeR = isShadow ? 0.93 : 1;
      // whites
      c.fillStyle = '#fff'; c.strokeStyle = col.outline; c.lineWidth = 2.1;
      c.beginPath(); c.ellipse(20, -102, 9.5 * eyeR, 11.5 * (isShadow ? 0.96 : 1), isShadow ? -0.18 : -0.1, 0, TAU); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(33.5, -101.5, 9 * eyeR, 11 * (isShadow ? 0.96 : 1), isShadow ? -0.08 : -0.04, 0, TAU); c.fill(); c.stroke();
      // irises
      const ig = c.createLinearGradient(0, -108, 0, -94);
      ig.addColorStop(0, col.eye); ig.addColorStop(1, col.eyeDark);
      c.fillStyle = ig;
      c.beginPath(); c.ellipse(23.5, -101.2, 4.4, 7.3, 0, 0, TAU); c.fill();
      c.strokeStyle = col.outline; c.lineWidth = 1.2; c.stroke();
      c.beginPath(); c.ellipse(36, -101, 3.9, 6.7, 0, 0, TAU); c.fill(); c.stroke();
      // pupils
      c.fillStyle = '#04060c';
      c.beginPath(); c.ellipse(24, -101.2, 1.9, 4.8, 0, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(36.4, -101, 1.7, 4.3, 0, 0, TAU); c.fill();
      // glints
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(22.2, -104.4, 1.9, 0, TAU); c.fill();
      c.beginPath(); c.arc(34.8, -103.8, 1.6, 0, TAU); c.fill();
      // brows
      c.strokeStyle = col.outline; c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath();
      if (isShadow) { c.moveTo(10.5, -114); c.lineTo(26, -108.5); c.moveTo(31, -108.5); c.lineTo(43.5, -113); }
      else { c.moveTo(11, -113); c.lineTo(26, -109.5); c.moveTo(30.5, -110); c.lineTo(42, -112.5); }
      c.stroke();
    }
    c.restore(); // head tilt

    // near arm
    drawArm(c, nearShoulder, nearElbow, nearHand, nearHand.rot, col.main, cfg, false);

    // charged Chaos energy in Shadow's palm
    if (handGlow) {
      const hs = handGlow.size;
      c.save();
      c.globalCompositeOperation = 'screen';
      const og = c.createRadialGradient(handGlow.x, handGlow.y, 0, handGlow.x, handGlow.y, hs * 3.4);
      og.addColorStop(0, 'rgba(255,245,220,0.95)');
      og.addColorStop(0.28, 'rgba(255,85,110,0.85)');
      og.addColorStop(0.62, 'rgba(255,40,80,0.32)');
      og.addColorStop(1, 'rgba(255,40,80,0)');
      c.fillStyle = og; c.beginPath(); c.arc(handGlow.x, handGlow.y, hs * 3.4, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,230,200,0.85)'; c.lineWidth = 2; c.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const a = t * 9 + i * TAU / 4;
        c.beginPath(); c.moveTo(handGlow.x + Math.cos(a) * hs * 0.7, handGlow.y + Math.sin(a) * hs * 0.7);
        c.lineTo(handGlow.x + Math.cos(a) * hs * 1.9, handGlow.y + Math.sin(a) * hs * 1.9); c.stroke();
      }
      c.restore();
    }

    c.restore(); // upper body
    c.restore(); // root
  }
