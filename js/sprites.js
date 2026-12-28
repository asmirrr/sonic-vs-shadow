/* Sonic vs Shadow: Emerald Clash — character sprites.
   Fighter sprite art by the Mod.Gen Project Team (fan use; see README). */
'use strict';

  // ---------------------------------------------------------------- sprite sheets
  // Frame = [sx, sy, sw, sh, anchorX, anchorY], measured in sheet pixels.
  const SPRITE_SCALE = 2.4;
  const SPRITE_FRAMES = {
    sonic: {
      idle: [[1,1,28,40,16,40],[30,1,30,39,17,39]],
      run: [[61,1,25,40,16,40],[87,1,30,39,15,39],[118,1,31,38,10,38],[150,1,30,39,18,39],[181,1,25,40,17,40],[207,1,30,39,17,39],[1,42,32,38,11,38],[34,42,30,39,19,39]],
      jump: [[65,42,36,46,16,46],[102,42,36,47,16,47]],
      attack: [[139,42,30,39,17,39],[170,42,43,37,15,37],[214,42,34,39,14,39]],
      special: [[1,90,54,44,26,44],[56,90,36,33,18,33],[93,90,38,32,18,32],[132,90,36,35,18,35]],
      hit: [[169,90,38,42,18,42]],
      ko: [[208,90,38,42,18,42]]
    },
    shadow: {
      idle: [[1,1,33,36,18,36],[35,1,30,38,15,38]],
      run: [[66,1,28,37,16,37],[95,1,28,39,15,39],[124,1,33,38,16,38],[1,41,34,38,20,38],[36,41,28,38,15,38],[65,41,26,38,15,38],[92,41,32,38,16,38],[125,41,32,38,21,38]],
      jump: [[1,80,36,43,12,43],[38,80,36,45,19,45]],
      attack: [[75,80,29,37,13,37],[105,80,40,38,16,38],[1,126,39,38,20,38]],
      special: [[41,126,49,38,22,38],[91,126,43,38,15,38],[1,165,42,38,15,38],[44,165,36,36,18,36]],
      hit: [[81,165,36,45,19,45]],
      ko: [[118,165,39,23,19,23]]
    }
  };

  const SPRITES = { img: { sonic: new Image(), shadow: new Image() }, ready: false, failed: false, loaded: 0 };
  function spriteSheetLoaded() {
    SPRITES.loaded++;
    if (SPRITES.loaded < 2) return;
    SPRITES.ready = true;
    if (typeof refreshPortraits === 'function') refreshPortraits();
  }
  for (const id of ['sonic', 'shadow']) {
    const img = SPRITES.img[id];
    img.onload = spriteSheetLoaded;
    img.onerror = () => { SPRITES.failed = true; };
    img.src = `assets/${id}.png`;
  }

  function spriteFrame(cfg, anim, idx) {
    const seq = SPRITE_FRAMES[cfg.id] || SPRITE_FRAMES.sonic;
    const list = seq[anim] || seq.idle;
    return list[((idx % list.length) + list.length) % list.length];
  }

  function pickFighterFrame(cfg, f, t, state, opts) {
    const isShadow = cfg.id === 'shadow';
    let anim = 'idle', idx = 0, tilt = 0;

    if (state === 'run') {
      anim = 'run';
      idx = Math.floor(((f.runPhase || 0) / TAU) * 8);
    } else if (state === 'air') {
      anim = 'jump';
      idx = (f.vy || 0) < -70 ? 0 : 1;
    } else if (state === 'attack') {
      anim = 'attack';
      const prog = 1 - clamp(f.attackTimer / (f.attackDur || cfg.attackDuration), 0, 1);
      idx = prog < 0.2 ? 0 : prog < 0.72 ? 1 : 2;
    } else if (state === 'hit') {
      anim = 'hit';
      if (isShadow) tilt = -(f.facing || 1) * 0.22;
    } else if (state === 'special' && cfg.special === 'spinDash') {
      anim = 'special';
      idx = Math.floor(t * 28);
    } else if (state === 'special') {
      anim = 'special';
      const dur = f.specialDur || SPEAR_DURATION;
      const prog = 1 - clamp((f.specialTimer !== undefined ? f.specialTimer : 0) / dur, 0, 1);
      const fire = SPEAR_FIRE_AT / SPEAR_DURATION;
      if (prog < fire * 0.5) idx = 0;
      else if (prog < fire) idx = 1;
      else if (prog < fire + 0.34) idx = 2;
      else idx = 3;
    } else if (state === 'ko') {
      anim = 'ko';
      if (!isShadow) tilt = clamp(f.koAngle || 0, -0.85, 0.85);
    } else {
      // idle or menu
      anim = 'idle';
      idx = opts.portrait ? 0 : Math.floor(t * 2.2 + (f.index || 0) * 0.37);
    }
    return { anim, idx, tilt };
  }

  // ---------------------------------------------------------------- character drawing
  function renderFighter(c, f, t, opts = {}) {
    const cfg = f.cfg || CHARACTERS[f.charId];
    const scale = opts.scale || SPRITE_SCALE;
    const facing = opts.facing || f.facing || 1;
    const state = opts.state || f.state || 'idle';
    const x = f.x, y = f.y;
    const portrait = !!opts.portrait;

    // soft energy aura
    if (!portrait && state !== 'ko') {
      c.save();
      c.globalCompositeOperation = 'screen';
      const ax = x, ay = y - 50 * scale;
      if (state === 'special' && cfg.special === 'chaosSpear') {
        const ag = c.createRadialGradient(ax, ay, 4, ax, ay, 74 * scale);
        ag.addColorStop(0, 'rgba(255,55,95,0.36)'); ag.addColorStop(0.55, 'rgba(255,55,95,0.14)'); ag.addColorStop(1, 'rgba(255,55,95,0)');
        c.fillStyle = ag; c.beginPath(); c.arc(ax, ay, 74 * scale, 0, TAU); c.fill();
      } else if (f.specialReady) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 7 + (f.index || 0) * 2);
        const ag = c.createRadialGradient(ax, ay, 4, ax, ay, 64 * scale);
        ag.addColorStop(0, `rgba(255,220,110,${0.16 + pulse * 0.1})`);
        ag.addColorStop(0.6, `rgba(255,190,60,${0.05 + pulse * 0.05})`);
        ag.addColorStop(1, 'rgba(255,190,60,0)');
        c.fillStyle = ag; c.beginPath(); c.arc(ax, ay, 64 * scale, 0, TAU); c.fill();
      }
      c.restore();
    }

    if (!SPRITES.ready) return;

    const { anim, idx, tilt } = pickFighterFrame(cfg, f, t, state, opts);
    const fr = spriteFrame(cfg, anim, idx);
    const sheet = SPRITES.img[cfg.id] || SPRITES.img.sonic;

    c.save();
    c.translate(x, y);
    if (!portrait && f.invuln > 0 && state !== 'ko' && Math.floor(t * 26) % 2 === 0) c.globalAlpha *= 0.45;
    if (tilt) c.rotate(tilt);
    c.scale(facing * scale, scale);
    c.imageSmoothingEnabled = false;
    c.drawImage(sheet, fr[0], fr[1], fr[2], fr[3], -fr[4], -fr[5], fr[2], fr[3]);
    c.restore();
  }
