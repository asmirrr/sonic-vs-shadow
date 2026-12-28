/* Sonic vs Shadow: Emerald Clash — fighter entity, input maps, particles and pickups. */
'use strict';

  // ---------------------------------------------------------------- fighter
  class Fighter {
    constructor(charId, index, isCPU, x, facing) {
      this.charId = charId;
      this.cfg = CHARACTERS[charId];
      this.index = index;
      this.isCPU = isCPU;
      this.roundsWon = 0;
      this.stats = { hits: 0, specials: 0, ringsCollected: 0 };
      this.resetForRound(x, facing);
    }

    get specialReady() { return this.meter >= this.cfg.specialCost; }

    get body() { return { x: this.x - HALF_W, y: this.y - 100, w: HALF_W * 2, h: 100 }; }

    makeAI() {
      return {
        react: rand(0.1, 0.28), retreatTimer: 0, retreatDir: 0, jumpCooldown: 0,
        mistake: 0, mistakeTimer: 0, attackGap: 0, opening: DIFFICULTY[game.difficulty].opening
      };
    }

    resetForRound(x, facing) {
      this.x = x; this.y = FLOOR_Y; this.prevY = FLOOR_Y; this.vx = 0; this.vy = 0; this.facing = facing;
      this.onGround = true; this.platform = null; this.airJumps = this.cfg.airJumps; this.dropTimer = 0;
      this.rings = START_RINGS; this.meter = 0;
      this.state = 'idle'; this.animTime = rand(0, 3); this.runPhase = 0; this.dustTimer = 0;
      this.attackTimer = 0; this.attackDur = this.cfg.attackDuration; this.attackCooldown = 0; this.attackHit = false;
      this.specialTimer = 0; this.specialDur = SPIN_DURATION; this.specialCooldown = 0; this.specialFired = false; this.specialHit = false;
      this.invuln = 0; this.hitstun = 0; this.hitFlash = 0;
      this.koAngle = 0; this.koVr = 0; this.koBounced = 0;
      this.trail = []; this.trailTimer = 0;
      this.speedFactor = 1;
      this.ai = this.makeAI();
    }
  }

  // ---------------------------------------------------------------- input
  const keys = new Set();
  const pressed = new Set();
  const ZERO_INPUT = Object.freeze({ left: false, right: false, up: false, down: false, jump: false, attack: false, special: false, drop: false });

  function humanInput(index) {
    const id = index === 0
      ? ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG']
      : ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyK', 'KeyL'];
    const jump = pressed.has(id[2]);
    return {
      left: keys.has(id[0]), right: keys.has(id[1]), up: jump, down: keys.has(id[3]),
      jump, attack: pressed.has(id[4]), special: pressed.has(id[5]), drop: pressed.has(id[3])
    };
  }

  function controlsEnabled() {
    return game.scene === 'battle' && !game.paused &&
      (game.phase === 'fight' || (game.phase === 'intro' && game.phaseTimer < 1.05));
  }

  function clearKeys() {
    keys.clear();
    pressed.clear();
    document.querySelectorAll('.touch-btn.pressed').forEach((b) => b.classList.remove('pressed'));
  }

  // ---------------------------------------------------------------- announcements
  function showAnnounce(main, sub, tone, duration = 1100) {
    clearTimeout(announceTimeout);
    announceEl.className = 'announce';
    announceMain.textContent = main;
    announceSub.textContent = sub || '';
    if (duration <= 0) return;
    void announceEl.offsetWidth;
    announceEl.classList.add('show');
    if (tone) announceEl.classList.add(tone);
    announceTimeout = setTimeout(() => announceEl.classList.remove('show'), duration);
  }

  // ---------------------------------------------------------------- particles
  function addParticle(o) {
    if (game.particles.length > 420) game.particles.shift();
    const life = o.life === undefined ? 0.5 : o.life;
    game.particles.push(Object.assign({
      x: 0, y: 0, vx: 0, vy: 0, life, maxLife: life, size: 3, color: '#fff',
      gravity: 0, drag: 1, shape: 'spark', rot: 0, vr: 0, len: 12, bounce: false, floor: FLOOR_Y
    }, o, { life, maxLife: life }));
  }

  function burstSparks(x, y, color, count = 10, power = 430, dir = 0) {
    for (let i = 0; i < count; i++) {
      const a = dir ? dir + rand(-0.85, 0.85) : rand(0, TAU);
      const sp = rand(power * 0.3, power);
      addParticle({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50,
        life: rand(0.2, 0.46), size: rand(2, 3.8), len: rand(8, 22), color,
        shape: 'spark', gravity: 560, drag: 0.94
      });
    }
  }

  function burstGlow(x, y, color, count = 8, power = 280) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU);
      const sp = rand(power * 0.25, power);
      addParticle({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: rand(0.28, 0.6), size: rand(7, 17), color, shape: 'glow', gravity: 0, drag: 0.9
      });
    }
  }

  function burstShards(x, y, color, count = 10, power = 440) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU);
      const sp = rand(power * 0.35, power);
      addParticle({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 140,
        life: rand(0.35, 0.7), size: rand(3, 6.5), color, shape: 'shard',
        gravity: 950, drag: 0.97, rot: rand(0, TAU), vr: rand(-12, 12), bounce: true, floor: FLOOR_Y - 2
      });
    }
  }

  function ringShards(x, y, count = 8) {
    for (let i = 0; i < count; i++) {
      const a = rand(-Math.PI, 0);
      const sp = rand(180, 520);
      addParticle({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 160,
        life: rand(0.6, 1.0), size: rand(11, 16), color: '#ffd447', shape: 'ring',
        gravity: 1100, drag: 0.985, rot: rand(0, TAU), vr: rand(-10, 10), bounce: true, floor: FLOOR_Y - 14
      });
    }
  }

  function dustPuff(x, y, count = 5, dir = 0) {
    for (let i = 0; i < count; i++) {
      addParticle({
        x: x + rand(-10, 10), y: y - rand(2, 8),
        vx: dir * rand(40, 150) + rand(-60, 60), vy: -rand(20, 90),
        life: rand(0.3, 0.55), size: rand(6, 13), color: '#b8c7ef', shape: 'dust',
        gravity: -25, drag: 0.92
      });
    }
  }

  function starBurst(x, y, color, count = 6, power = 220) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + rand(-0.3, 0.3);
      const sp = rand(power * 0.4, power);
      addParticle({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: rand(0.3, 0.5), size: rand(7, 13), color, shape: 'star',
        gravity: 0, drag: 0.9, rot: rand(0, TAU), vr: rand(-7, 7)
      });
    }
  }

  // ---------------------------------------------------------------- pickups
  function ringY(p, t) { return p.floating ? p.y + Math.sin(t * 2.6 + p.bob) * 6 : p.y; }

  function spawnScatterRing(x, y, dirBias = 0) {
    game.pickups.push({
      floating: false, x: x + rand(-8, 8), y: y + rand(-8, 8),
      vx: (dirBias || (Math.random() < 0.5 ? -1 : 1)) * rand(60, 210) + rand(-110, 110),
      vy: rand(-590, -350), radius: 14, age: 0, ttl: 7.5, rot: rand(0, TAU), spin: rand(5, 10)
    });
  }

  function spawnFloatingRing() {
    const spots = [
      { x: 300, y: PLATFORMS[0].y - 42 }, { x: 980, y: PLATFORMS[1].y - 42 }, { x: 640, y: PLATFORMS[2].y - 42 },
      { x: 180, y: FLOOR_Y - 48 }, { x: 360, y: FLOOR_Y - 48 }, { x: 520, y: FLOOR_Y - 48 },
      { x: 760, y: FLOOR_Y - 48 }, { x: 920, y: FLOOR_Y - 48 }, { x: 1100, y: FLOOR_Y - 48 }
    ];
    for (let i = spots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [spots[i], spots[j]] = [spots[j], spots[i]];
    }
    for (const s of spots) {
      let ok = true;
      for (const p of game.pickups) {
        if (!p.floating) continue;
        if (Math.abs(p.x - s.x) < 86 && Math.abs(p.y - s.y) < 90) { ok = false; break; }
      }
      if (!ok) continue;
      for (const f of game.fighters) {
        if (Math.abs(f.x - s.x) < 64 && Math.abs((f.y - 50) - s.y) < 70) { ok = false; break; }
      }
      if (!ok) continue;
      game.pickups.push({ floating: true, x: s.x, y: s.y, vx: 0, vy: 0, radius: 15, age: 0, ttl: Infinity, bob: rand(0, TAU), rot: rand(0, TAU), spin: 4.5 });
      starBurst(s.x, s.y, '#ffe27a', 5, 150);
      burstGlow(s.x, s.y, '#ffcf3f', 4, 90);
      return true;
    }
    return false;
  }
