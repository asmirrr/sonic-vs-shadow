/* Sonic vs Shadow: Emerald Clash — CPU opponent, HUD, rounds, menus and screens. */
'use strict';

  // ---------------------------------------------------------------- CPU opponent
  function cpuInput(cpu, opp, dt) {
    const inp = { left: false, right: false, up: false, down: false, jump: false, attack: false, special: false, drop: false };
    if (!controlsEnabled() || cpu.state === 'ko' || opp.state === 'ko') return inp;
    const D = DIFFICULTY[game.difficulty];
    const ai = cpu.ai;
    ai.react -= dt;
    ai.jumpCooldown -= dt;
    ai.mistakeTimer -= dt;
    if (ai.retreatTimer > 0) ai.retreatTimer -= dt;
    if (ai.attackGap > 0) ai.attackGap = Math.max(0, ai.attackGap - dt);
    if (ai.opening > 0) {
      ai.opening = Math.max(0, ai.opening - dt);
      return inp;
    }

    const dx = opp.x - cpu.x, dy = opp.y - cpu.y, adx = Math.abs(dx), dir = dx >= 0 ? 1 : -1;
    const closeY = Math.abs(dy) < 110;

    if (ai.mistakeTimer <= 0) {
      ai.mistakeTimer = rand(0.5, 1.05);
      ai.mistake = Math.random() < D.mistake ? (Math.random() < 0.5 ? 0 : -1) : 0;
    }

    let ringTarget = null, ringDist = Infinity;
    for (const p of game.pickups) {
      if (!p.floating) continue;
      const py = ringY(p, game.time);
      const d = Math.hypot(p.x - cpu.x, (py + 20) - (cpu.y - 45));
      if (d < ringDist) { ringDist = d; ringTarget = p; }
    }
    const wantRing = !!ringTarget && ringDist < 320 && (cpu.rings <= 3 || ringDist < adx * 0.85);

    const spearThreat = game.projectiles.some((pr) => pr.owner === opp && Math.abs(pr.x - cpu.x) < 320 && Math.sign(pr.vx) === Math.sign(cpu.x - pr.x));
    const specialThreat = (opp.state === 'special' || spearThreat) && adx < 500;
    const attackThreat = opp.state === 'attack' && adx < 160 && closeY;

    let moveDir = 0, doJumpNow = false, doAttack = false, doSpecial = false, doDropNow = false;

    if (ai.react <= 0) {
      ai.react = D.react * rand(0.75, 1.3);
      if ((attackThreat && Math.random() < D.retreat) || (specialThreat && Math.random() < D.retreat + 0.12)) {
        ai.retreatTimer = rand(0.22, 0.36);
        ai.retreatDir = specialThreat ? (cpu.x >= opp.x ? 1 : -1) : -dir;
        if (cpu.onGround && Math.random() < D.jump + 0.1 && ai.jumpCooldown <= 0) {
          doJumpNow = true;
          ai.jumpCooldown = rand(0.45, 0.7);
        }
      } else if (adx < cpu.cfg.attackRange + 16 && closeY && cpu.attackCooldown <= 0 && ai.attackGap <= 0 && Math.random() < D.attack) {
        doAttack = true;
        ai.attackGap = rand(0.75, 1.3) * D.attackGap;
      } else if (cpu.specialReady && cpu.specialCooldown <= 0 && Math.random() < D.special) {
        if (cpu.cfg.special === 'chaosSpear') {
          if (adx > 145 && adx < 780 && Math.abs(dy) < 75) doSpecial = true;
        } else if (adx > 110 && adx < 395 && Math.abs(dy) < 78) {
          doSpecial = true;
        }
      } else if (cpu.onGround && adx < 140 && adx > 34 && closeY && ai.jumpCooldown <= 0 && Math.random() < D.jump * 0.32) {
        doJumpNow = true;
        ai.jumpCooldown = rand(0.6, 0.95);
      }
    }

    if (wantRing) {
      const tx = ringTarget.x - cpu.x, ty = ringY(ringTarget, game.time) - cpu.y;
      moveDir = Math.abs(tx) > 16 ? Math.sign(tx) : 0;
      if (ty < -70 && Math.abs(tx) < 86 && ai.jumpCooldown <= 0) {
        if (cpu.onGround) { doJumpNow = true; ai.jumpCooldown = rand(0.45, 0.7); }
        else if (cpu.vy > -70 && cpu.airJumps > 0) { doJumpNow = true; ai.jumpCooldown = 0.34; }
      }
      if (ty > 20 && cpu.platform && cpu.onGround && Math.abs(tx) < 150) doDropNow = true;
    } else if (ai.retreatTimer > 0) {
      moveDir = ai.retreatDir || -dir;
    } else {
      moveDir = Math.abs(dx) > 24 ? dir : 0;
      if (dy < -55) {
        if (cpu.onGround && ai.jumpCooldown <= 0 && adx < 235) {
          doJumpNow = true; ai.jumpCooldown = rand(0.42, 0.68);
        } else if (!cpu.onGround && cpu.vy > -70 && cpu.airJumps > 0 && ai.jumpCooldown <= 0 && adx < 170) {
          doJumpNow = true; ai.jumpCooldown = 0.34;
        }
      } else if (dy > 65 && cpu.platform && cpu.onGround && adx < 200) {
        doDropNow = true;
      }
      if (!doJumpNow && cpu.onGround && adx > 120 && adx < 330 && Math.abs(dy) < 60 && ai.jumpCooldown <= 0 && Math.random() < dt * D.jump * 1.7) {
        doJumpNow = true; ai.jumpCooldown = rand(0.7, 1.1);
      }
      if ((cpu.x <= WALL_L + HALF_W + 3 && moveDir < 0) || (cpu.x >= WALL_R - HALF_W - 3 && moveDir > 0)) {
        moveDir = dir;
        if (cpu.onGround && ai.jumpCooldown <= 0) { doJumpNow = true; ai.jumpCooldown = 0.6; }
      }
      if (ai.mistake !== 0 && adx > 110) moveDir = ai.mistake;
    }

    if (doJumpNow && (cpu.onGround || cpu.airJumps > 0)) {
      inp.jump = true; inp.up = true;
      if (ai.jumpCooldown <= 0) ai.jumpCooldown = rand(0.35, 0.55);
    }
    if (doAttack) inp.attack = true;
    if (doSpecial) inp.special = true;
    if (doDropNow) { inp.drop = true; inp.down = true; }
    inp.left = moveDir < 0;
    inp.right = moveDir > 0;
    return inp;
  }

  // ---------------------------------------------------------------- HUD
  const pips = [[], []];
  function buildPips(i) {
    pipsEls[i].innerHTML = '';
    const arr = [];
    for (let j = 0; j < MAX_RINGS; j++) {
      const s = document.createElement('span');
      s.className = 'pip';
      pipsEls[i].appendChild(s);
      arr.push(s);
    }
    pips[i] = arr;
  }
  buildPips(0); buildPips(1);

  function updateHud(animate = true) {
    if (!game.fighters.length) return;
    game.fighters.forEach((f, i) => {
      const cfg = f.cfg;
      sideEls[i].style.setProperty('--accent', cfg.colors.glow);
      sideEls[i].style.setProperty('--accent2', cfg.colors.accent2);
      badgeEls[i].textContent = cfg.short;
      nameEls[i].textContent = cfg.name;
      subEls[i].textContent = i === 0 ? 'PLAYER 1' : (f.isCPU ? `CPU · ${DIFFICULTY[game.difficulty].label}` : 'PLAYER 2');
      countEls[i].textContent = String(f.rings);
      pips[i].forEach((pip, j) => {
        const on = j < f.rings;
        if (pip.classList.contains('on') !== on) {
          pip.classList.toggle('on', on);
          if (on && animate && pip.animate) {
            try { pip.animate([{ transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: 240, easing: 'ease-out' }); } catch (e) { /* ignore */ }
          }
        }
      });
      winEls[i].forEach((el, j) => el.classList.toggle('won', j < f.roundsWon));
      meterEls[i].style.width = clamp(f.meter, 0, 100) + '%';
      meterBoxEls[i].classList.toggle('ready', f.specialReady);
    });
    roundTextEl.textContent = game.phase === 'over' ? 'MATCH OVER' : `ROUND ${game.round}`;
  }

  // ---------------------------------------------------------------- round flow
  function beginRound() {
    game.phase = 'intro';
    game.phaseTimer = 2.0;
    game.introFightShown = false;
    game.projectiles = [];
    game.pickups = [];
    game.particles = [];
    game.effects = [];
    game.ringSpawnTimer = rand(2.9, 3.4);
    game.slowmo = 0; game.freeze = 0; game.shake = 0; game.flash = 0; game.hitPause = 0;
    const [p1, p2] = game.fighters;
    p1.resetForRound(370, 1);
    p2.resetForRound(910, -1);
    updateHud(false);
    showAnnounce(`ROUND ${game.round}`, game.round === 3 ? 'FINAL SHOWDOWN' : 'FIRST TO 2 KOs', game.round === 3 ? 'gold' : 'round', 1000);
    GameAudio.sfx.roundStart();
  }

  function endRound() {
    if (!game.fighters.length) return;
    const [p1, p2] = game.fighters;
    if (p1.roundsWon >= ROUNDS_TO_WIN || p2.roundsWon >= ROUNDS_TO_WIN) { finishMatch(); return; }
    game.round++;
    beginRound();
  }

  function statRow(label, a, b) {
    return `<div class="stat-row"><span class="sa">${a}</span><span class="sl">${label}</span><span class="sb">${b}</span></div>`;
  }

  function finishMatch() {
    game.phase = 'over';
    const [p1, p2] = game.fighters;
    const p1Won = p1.roundsWon >= p2.roundsWon;
    const winner = p1Won ? p1 : p2;
    const cpuMode = game.mode === 'cpu';
    clearKeys();
    GameAudio.setMusic(null);
    GameAudio.sfx.victory();
    updateHud(false);
    showAnnounce('', '', '', 0);

    resultOverlay.dataset.theme = winner.charId;
    $('resultKicker').textContent = cpuMode ? (p1Won ? 'VICTORY' : 'DEFEAT') : 'MATCH COMPLETE';
    $('resultTitle').textContent = `${winner.cfg.name} WINS!`;
    $('resultSub').textContent = cpuMode
      ? (p1Won ? 'You rule the Emerald Altar.' : 'Your rival takes the Emerald Altar. Run it back.')
      : `${winner.cfg.name} rules the Emerald Altar.`;
    $('resP1Name').textContent = p1.cfg.name;
    $('resP2Name').textContent = p2.cfg.name;
    $('resP1Role').textContent = 'PLAYER 1';
    $('resP2Role').textContent = p2.isCPU ? `CPU · ${DIFFICULTY[game.difficulty].label}` : 'PLAYER 2';
    $('resP1Score').textContent = String(p1.roundsWon);
    $('resP2Score').textContent = String(p2.roundsWon);
    $('resultStats').innerHTML =
      statRow('Strikes Landed', p1.stats.hits, p2.stats.hits) +
      statRow('Rings Collected', p1.stats.ringsCollected, p2.stats.ringsCollected) +
      statRow('Chaos Moves', p1.stats.specials, p2.stats.specials);
    drawPortrait($('resultPortrait'), winner.charId, 1);

    pauseBtn.disabled = true;
    resultOverlay.classList.remove('is-hidden');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  // ---------------------------------------------------------------- menus + screens
  function updateMenuUI() {
    const sel = game.selection;
    const rivalId = sel === 'sonic' ? 'shadow' : 'sonic';
    const rival = CHARACTERS[rivalId];
    const cpuMode = game.mode === 'cpu';
    const diff = DIFFICULTY[game.difficulty];

    fighterCards.forEach((card) => {
      const id = card.dataset.fighter;
      const isSel = id === sel;
      card.classList.toggle('selected', isSel);
      card.setAttribute('aria-pressed', isSel ? 'true' : 'false');
      const role = card.querySelector('.card-role');
      if (role) role.textContent = isSel ? 'PLAYER 1' : (cpuMode ? `CPU · ${diff.label}` : 'PLAYER 2');
    });
    modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.mode === game.mode));
    diffBtns.forEach((b) => b.classList.toggle('active', b.dataset.difficulty === game.difficulty));
    $('difficultyField').classList.toggle('is-hidden', !cpuMode);
    $('difficultyHint').textContent = diff.hint;
    $('matchP1').textContent = `P1 · ${CHARACTERS[sel].name}`;
    $('matchP2').textContent = `${cpuMode ? 'CPU' : 'P2'} · ${rival.name}`;

    const p2Controls = $('p2Controls');
    if (cpuMode) {
      p2Controls.innerHTML =
        `<h3>RIVAL · ${rival.name}</h3>` +
        `<p class="rival-note">${rival.specialBlurb}</p>` +
        `<span class="rival-tag">CPU · ${diff.label}</span>`;
    } else {
      p2Controls.innerHTML =
        '<h3>PLAYER 2 KEYS</h3>' +
        '<div class="control-row"><span>Move</span><span><kbd>←</kbd><kbd>→</kbd></span></div>' +
        '<div class="control-row"><span>Jump x2</span><span><kbd>↑</kbd><kbd>↑</kbd></span></div>' +
        '<div class="control-row"><span>Drop down</span><span><kbd>↓</kbd></span></div>' +
        '<div class="control-row"><span>Strike / Chaos</span><span><kbd>K</kbd><kbd>L</kbd></span></div>';
    }
    $('menuNote').textContent = cpuMode
      ? 'You are Player 1 and fight the rival CPU. Fill the Chaos meter to use your special move.'
      : '2P Versus: Player 1 uses A/D/W/S + F/G. Player 2 uses the arrows + K/L.';
  }

  function syncSoundUI() {
    const on = GameAudio.isEnabled();
    $('btnSoundMenu').textContent = on ? 'SOUND: ON' : 'SOUND: OFF';
    $('btnSoundMenu').setAttribute('aria-pressed', on ? 'true' : 'false');
    $('btnSoundBattle').textContent = on ? 'SOUND ON' : 'SOUND OFF';
    $('btnSoundBattle').setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  function toggleSound() {
    GameAudio.resume();
    const on = GameAudio.setEnabled(!GameAudio.isEnabled());
    syncSoundUI();
    if (on) {
      if (game.scene === 'menu') GameAudio.setMusic('menu');
      else if (game.scene === 'battle' && !game.paused && game.phase !== 'over') GameAudio.setMusic('battle');
      GameAudio.sfx.select();
    }
  }

  function startBattle() {
    clearTimeout(announceTimeout);
    clearKeys();
    GameAudio.resume();
    GameAudio.setMusic('battle');

    const p1Id = game.selection;
    const p2Id = p1Id === 'sonic' ? 'shadow' : 'sonic';
    const p1 = new Fighter(p1Id, 0, false, 370, 1);
    const p2 = new Fighter(p2Id, 1, game.mode === 'cpu', 910, -1);
    game.fighters = [p1, p2];
    game.round = 1;
    game.scene = 'battle';
    game.paused = false;

    menuOverlay.classList.add('is-hidden');
    pauseOverlay.classList.add('is-hidden');
    resultOverlay.classList.add('is-hidden');
    hud.classList.remove('is-hidden');
    battleActions.classList.remove('is-hidden');
    pauseBtn.disabled = false;
    pauseBtn.textContent = 'PAUSE';
    document.body.classList.add('in-battle');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    beginRound();
  }

  function goMenu() {
    clearTimeout(announceTimeout);
    clearKeys();
    game.scene = 'menu';
    game.paused = false;
    game.phase = 'intro';
    game.fighters = [];
    game.projectiles = [];
    game.pickups = [];
    game.particles = [];
    game.effects = [];
    game.slowmo = 0; game.freeze = 0; game.shake = 0; game.flash = 0;
    menuOverlay.classList.remove('is-hidden');
    hud.classList.add('is-hidden');
    battleActions.classList.add('is-hidden');
    pauseOverlay.classList.add('is-hidden');
    resultOverlay.classList.add('is-hidden');
    document.body.classList.remove('in-battle');
    showAnnounce('', '', '', 0);
    updateMenuUI();
    GameAudio.setMusic('menu');
  }

  function setPaused(paused) {
    if (game.scene !== 'battle' || game.phase === 'over') return;
    game.paused = !!paused;
    pauseOverlay.classList.toggle('is-hidden', !game.paused);
    pauseBtn.textContent = game.paused ? 'RESUME' : 'PAUSE';
    clearKeys();
    if (game.paused) {
      GameAudio.setMusic(null);
      GameAudio.sfx.ui();
    } else {
      GameAudio.setMusic('battle');
    }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  function togglePause() {
    if (game.scene !== 'battle' || game.phase === 'over') return;
    setPaused(!game.paused);
  }
