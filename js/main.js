/* Sonic vs Shadow: Emerald Clash — events, boot and main loop. */
'use strict';

  // ---------------------------------------------------------------- events
  const GAME_CODES = new Set([
    'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG',
    'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyK', 'KeyL'
  ]);

  function ensureMenuMusic() {
    GameAudio.resume();
    if (GameAudio.getMusicMode() !== 'menu') GameAudio.setMusic('menu');
  }

  fighterCards.forEach((card) => {
    card.addEventListener('click', () => {
      if (game.scene !== 'menu') return;
      ensureMenuMusic();
      game.selection = card.dataset.fighter;
      updateMenuUI();
      GameAudio.sfx.select();
      card.blur();
    });
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (game.scene !== 'menu') return;
      ensureMenuMusic();
      game.mode = btn.dataset.mode;
      updateMenuUI();
      GameAudio.sfx.ui();
      btn.blur();
    });
  });

  diffBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (game.scene !== 'menu') return;
      ensureMenuMusic();
      game.difficulty = btn.dataset.difficulty;
      updateMenuUI();
      GameAudio.sfx.ui();
      btn.blur();
    });
  });

  $('btnStart').addEventListener('click', (e) => { e.currentTarget.blur(); startBattle(); });
  soundBtns.forEach((btn) => btn.addEventListener('click', () => { toggleSound(); btn.blur(); }));
  pauseBtn.addEventListener('click', () => { togglePause(); pauseBtn.blur(); });
  $('btnResume').addEventListener('click', (e) => { setPaused(false); e.currentTarget.blur(); });
  $('btnRestart').addEventListener('click', (e) => { e.currentTarget.blur(); startBattle(); });
  $('btnQuit').addEventListener('click', (e) => { e.currentTarget.blur(); goMenu(); });
  $('btnRematch').addEventListener('click', (e) => { e.currentTarget.blur(); startBattle(); });
  $('btnChange').addEventListener('click', (e) => { e.currentTarget.blur(); goMenu(); });

  // touch buttons
  const touchButtons = Array.from(document.querySelectorAll('.touch-btn'));
  touchButtons.forEach((btn) => {
    const code = btn.dataset.key;
    const down = (e) => {
      e.preventDefault();
      btn.classList.add('pressed');
      keys.add(code);
      if (game.scene === 'battle' && !game.paused) pressed.add(code);
      if (btn.setPointerCapture && e.pointerId !== undefined) {
        try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      }
    };
    const up = (e) => {
      if (e) e.preventDefault();
      btn.classList.remove('pressed');
      keys.delete(code);
    };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  // keyboard
  window.addEventListener('keydown', (e) => {
    const code = e.code;
    const inMenu = game.scene === 'menu';
    const inBattle = game.scene === 'battle';
    const onButton = e.target instanceof Element && !!e.target.closest('button');

    if (code === 'Escape' || code === 'KeyP') {
      if (inBattle) { e.preventDefault(); togglePause(); }
      return;
    }
    if (code === 'Enter') {
      if (onButton) return;
      if (inMenu) { e.preventDefault(); startBattle(); return; }
      if (inBattle && game.paused) { e.preventDefault(); setPaused(false); return; }
      if (inBattle && game.phase === 'over' && !resultOverlay.classList.contains('is-hidden')) {
        e.preventDefault(); startBattle();
      }
      return;
    }
    if (!inBattle) return;
    if (e.repeat) {
      if (GAME_CODES.has(code)) e.preventDefault();
      return;
    }
    if (GAME_CODES.has(code)) {
      e.preventDefault();
      keys.add(code);
      if (!game.paused) pressed.add(code);
    }
  });

  window.addEventListener('keyup', (e) => { keys.delete(e.code); });
  window.addEventListener('blur', () => {
    keys.clear();
    if (game.scene === 'battle' && game.phase !== 'over' && !game.paused) setPaused(true);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.scene === 'battle' && game.phase !== 'over' && !game.paused) setPaused(true);
  });

  // touch detection
  try {
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) document.body.classList.add('is-touch');
  } catch (e) { /* ignore */ }
  window.addEventListener('touchstart', () => { document.body.classList.add('is-touch'); }, { passive: true, once: true });

  // ---------------------------------------------------------------- boot + loop
  function refreshPortraits() {
    if (!SPRITES.ready) return;
    drawPortrait($('portraitSonic'), 'sonic', 1);
    drawPortrait($('portraitShadow'), 'shadow', -1);
    if (game.scene === 'battle' && game.phase === 'over' && game.winner) {
      drawPortrait($('resultPortrait'), game.winner.charId, 1);
    }
  }
  refreshPortraits();
  updateMenuUI();
  syncSoundUI();

  let lastTime = performance.now();
  function frame(now) {
    let dt = (now - lastTime) / 1000;
    lastTime = now;
    if (!Number.isFinite(dt) || dt <= 0) dt = 1 / 60;
    dt = Math.min(dt, 1 / 30);

    if (game.scene === 'menu') {
      game.time += dt;
      drawMenuScene();
    } else if (game.scene === 'battle') {
      if (!game.paused) {
        updateBattle(dt);
        drawBattle();
      }
    }
    pressed.clear();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Small hook for debugging and automated checks.
  window.__SVS__ = { game, CHARACTERS, DIFFICULTY, PLATFORMS, FLOOR_Y, SPRITES, startBattle, goMenu, setPaused, beginRound, finishMatch };
