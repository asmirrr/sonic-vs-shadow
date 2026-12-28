/* Sonic vs Shadow: Emerald Clash — core helpers, configuration and audio. */
'use strict';

  // ---------------------------------------------------------------- helpers
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const approach = (cur, target, delta) => {
    if (cur < target) return Math.min(cur + delta, target);
    if (cur > target) return Math.max(cur - delta, target);
    return target;
  };
  const rectsOverlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const circleRect = (cx, cy, r, rx, ry, rw, rh) => {
    const nx = clamp(cx, rx, rx + rw);
    const ny = clamp(cy, ry, ry + rh);
    const dx = cx - nx, dy = cy - ny;
    return dx * dx + dy * dy <= r * r;
  };
  function roundRect(c, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  // ---------------------------------------------------------------- constants
  const W = 1280, H = 720;
  const FLOOR_Y = 608;
  const WALL_L = 58, WALL_R = 1222;
  const HALF_W = 22;
  const GRAVITY = 2450;
  const MAX_FALL = 1500;
  const MAX_RINGS = 7;
  const START_RINGS = 5;
  const ROUNDS_TO_WIN = 2;
  const SPIN_SPEED = 1120;
  const SPIN_DURATION = 0.36;
  const SPEAR_DURATION = 0.44;
  const SPEAR_FIRE_AT = 0.14;

  const PLATFORMS = [
    { x: 150, y: 478, w: 300 },
    { x: 830, y: 478, w: 300 },
    { x: 490, y: 372, w: 300 }
  ];

  const CHARACTERS = {
    sonic: {
      id: 'sonic', name: 'SONIC', short: 'S', epithet: 'THE BLUE BLUR',
      speed: 575, accel: 5400, friction: 4300, airAccel: 3200, jump: 915, airJumps: 1,
      weight: 1.0,
      attackRange: 104, attackDuration: 0.26, attackWindup: 0.045, attackActiveEnd: 0.17,
      attackCooldown: 0.34, attackKnock: 680, attackLift: 280,
      special: 'spinDash', specialCost: 40, specialName: 'SPIN DASH',
      specialBlurb: 'Turns into a blazing spin ball and blasts through the rival for 2 rings.',
      colors: {
        main: '#2478ff', dark: '#0b389f', light: '#8ed4ff', outline: '#06143c',
        skin: '#ffd09a', skinShade: '#d69257', eye: '#3cf06c', eyeDark: '#0a7c35',
        shoe: '#f22c35', shoeAccent: '#ffffff', cuff: '#fff7e5', glow: '#35c6ff',
        accent2: '#7bc8ff'
      }
    },
    shadow: {
      id: 'shadow', name: 'SHADOW', short: 'S', epithet: 'THE ULTIMATE LIFEFORM',
      speed: 500, accel: 4700, friction: 3900, airAccel: 2900, jump: 875, airJumps: 1,
      weight: 1.06,
      attackRange: 116, attackDuration: 0.29, attackWindup: 0.055, attackActiveEnd: 0.18,
      attackCooldown: 0.38, attackKnock: 800, attackLift: 310,
      special: 'chaosSpear', specialCost: 40, specialName: 'CHAOS SPEAR',
      specialBlurb: 'Hurls a searing crimson spear across the arena. Heavy knockback.',
      colors: {
        main: '#272838', dark: '#090912', light: '#64688c', outline: '#02030a',
        skin: '#f3c896', skinShade: '#c58c5b', eye: '#ff334e', eyeDark: '#7e0f20',
        shoe: '#f4f5fb', shoeAccent: '#ff2d49', cuff: '#f7f0d6', glow: '#ff3d61',
        accent2: '#ff9972', stripe: '#ef2543', chest: '#f5f1e4'
      }
    }
  };

  const DIFFICULTY = {
    easy:   { label: 'EASY',   hint: 'Warm-up round', react: 0.36, attack: 0.52, special: 0.24, jump: 0.28, retreat: 0.3,  mistake: 0.28, speed: 0.74, opening: 0.95, attackGap: 0.75 },
    normal: { label: 'NORMAL', hint: 'A fair fight',  react: 0.22, attack: 0.8,  special: 0.5,  jump: 0.46, retreat: 0.48, mistake: 0.1,  speed: 0.86, opening: 0.6,  attackGap: 0.45 },
    hard:   { label: 'HARD',   hint: 'No mercy',      react: 0.11, attack: 0.96, special: 0.82, jump: 0.62, retreat: 0.62, mistake: 0.0,  speed: 0.97, opening: 0.2,  attackGap: 0.22 }
  };

  // ---------------------------------------------------------------- audio
  const GameAudio = (() => {
    let ac = null, master = null, sfxBus = null, musicBus = null;
    let enabled = true, musicTimer = null, musicMode = null, nextNote = 0, step = 0;

    try { if (localStorage.getItem('svs-sound') === 'off') enabled = false; } catch (e) { /* storage unavailable */ }

    const PATTERNS = {
      battle: {
        bpm: 138, drums: true,
        bass: [45, 45, 45, 45, 45, 45, 48, 45, 41, 41, 44, 41, 43, 43, 47, 43],
        lead: [69, 72, 76, 72, 69, 72, 76, 81, 65, 69, 72, 69, 67, 71, 74, 79]
      },
      menu: {
        bpm: 98, drums: false,
        bass: [45, 45, 48, 48, 41, 41, 44, 44, 48, 48, 43, 43, 45, 45, 40, 40],
        lead: [69, 76, 72, 76, 65, 72, 69, 72, 72, 79, 76, 79, 69, 76, 71, 76]
      }
    };

    const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

    function init() {
      if (ac) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { ac = new AC(); } catch (e) { ac = null; return; }
      master = ac.createGain();
      master.gain.value = enabled ? 0.62 : 0;
      master.connect(ac.destination);
      sfxBus = ac.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
      musicBus = ac.createGain(); musicBus.gain.value = 0.3; musicBus.connect(master);
    }

    function resume() {
      init();
      if (!ac) return;
      if (ac.state === 'suspended') ac.resume().catch(() => {});
    }

    function tone(o) {
      if (!ac || !enabled) return;
      const t0 = ac.currentTime + (o.delay || 0);
      const osc = ac.createOscillator();
      const g = ac.createGain();
      const bus = o.bus || sfxBus;
      const dur = o.dur || 0.1;
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(Math.max(20, o.freq), t0);
      if (o.to && o.to !== o.freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.vol || 0.1), t0 + (o.attack || 0.006));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(bus);
      osc.start(t0); osc.stop(t0 + dur + 0.04);
    }

    function noise(o) {
      if (!ac || !enabled) return;
      const t0 = ac.currentTime + (o.delay || 0);
      const dur = o.dur || 0.15;
      const bus = o.bus || sfxBus;
      const len = Math.max(1, Math.floor(ac.sampleRate * dur));
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
      const src = ac.createBufferSource(); src.buffer = buf;
      const f = ac.createBiquadFilter();
      f.type = o.type || 'bandpass'; f.Q.value = o.q || 0.8;
      f.frequency.setValueAtTime(Math.max(30, o.freq || 1200), t0);
      if (o.toFreq) f.frequency.exponentialRampToValueAtTime(Math.max(30, o.toFreq), t0 + dur);
      const g = ac.createGain();
      g.gain.setValueAtTime(o.vol || 0.1, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(bus);
      src.start(t0); src.stop(t0 + dur + 0.03);
    }

    function playMusicStep(s, t) {
      const p = PATTERNS[musicMode];
      if (!p) return;
      const stepDur = 60 / p.bpm / 4;
      const idx = (s >> 1) % 16;
      const inBar = s % 8;
      if (s % 2 === 0) {
        tone({ freq: midi(p.bass[idx]), type: 'sawtooth', dur: stepDur * 1.7, vol: 0.055, delay: Math.max(0, t - ac.currentTime), bus: musicBus, attack: 0.012 });
        tone({ freq: midi(p.lead[idx]), type: 'triangle', dur: stepDur * 1.35, vol: 0.032, delay: Math.max(0, t - ac.currentTime), bus: musicBus });
        if (p.drums) {
          if (inBar === 0 || inBar === 4) {
            tone({ freq: 140, to: 44, type: 'sine', dur: 0.16, vol: 0.17, delay: Math.max(0, t - ac.currentTime), bus: musicBus });
          }
          if (inBar === 2 || inBar === 6) {
            noise({ freq: 1900, type: 'bandpass', dur: 0.09, vol: 0.055, delay: Math.max(0, t - ac.currentTime), bus: musicBus });
          }
        }
      } else if (p.drums) {
        noise({ freq: 7000, type: 'highpass', dur: 0.028, vol: 0.02, delay: Math.max(0, t - ac.currentTime), bus: musicBus });
      }
    }

    function scheduleAhead() {
      if (!ac || !enabled || !musicMode) return;
      const p = PATTERNS[musicMode];
      const stepDur = 60 / p.bpm / 4;
      if (nextNote < ac.currentTime - 0.08) nextNote = ac.currentTime + 0.04;
      while (nextNote < ac.currentTime + 0.2) {
        playMusicStep(step, nextNote);
        nextNote += stepDur;
        step++;
      }
    }

    function stopTimer() {
      if (musicTimer !== null) { clearInterval(musicTimer); musicTimer = null; }
    }

    function restartMusic() {
      stopTimer();
      if (!ac || !enabled || !musicMode) return;
      nextNote = ac.currentTime + 0.06;
      step = 0;
      musicTimer = setInterval(scheduleAhead, 60);
      scheduleAhead();
    }

    function setMusic(mode) {
      if (mode === musicMode) {
        if (mode && enabled && ac && musicTimer === null) restartMusic();
        return;
      }
      stopTimer();
      musicMode = mode;
      if (mode) restartMusic();
    }

    function setEnabled(v) {
      enabled = !!v;
      try { localStorage.setItem('svs-sound', enabled ? 'on' : 'off'); } catch (e) { /* ignore */ }
      if (ac && master) {
        const now = ac.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setTargetAtTime(enabled ? 0.62 : 0, now, 0.025);
      }
      if (enabled) { resume(); restartMusic(); } else { stopTimer(); }
      return enabled;
    }

    // ---- sound effects
    const sfx = {
      ui() { tone({ freq: 540, to: 720, type: 'square', dur: 0.05, vol: 0.035 }); },
      select() { tone({ freq: 440, to: 780, type: 'triangle', dur: 0.08, vol: 0.07 }); tone({ freq: 660, to: 1040, type: 'triangle', dur: 0.09, vol: 0.05, delay: 0.045 }); },
      denied() { tone({ freq: 190, to: 120, type: 'sawtooth', dur: 0.13, vol: 0.055 }); },
      roundStart() {
        tone({ freq: 160, to: 330, type: 'sawtooth', dur: 0.24, vol: 0.055 });
        tone({ freq: 330, type: 'triangle', dur: 0.12, vol: 0.055, delay: 0.19 });
        tone({ freq: 495, type: 'triangle', dur: 0.16, vol: 0.055, delay: 0.25 });
      },
      fight() {
        tone({ freq: 392, to: 392, type: 'sawtooth', dur: 0.08, vol: 0.055 });
        tone({ freq: 523, type: 'sawtooth', dur: 0.08, vol: 0.055, delay: 0.07 });
        tone({ freq: 784, type: 'sawtooth', dur: 0.24, vol: 0.065, delay: 0.14 });
        noise({ freq: 700, toFreq: 4200, type: 'bandpass', dur: 0.28, vol: 0.06 });
      },
      jump(id) {
        const base = id === 'shadow' ? 210 : 270;
        tone({ freq: base, to: base * 2.15, type: 'triangle', dur: 0.14, vol: 0.085 });
      },
      airJump() { tone({ freq: 480, to: 880, type: 'sine', dur: 0.1, vol: 0.06 }); },
      attack(id) {
        const low = id === 'shadow' ? 150 : 190;
        noise({ freq: 1500, toFreq: 420, type: 'bandpass', dur: 0.09, vol: 0.06 });
        tone({ freq: low, to: low * 0.45, type: 'sawtooth', dur: 0.09, vol: 0.04 });
      },
      hit(heavy) {
        noise({ freq: 1100, toFreq: 160, type: 'lowpass', dur: heavy ? 0.22 : 0.14, vol: heavy ? 0.2 : 0.14 });
        tone({ freq: heavy ? 130 : 155, to: heavy ? 38 : 55, type: 'triangle', dur: heavy ? 0.24 : 0.16, vol: heavy ? 0.2 : 0.13 });
        if (heavy) noise({ freq: 3200, toFreq: 800, type: 'bandpass', dur: 0.15, vol: 0.08, delay: 0.015 });
      },
      ring() {
        tone({ freq: 988, type: 'triangle', dur: 0.065, vol: 0.065 });
        tone({ freq: 1319, type: 'triangle', dur: 0.11, vol: 0.06, delay: 0.055 });
      },
      dash() {
        noise({ freq: 450, toFreq: 3200, type: 'bandpass', dur: 0.3, vol: 0.12 });
        tone({ freq: 170, to: 760, type: 'sawtooth', dur: 0.22, vol: 0.065 });
        tone({ freq: 340, to: 1450, type: 'square', dur: 0.18, vol: 0.025, delay: 0.03 });
      },
      charge() {
        tone({ freq: 170, to: 780, type: 'sawtooth', dur: 0.18, vol: 0.05 });
        tone({ freq: 360, to: 980, type: 'sine', dur: 0.18, vol: 0.035 });
      },
      spear() {
        tone({ freq: 1100, to: 240, type: 'sawtooth', dur: 0.22, vol: 0.075 });
        noise({ freq: 2800, toFreq: 700, type: 'bandpass', dur: 0.2, vol: 0.075 });
        tone({ freq: 1450, to: 320, type: 'square', dur: 0.14, vol: 0.022 });
      },
      ko() {
        noise({ freq: 2000, toFreq: 80, type: 'lowpass', dur: 0.65, vol: 0.22 });
        tone({ freq: 170, to: 34, type: 'sine', dur: 0.7, vol: 0.22 });
        tone({ freq: 460, to: 85, type: 'sawtooth', dur: 0.36, vol: 0.075, delay: 0.03 });
        noise({ freq: 3600, type: 'highpass', dur: 0.3, vol: 0.05, delay: 0.01 });
      },
      victory() {
        [72, 76, 79, 84, 88].forEach((n, i) => {
          tone({ freq: midi(n), type: 'triangle', dur: 0.24, vol: 0.075, delay: i * 0.11 });
          tone({ freq: midi(n - 12), type: 'sawtooth', dur: 0.22, vol: 0.03, delay: i * 0.11 });
        });
        tone({ freq: midi(45), type: 'triangle', dur: 0.8, vol: 0.08, delay: 0.3 });
      }
    };

    return {
      resume, setMusic, setEnabled, sfx,
      isEnabled: () => enabled,
      getMusicMode: () => musicMode
    };
  })();
