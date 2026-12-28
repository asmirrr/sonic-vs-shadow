/* Sonic vs Shadow: Emerald Clash — moves, hits, knockouts and battle update. */
'use strict';

  // ---------------------------------------------------------------- combat
  function otherFighter(f) {
    return game.fighters[1 - f.index] || null;
  }

  function doJump(f) {
    const grounded = f.onGround;
    if (!grounded && f.airJumps <= 0) return;
    f.vy = -f.cfg.jump * (grounded ? 1 : 0.93);
    f.onGround = false;
    f.platform = null;
    f.state = 'air';
    if (!grounded) {
      f.airJumps--;
      starBurst(f.x, f.y - 30, '#cfe9ff', 5, 180);
      dustPuff(f.x, f.y - 30, 4, 0);
      GameAudio.sfx.airJump();
    } else {
      dustPuff(f.x, f.y, 5, 0);
      GameAudio.sfx.jump(f.charId);
    }
  }

  function doDrop(f) {
    f.dropTimer = 0.24;
    f.y += 8;
    f.onGround = false;
    f.platform = null;
    f.vy = 50;
    f.state = 'air';
    dustPuff(f.x, f.y - 6, 4, 0);
  }

  function startAttack(f) {
    const opp = otherFighter(f);
    if (opp && Math.abs(opp.x - f.x) < 185 && Math.abs(opp.y - f.y) < 125) {
      f.facing = opp.x >= f.x ? 1 : -1;
    }
    f.state = 'attack';
    f.attackDur = f.cfg.attackDuration;
    f.attackTimer = f.attackDur;
    f.attackCooldown = f.cfg.attackCooldown;
    f.attackHit = false;
    f.trail = [];
    if (f.onGround) f.vx = f.facing * 195;
    else f.vx += f.facing * 55;
    GameAudio.sfx.attack(f.charId);
    dustPuff(f.x - f.facing * 14, f.y, 3, -f.facing);
  }

  function startSpecial(f) {
    const opp = otherFighter(f);
    f.meter = Math.max(0, f.meter - f.cfg.specialCost);
    f.state = 'special';
    f.attackTimer = 0; f.attackHit = true;
    f.specialFired = false; f.specialHit = false;
    f.stats.specials++;
    if (f.cfg.special === 'spinDash') {
      if (opp && Math.abs(opp.x - f.x) < 430 && Math.abs(opp.y - f.y) < 135) f.facing = opp.x >= f.x ? 1 : -1;
      f.specialDur = SPIN_DURATION;
      f.specialTimer = SPIN_DURATION;
      f.vx = f.facing * SPIN_SPEED;
      f.vy = 0;
      f.onGround = false;
      f.platform = null;
      f.dropTimer = 0;
      f.trail = [];
      f.trailTimer = 0;
      burstGlow(f.x, f.y - 50, '#7ad8ff', 9, 280);
      burstSparks(f.x, f.y - 45, '#d2f4ff', 9, 360, f.facing > 0 ? Math.PI : 0);
      dustPuff(f.x, f.y, 5, -f.facing);
      GameAudio.sfx.dash();
      game.shake = Math.max(game.shake, 5);
    } else {
      if (opp && Math.abs(opp.x - f.x) < 760 && Math.abs(opp.y - f.y) < 210) f.facing = opp.x >= f.x ? 1 : -1;
      f.specialDur = SPEAR_DURATION;
      f.specialTimer = SPEAR_DURATION;
      if (f.onGround) f.vx = 0;
      f.trail = [];
      burstGlow(f.x - f.facing * 16, f.y - 60, '#ff5570', 7, 190);
      GameAudio.sfx.charge();
    }
    updateHud();
  }

  function fireSpear(f) {
    f.specialFired = true;
    const dir = f.facing;
    const ox = f.x + dir * 58, oy = f.y - 58;
    game.projectiles.push({ type: 'spear', owner: f, x: ox, y: oy, vx: dir * 1090, vy: 0, radius: 15, age: 0, life: 1.35 });
    burstSparks(ox, oy, '#ff6b84', 12, 440, dir > 0 ? 0 : Math.PI);
    burstGlow(ox, oy, '#ff3d61', 8, 240);
    GameAudio.sfx.spear();
    game.shake = Math.max(game.shake, 6);
    game.flash = Math.max(game.flash, 0.1);
    game.flashColor = '255,100,125';
  }

  function koFighter(victim, attacker, dir, opts, cx, cy) {
    victim.rings = 0;
    victim.state = 'ko';
    victim.hitstun = 0;
    victim.invuln = 0;
    victim.koAngle = 0;
    victim.koVr = dir * 7.8;
    victim.koBounced = 0;
    victim.vx = dir * 1080;
    victim.vy = -840;
    victim.onGround = false;
    victim.platform = null;
    victim.attackTimer = 0;
    victim.specialTimer = 0;
    attacker.roundsWon++;
    game.phase = 'ko';
    game.phaseTimer = 2.25;
    game.slowmo = 0.55;
    game.freeze = 0.11;
    game.shake = 26;
    game.flash = 0.55;
    game.flashColor = '255,255,255';
    ringShards(cx, cy, 14);
    burstGlow(cx, cy, attacker.cfg.colors.glow, 12, 420);
    burstShards(cx, cy, victim.cfg.colors.glow, 14, 620);
    starBurst(cx, cy, '#ffe27a', 10, 440);
    game.effects.push({ type: 'shock', x: cx, y: cy, age: 0, life: 0.55, color: victim.cfg.colors.glow, maxR: 270 });
    game.effects.push({ type: 'impact', x: cx, y: cy, age: 0, life: 0.3, color: '#ffffff', size: 140 });
    GameAudio.sfx.ko();
    const matchPoint = attacker.roundsWon >= ROUNDS_TO_WIN;
    showAnnounce('K.O.', matchPoint ? `${attacker.cfg.name} WINS THE MATCH` : `${attacker.cfg.name} TAKES ROUND ${game.round}`, 'ko', 1800);
  }

  function hitFighter(victim, attacker, opts) {
    if (game.phase !== 'fight' || victim.state === 'ko' || victim.invuln > 0) return false;
    const dmg = opts.damage || 1;
    const dir = opts.dir || (victim.x >= attacker.x ? 1 : -1);
    const heavy = dmg >= 2 || !!opts.heavy;
    const cx = clamp(opts.hx !== undefined ? opts.hx : (attacker.x + victim.x) / 2, WALL_L, WALL_R);
    const cy = clamp(opts.hy !== undefined ? opts.hy : victim.y - 60, 80, FLOOR_Y - 10);
    const accent = opts.spark || attacker.cfg.colors.glow;

    attacker.meter = clamp(attacker.meter + (heavy ? 16 : 12), 0, 100);
    victim.meter = clamp(victim.meter + 7, 0, 100);
    attacker.stats.hits++;
    victim.rings = Math.max(0, victim.rings - dmg);
    victim.hitFlash = 0.12;

    // feedback
    burstSparks(cx, cy, accent, heavy ? 18 : 11, heavy ? 560 : 430, 0);
    burstSparks(cx, cy, '#fff3b0', heavy ? 9 : 5, heavy ? 460 : 350, 0);
    burstGlow(cx, cy, '#ffffff', heavy ? 6 : 4, 190);
    starBurst(cx, cy, '#fff3b0', heavy ? 8 : 4, 300);
    burstShards(cx, cy, heavy ? accent : '#ffffff', heavy ? 10 : 5, 470);
    game.effects.push({ type: 'impact', x: cx, y: cy, age: 0, life: heavy ? 0.27 : 0.19, color: accent, size: heavy ? 96 : 64 });
    game.shake = Math.max(game.shake, heavy ? 16 : 9);
    game.flash = Math.max(game.flash, heavy ? 0.22 : 0.08);
    game.flashColor = heavy ? '255,255,255' : (attacker.cfg.id === 'sonic' ? '110,205,255' : '255,120,140');
    game.freeze = Math.max(game.freeze, heavy ? 0.085 : 0.055);
    GameAudio.sfx.hit(heavy);

    // knockback
    victim.state = 'hit';
    victim.hitstun = heavy ? 0.3 : 0.22;
    victim.attackTimer = 0;
    victim.specialTimer = 0;
    victim.attackHit = true;
    victim.specialHit = true;
    victim.specialFired = true;
    victim.onGround = false;
    victim.platform = null;
    victim.dropTimer = 0;
    victim.vx = dir * (opts.knock || attacker.cfg.attackKnock) / victim.cfg.weight;
    victim.vy = -(opts.lift || attacker.cfg.attackLift);
    victim.trail = [];

    if (victim.rings <= 0) {
      koFighter(victim, attacker, dir, opts, cx, cy);
      updateHud();
      return true;
    }

    victim.invuln = 0.85;
    for (let i = 0; i < dmg; i++) spawnScatterRing(victim.x, victim.y - 58, dir);
    updateHud();
    return true;
  }

  function separateFighters(a, b) {
    if (a.state === 'ko' || b.state === 'ko') return;
    if (a.state === 'special' && a.cfg.special === 'spinDash') return;
    if (b.state === 'special' && b.cfg.special === 'spinDash') return;
    const dx = b.x - a.x;
    const dy = (b.y - 50) - (a.y - 50);
    if (Math.abs(dy) < 76 && Math.abs(dx) < 42) {
      const dir = dx === 0 ? (a.facing || 1) : Math.sign(dx);
      const push = (42 - Math.abs(dx)) / 2;
      a.x = clamp(a.x - dir * push, WALL_L + HALF_W, WALL_R - HALF_W);
      b.x = clamp(b.x + dir * push, WALL_L + HALF_W, WALL_R - HALF_W);
    }
  }

  function updateKO(f, dt) {
    f.vy = Math.min(MAX_FALL, f.vy + GRAVITY * 0.82 * dt);
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.koAngle += f.koVr * dt;
    if (f.x < WALL_L + HALF_W) { f.x = WALL_L + HALF_W; if (f.vx < 0) { f.vx *= -0.5; f.koVr *= -0.5; } }
    if (f.x > WALL_R - HALF_W) { f.x = WALL_R - HALF_W; if (f.vx > 0) { f.vx *= -0.5; f.koVr *= -0.5; } }
    if (f.y >= FLOOR_Y) {
      f.y = FLOOR_Y;
      if (f.vy > 330 && f.koBounced < 2) {
        f.vy *= -0.42; f.vx *= 0.72; f.koVr *= 0.7; f.koBounced++;
        dustPuff(f.x, FLOOR_Y, 7, 0);
        game.shake = Math.max(game.shake, 5);
      } else {
        f.vy = 0;
        f.vx *= Math.pow(0.04, dt);
        f.koVr *= Math.pow(0.03, dt);
        if (Math.abs(f.vx) < 18) f.vx = 0;
      }
    }
  }

  function updateFighter(f, opp, inp, dt) {
    f.animTime += dt;
    if (f.animTime > 1000) f.animTime -= 1000;
    if (f.attackCooldown > 0) f.attackCooldown = Math.max(0, f.attackCooldown - dt);
    if (f.specialCooldown > 0) f.specialCooldown = Math.max(0, f.specialCooldown - dt);
    if (f.invuln > 0) f.invuln = Math.max(0, f.invuln - dt);
    if (f.dropTimer > 0) f.dropTimer = Math.max(0, f.dropTimer - dt);
    if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt);
    for (const tr of f.trail) tr.age += dt;
    while (f.trail.length && f.trail[0].age > 0.24) f.trail.shift();

    if (f.state === 'ko') { updateKO(f, dt); return; }

    // timers + state exits
    if (f.hitstun > 0) {
      f.hitstun = Math.max(0, f.hitstun - dt);
      if (f.hitstun <= 0 && f.state === 'hit') f.state = f.onGround ? 'idle' : 'air';
    }
    if (f.state === 'attack') {
      f.attackTimer -= dt;
      if (f.attackTimer <= 0) f.state = f.onGround ? 'idle' : 'air';
    } else if (f.state === 'special') {
      f.specialTimer -= dt;
      if (f.cfg.special === 'chaosSpear' && !f.specialFired && f.specialTimer <= f.specialDur - SPEAR_FIRE_AT) fireSpear(f);
      if (f.specialTimer <= 0) {
        if (f.cfg.special === 'spinDash') {
          f.vx = f.facing * Math.min(Math.abs(f.vx), f.cfg.speed);
          f.specialCooldown = 0.38;
          f.trail = [];
        } else {
          f.specialCooldown = 0.22;
        }
        f.state = f.onGround ? 'idle' : 'air';
      }
    }

    const spr = f.cfg.special;
    const free = f.state !== 'attack' && f.state !== 'special' && f.state !== 'hit' && f.hitstun <= 0;
    if (free && inp) {
      if (inp.special && f.specialCooldown <= 0) {
        if (f.specialReady) {
          startSpecial(f);
        } else {
          f.specialCooldown = 0.22;
          GameAudio.sfx.denied();
        }
      } else if (inp.attack && f.attackCooldown <= 0) {
        startAttack(f);
      } else if (inp.jump && (f.onGround || f.airJumps > 0)) {
        doJump(f);
      }
      if (inp.drop && f.onGround && f.platform && f.dropTimer <= 0 && f.state !== 'attack' && f.state !== 'special') {
        doDrop(f);
      }
    }

    // movement
    if (f.state === 'special' && spr === 'spinDash') {
      f.vx = f.facing * SPIN_SPEED;
      f.vy = 0;
      f.onGround = false;
      f.platform = null;
      f.dropTimer = 0;
      f.trailTimer -= dt;
      if (f.trailTimer <= 0) {
        f.trail.push({ x: f.x, y: f.y, facing: f.facing, age: 0 });
        f.trailTimer = 0.024;
      }
    } else if (f.state === 'special' && spr === 'chaosSpear') {
      if (f.onGround) f.vx = approach(f.vx, 0, f.cfg.friction * 2.2 * dt);
      else f.vx = approach(f.vx, 0, 260 * dt);
    } else if (f.state === 'attack') {
      if (f.onGround) f.vx = approach(f.vx, 0, f.cfg.friction * 1.25 * dt);
      else f.vx = approach(f.vx, 0, 240 * dt);
    } else if (f.state === 'hit') {
      if (f.onGround) f.vx = approach(f.vx, 0, 950 * dt);
      else f.vx = approach(f.vx, 0, 180 * dt);
    } else {
      const axis = (inp && inp.right ? 1 : 0) - (inp && inp.left ? 1 : 0);
      if (axis !== 0) f.facing = axis;
      const speedCap = (f.onGround ? f.cfg.speed : f.cfg.speed * 0.9) * (f.isCPU ? DIFFICULTY[game.difficulty].speed : 1);
      const target = axis * speedCap;
      const accel = (f.onGround ? f.cfg.accel : f.cfg.airAccel) * (axis !== 0 && f.vx * target < 0 ? 1.7 : 1);
      f.vx = approach(f.vx, target, accel * dt);
      if (axis === 0) f.vx = approach(f.vx, 0, (f.onGround ? f.cfg.friction : 340) * dt);
      if (f.onGround) {
        f.state = Math.abs(f.vx) > 30 ? 'run' : 'idle';
        if (Math.abs(f.vx) > 320) {
          f.dustTimer -= dt;
          if (f.dustTimer <= 0) { f.dustTimer = 0.09; dustPuff(f.x - f.facing * 18, f.y, 1, -f.facing); }
        }
      } else {
        f.state = 'air';
      }
      f.runPhase += Math.abs(f.vx) * dt * 0.03;
    }

    // physics
    f.prevY = f.y;
    f.x += f.vx * dt;
    let hitWall = false;
    if (f.x < WALL_L + HALF_W) { f.x = WALL_L + HALF_W; if (f.vx < 0) f.vx = 0; hitWall = true; }
    if (f.x > WALL_R - HALF_W) { f.x = WALL_R - HALF_W; if (f.vx > 0) f.vx = 0; hitWall = true; }

    if (hitWall && f.state === 'special' && spr === 'spinDash') {
      f.specialTimer = 0;
      f.specialCooldown = 0.38;
      f.vx = -f.facing * 120;
      f.state = f.y >= FLOOR_Y - 0.5 ? 'idle' : 'air';
      f.trail = [];
      burstSparks(f.x + f.facing * 22, f.y - 52, '#9fe6ff', 9, 380, f.facing > 0 ? Math.PI : 0);
      game.shake = Math.max(game.shake, 6);
    }

    const spinNow = f.state === 'special' && spr === 'spinDash';
    if (!spinNow) {
      const gMul = f.state === 'special' && spr === 'chaosSpear' ? 0.55 : 1;
      f.vy = Math.min(MAX_FALL, f.vy + GRAVITY * gMul * dt);
    }
    f.y += f.vy * dt;

    const wasOnGround = f.onGround;
    const impactVy = f.vy;
    f.onGround = false;
    f.platform = null;
    if (f.y >= FLOOR_Y) {
      f.y = FLOOR_Y;
      f.vy = 0;
      f.onGround = true;
      f.airJumps = f.cfg.airJumps;
    } else if (f.dropTimer <= 0 && f.vy >= 0 && !spinNow) {
      for (const pl of PLATFORMS) {
        if (f.x >= pl.x - 8 && f.x <= pl.x + pl.w + 8 && f.prevY <= pl.y + 1 && f.y >= pl.y) {
          f.y = pl.y;
          f.vy = 0;
          f.onGround = true;
          f.platform = pl;
          f.airJumps = f.cfg.airJumps;
          break;
        }
      }
    }
    if (!wasOnGround && f.onGround) {
      if (impactVy > 350) dustPuff(f.x, f.y, 5, 0);
      if (f.state === 'air') f.state = Math.abs(f.vx) > 30 ? 'run' : 'idle';
    }

    // active hit checks
    if (game.phase === 'fight' && opp && opp.state !== 'ko') {
      if (f.state === 'attack' && !f.attackHit) {
        const prog = 1 - clamp(f.attackTimer / f.attackDur, 0, 1);
        if (prog >= 0.16 && prog <= 0.7) {
          const range = f.cfg.attackRange;
          const hb = { x: f.facing > 0 ? f.x + 8 : f.x - 8 - range, y: f.y - 96, w: range, h: 82 };
          if (rectsOverlap(hb, opp.body)) {
            f.attackHit = true;
            const dir = opp.x >= f.x ? 1 : -1;
            hitFighter(opp, f, { damage: 1, knock: f.cfg.attackKnock, lift: f.cfg.attackLift, dir, heavy: false });
          }
        }
      }
      if (f.state === 'special' && spr === 'spinDash' && !f.specialHit) {
        const prog = 1 - clamp(f.specialTimer / f.specialDur, 0, 1);
        if (prog > 0.05 && circleRect(f.x, f.y - 50, 42, opp.body.x, opp.body.y, opp.body.w, opp.body.h)) {
          f.specialHit = true;
          hitFighter(opp, f, {
            damage: 2, knock: 880, lift: 420, dir: Math.sign(f.vx) || f.facing, heavy: true,
            hx: (f.x + opp.x) / 2, hy: opp.y - 58, spark: '#7ad8ff'
          });
        }
      }
    }
  }

  function updateProjectiles(dt) {
    for (const p of game.projectiles) {
      p.age += dt;
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (Math.random() < dt * 85) {
        addParticle({
          x: p.x - Math.sign(p.vx) * rand(8, 42), y: p.y + rand(-8, 8),
          vx: -p.vx * rand(0.04, 0.16), vy: rand(-45, 45),
          life: rand(0.14, 0.3), size: rand(3, 7), color: Math.random() < 0.5 ? '#ffb45e' : '#ff4568',
          shape: 'glow', drag: 0.92
        });
      }
      if (p.life <= 0 || p.x < WALL_L - 30 || p.x > WALL_R + 30) {
        p.dead = true;
        burstGlow(p.x, p.y, '#ff5570', 5, 160);
        continue;
      }
      const opp = game.fighters[1 - p.owner.index];
      if (game.phase === 'fight' && opp && opp.state !== 'ko') {
        const b = opp.body;
        if (circleRect(p.x, p.y, p.radius + 4, b.x, b.y, b.w, b.h)) {
          p.dead = true;
          burstSparks(p.x, p.y, '#ff6b84', 14, 480, Math.sign(p.vx) > 0 ? 0 : Math.PI);
          hitFighter(opp, p.owner, {
            damage: 1, knock: 920, lift: 320, dir: Math.sign(p.vx) || 1, heavy: true,
            hx: p.x, hy: p.y, spark: '#ff5570'
          });
        }
      }
    }
    game.projectiles = game.projectiles.filter((p) => !p.dead);
  }

  function updatePickups(dt) {
    for (const p of game.pickups) {
      p.age += dt;
      p.rot += p.spin * dt;
      if (p.ttl !== Infinity) p.ttl -= dt;
      if (p.floating) continue;
      const prevY = p.y;
      p.vy += GRAVITY * 0.72 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < WALL_L + 16) { p.x = WALL_L + 16; p.vx = Math.abs(p.vx) * 0.55; }
      if (p.x > WALL_R - 16) { p.x = WALL_R - 16; p.vx = -Math.abs(p.vx) * 0.55; }
      if (p.vy >= 0) {
        for (const pl of PLATFORMS) {
          if (p.x >= pl.x - 4 && p.x <= pl.x + pl.w + 4 && prevY + 16 <= pl.y + 2 && p.y + 16 >= pl.y && p.y < pl.y + 34) {
            p.y = pl.y - 16;
            if (p.vy > 140) { p.vy *= -0.4; p.vx *= 0.76; }
            else { p.vy = 0; p.vx = approach(p.vx, 0, 1100 * dt); }
            break;
          }
        }
      }
      if (p.y + 16 >= FLOOR_Y) {
        p.y = FLOOR_Y - 16;
        if (p.vy > 140) { p.vy *= -0.42; p.vx *= 0.76; }
        else { p.vy = 0; p.vx = approach(p.vx, 0, 1100 * dt); }
        if (Math.abs(p.vx) < 8) p.vx = 0;
      }
      p.spin = lerp(p.spin, 2.2, clamp(dt * 2.2, 0, 1));
    }
  }

  function collectPickup(f, p) {
    p.dead = true;
    const py = ringY(p, game.time);
    if (f.rings < MAX_RINGS) {
      f.rings++;
      f.stats.ringsCollected++;
    }
    f.meter = clamp(f.meter + 6, 0, 100);
    GameAudio.sfx.ring();
    starBurst(p.x, py, '#ffe27a', 6, 220);
    burstGlow(p.x, py, '#ffcf3f', 5, 150);
    addParticle({
      x: f.x, y: f.y - 112, vx: 0, vy: -74, life: 0.72, size: 21,
      color: f.rings >= MAX_RINGS ? '#fff3b0' : '#ffe27a', shape: 'text',
      text: f.rings >= MAX_RINGS ? 'MAX RINGS' : '+1 RING', gravity: 0, drag: 0.95
    });
    updateHud();
  }

  function updateParticles(dt) {
    for (const p of game.particles) {
      p.life -= dt;
      if (p.life <= 0) continue;
      if (p.gravity) p.vy += p.gravity * dt;
      if (p.drag && p.drag !== 1) {
        const d = Math.pow(p.drag, dt * 60);
        p.vx *= d; p.vy *= d;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.bounce && p.y > p.floor) {
        p.y = p.floor;
        p.vy *= -0.42;
        p.vx *= 0.76;
        if (Math.abs(p.vy) < 50) { p.vy = 0; p.vx *= Math.pow(0.02, dt); }
      }
    }
    if (game.particles.length) game.particles = game.particles.filter((p) => p.life > 0);
  }

  function updateBattle(dtReal) {
    game.time += dtReal;
    game.shake = Math.max(0, game.shake - dtReal * 44);
    game.flash = Math.max(0, game.flash - dtReal * 2.7);

    if (game.freeze > 0) {
      game.freeze -= dtReal;
      updateParticles(dtReal * 0.25);
      return;
    }

    let dt = dtReal;
    if (game.slowmo > 0) {
      game.slowmo = Math.max(0, game.slowmo - dtReal);
      dt = dtReal * 0.32;
    }

    if (game.phase === 'intro') {
      game.phaseTimer -= dtReal;
      if (!game.introFightShown && game.phaseTimer <= 1.05) {
        game.introFightShown = true;
        showAnnounce('FIGHT!', '', 'fight', 900);
        GameAudio.sfx.fight();
      }
      if (game.phaseTimer <= 0) game.phase = 'fight';
    } else if (game.phase === 'ko') {
      game.phaseTimer -= dtReal;
      if (game.phaseTimer <= 0) { endRound(); return; }
    }

    const p1 = game.fighters[0], p2 = game.fighters[1];
    if (!p1 || !p2) return;
    const canControl = controlsEnabled();
    let in1 = ZERO_INPUT, in2 = ZERO_INPUT;
    if (canControl) {
      in1 = p1.isCPU ? cpuInput(p1, p2, dt) : humanInput(0);
      in2 = p2.isCPU ? cpuInput(p2, p1, dt) : humanInput(1);
    }

    updateFighter(p1, p2, in1, dt);
    updateFighter(p2, p1, in2, dt);
    if (game.phase === 'fight') separateFighters(p1, p2);

    updateProjectiles(dt);
    updatePickups(dt);

    if (game.phase === 'fight') {
      for (const f of game.fighters) {
        if (f.state === 'ko') continue;
        for (const p of game.pickups) {
          if (p.dead) continue;
          if (p.age < (p.floating ? 0.2 : 0.42)) continue;
          const py = ringY(p, game.time);
          if (Math.abs(p.x - f.x) < 27 + p.radius && py > f.y - 104 && py < f.y + 10) collectPickup(f, p);
        }
      }
      game.pickups = game.pickups.filter((p) => !p.dead && p.ttl > 0);
      game.ringSpawnTimer -= dt;
      if (game.ringSpawnTimer <= 0) {
        game.ringSpawnTimer = rand(3.0, 3.8);
        const floatingCount = game.pickups.filter((p) => p.floating && !p.dead).length;
        if (floatingCount < 3) spawnFloatingRing();
      }
    } else {
      game.pickups = game.pickups.filter((p) => !p.dead && p.ttl > 0);
    }

    updateParticles(dt);
    for (const e of game.effects) e.age += dt;
    game.effects = game.effects.filter((e) => e.age < e.life);
  }
