// Procedural Offline Ambient Soundscape & Cozy Acoustic Chime Engine (Web Audio API).
// Zero external audio files — 100% offline, silky fade-in/out, deeply calming sound design.

export const AMBIENT_MODES = [
  { id: 'off', icon: '🔇', label: 'Silencio', desc: 'Sin sonido de fondo', particle: 'none' },
  { id: 'ocean', icon: '🌊', label: 'Nordsee · Juist', desc: 'Olas suaves y brisa marina', particle: 'sparkles' },
  { id: 'rain', icon: '🌧️', label: 'Lluvia en Oldenburg', desc: 'Lluvia cálida en la ventana', particle: 'rain' },
  { id: 'heide', icon: '🌸', label: 'Heide & Schlossgarten', desc: 'Brisa entre árboles y campanillas suaves', particle: 'petals' },
  { id: 'kamin', icon: '🔥', label: 'Kamin «K-Means»', desc: 'Fuego acogedor del kamin K-Means', particle: 'snow' },
];

export function suggestAmbientForCard(card) {
  const img = String(card?.img || '');
  const id = String(card?.id || '');
  if (img.includes('juist') || img.includes('strand') || img.includes('lutzhansa')) return 'ocean';
  if (img.includes('regen') || img.includes('trauer')) return 'rain';
  if (img.includes('almtal') || img.includes('schnee') || img.includes('taco_kamin') || img.includes('nacht')) return 'kamin';
  if (img.includes('heide') || img.includes('tretboot') || img.includes('wald') || img.includes('garten') || id.startsWith('story_02') || id.startsWith('story_03')) return 'heide';
  return 'heide';
}

// Create seamless loopable pink/brown noise buffer (crossfaded edges prevent any loop click)
function createNoiseBuffer(ctx, kind = 'pink', seconds = 5) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (kind === 'brown') {
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      } else {
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
        b6 = white * 0.115926;
      }
    }
    // Seamless 200ms crossfade at loop seam
    const fade = Math.min(Math.floor(ctx.sampleRate * 0.2), Math.floor(len / 4));
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      data[i] = data[i] * t + data[len - fade + i] * (1 - t);
    }
  }
  return buf;
}

export function createAmbientEngine() {
  let ctx = null;
  let pinkBuf = null;
  let brownBuf = null;
  let currentMode = 'off';
  let volume = 0.42;
  let musicEnabled = true;
  let activeNodes = [];
  let activeTimers = [];
  let masterGain = null;
  let chordStep = 0;

  function ensureCtx() {
    if (typeof window === 'undefined') return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!ctx) {
      ctx = new Ctx();
      pinkBuf = createNoiseBuffer(ctx, 'pink', 5);
      brownBuf = createNoiseBuffer(ctx, 'brown', 5);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function stopCurrent(fadeSec = 0.55) {
    for (const tid of activeTimers) clearTimeout(tid);
    activeTimers = [];
    const oldGain = masterGain;
    const oldNodes = activeNodes;
    masterGain = null;
    activeNodes = [];
    if (oldGain && ctx) {
      try {
        const now = ctx.currentTime;
        oldGain.gain.cancelScheduledValues(now);
        oldGain.gain.setValueAtTime(Math.max(0.0001, oldGain.gain.value), now);
        oldGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      } catch {}
    }
    setTimeout(() => {
      for (const n of oldNodes) {
        try { if (typeof n.stop === 'function') n.stop(); } catch {}
        try { n.disconnect(); } catch {}
      }
    }, Math.round((fadeSec + 0.12) * 1000));
  }

  function loopNoise(buf) {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.start();
    activeNodes.push(src);
    return src;
  }

  function schedulePeriodic(minMs, maxMs, fn, initialFactor = 0.6) {
    let alive = true;
    const run = () => {
      if (!alive || !masterGain || !ctx) return;
      try { fn(); } catch {}
      const delay = minMs + Math.random() * (maxMs - minMs);
      const tid = setTimeout(run, delay);
      activeTimers.push(tid);
    };
    const tid = setTimeout(run, Math.max(250, minMs * initialFactor));
    activeTimers.push(tid);
    activeNodes.push({ disconnect: () => { alive = false; } });
  }

  // Dreamy Studio-Ghibli-inspired felt piano / warm harp chord cloud (100% offline Web Audio)
  function startDreamyMusicLayer(c, mode) {
    if (!musicEnabled || !masterGain) return;
    // Soft warm echo bus (two gentle low-passed delay taps give lush cozy space)
    const musicBus = c.createGain();
    musicBus.gain.value = 0.72;
    const busLp = c.createBiquadFilter();
    busLp.type = 'lowpass';
    busLp.frequency.value = 1050;

    const d1 = c.createDelay(1.0);
    d1.delayTime.value = 0.34;
    const d1g = c.createGain();
    d1g.gain.value = 0.28;

    const d2 = c.createDelay(1.0);
    d2.delayTime.value = 0.57;
    const d2g = c.createGain();
    d2g.gain.value = 0.18;

    musicBus.connect(busLp);
    busLp.connect(masterGain);
    busLp.connect(d1);
    d1.connect(d1g);
    d1g.connect(masterGain);
    d1.connect(d2);
    d2.connect(d2g);
    d2g.connect(masterGain);
    activeNodes.push(musicBus, busLp, d1, d1g, d2, d2g);

    // Mode-tailored peaceful major-9th / dreamy pentatonic chord voicings
    const progressions = {
      kamin: [
        [146.83, 220.0, 293.66, 369.99, 440.0], // Dmaj7 warm hearth
        [196.0, 246.94, 293.66, 369.99, 493.88], // Gmaj7
        [123.47, 220.0, 293.66, 329.63, 440.0], // Bm9
        [164.81, 246.94, 293.66, 369.99, 493.88], // Em9
      ],
      ocean: [
        [130.81, 196.0, 246.94, 329.63, 392.0], // Cmaj7 wide sea breeze
        [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
        [164.81, 196.0, 246.94, 329.63, 440.0], // Em7(11)
        [146.83, 220.0, 261.63, 329.63, 392.0], // Dm9
      ],
      rain: [
        [146.83, 220.0, 261.63, 329.63, 440.0], // Dm9 cozy window rain
        [196.0, 246.94, 293.66, 349.23, 440.0], // G9
        [130.81, 196.0, 246.94, 329.63, 440.0], // Cmaj9
        [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
      ],
      heide: [
        [146.83, 220.0, 277.18, 329.63, 440.0], // Dmaj9 sunlit meadow
        [196.0, 246.94, 293.66, 369.99, 440.0], // Gmaj9
        [110.0, 220.0, 277.18, 329.63, 493.88], // Aadd9
        [123.47, 185.0, 246.94, 293.66, 369.99], // Bm7
      ],
    };
    const chords = progressions[mode] || progressions.heide;

    const pluckWarmNote = (freq, delay, dur, amp) => {
      const t0 = c.currentTime + delay;
      const osc = c.createOscillator();
      const over = c.createOscillator();
      const g = c.createGain();
      const og = c.createGain();
      osc.type = 'sine';
      over.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      over.frequency.setValueAtTime(freq * 2, t0);
      og.gain.value = 0.14;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(amp, t0 + 0.16);
      g.gain.exponentialRampToValueAtTime(amp * 0.42, t0 + dur * 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      over.connect(og);
      og.connect(g);
      g.connect(musicBus);
      osc.start(t0);
      over.start(t0);
      osc.stop(t0 + dur + 0.08);
      over.stop(t0 + dur + 0.08);
    };

    schedulePeriodic(5400, 8200, () => {
      if (!musicEnabled || !masterGain) return;
      const chord = chords[chordStep % chords.length];
      chordStep += 1;
      // Soft root whisper + 2 or 3 drifting upper harp tones
      pluckWarmNote(chord[0], 0, 5.4, 0.042);
      pluckWarmNote(chord[1], 0.48, 4.6, 0.036);
      const hiIdx = 2 + Math.floor(Math.random() * 2);
      pluckWarmNote(chord[hiIdx], 1.15, 4.2, 0.032);
      if (Math.random() > 0.35) {
        pluckWarmNote(chord[chord.length - 1], 2.05, 3.8, 0.024);
      }
    }, 0.22);
  }

  function startModeAudio(valid) {
    const c = ensureCtx();
    if (!c) return valid;

    masterGain = c.createGain();
    masterGain.gain.setValueAtTime(0.0001, c.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume * 0.55), c.currentTime + 1.0);
    masterGain.connect(c.destination);
    activeNodes.push(masterGain);

    if (valid === 'ocean') {
      // Slow rolling North Sea waves on Juist
      const waveSrc = loopNoise(brownBuf);
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 300;
      lp.Q.value = 0.7;

      const waveGain = c.createGain();
      waveGain.gain.value = 0.42;

      const lfo = c.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.082; // ~12s calming ocean breath
      const lfoFreqGain = c.createGain();
      lfoFreqGain.gain.value = 200;
      const lfoAmpGain = c.createGain();
      lfoAmpGain.gain.value = 0.24;
      lfo.connect(lfoFreqGain);
      lfoFreqGain.connect(lp.frequency);
      lfo.connect(lfoAmpGain);
      lfoAmpGain.connect(waveGain.gain);
      lfo.start();

      waveSrc.connect(lp);
      lp.connect(waveGain);
      waveGain.connect(masterGain);

      // Gentle shoreline foam shimmer
      const foamSrc = loopNoise(pinkBuf);
      const foamBp = c.createBiquadFilter();
      foamBp.type = 'bandpass';
      foamBp.frequency.value = 780;
      foamBp.Q.value = 0.55;
      const foamGain = c.createGain();
      foamGain.gain.value = 0.12;
      foamSrc.connect(foamBp);
      foamBp.connect(foamGain);
      foamGain.connect(masterGain);
      activeNodes.push(lp, waveGain, lfo, lfoFreqGain, lfoAmpGain, foamBp, foamGain);
    } else if (valid === 'rain') {
      // Cozy Oldenburg rain against warm windowpane
      const rainSrc = loopNoise(pinkBuf);
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 260;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1150;
      const rainGain = c.createGain();
      rainGain.gain.value = 0.38;
      rainSrc.connect(hp);
      hp.connect(lp);
      lp.connect(rainGain);
      rainGain.connect(masterGain);

      // Soft warm indoor bass hush
      const roomSrc = loopNoise(brownBuf);
      const roomLp = c.createBiquadFilter();
      roomLp.type = 'lowpass';
      roomLp.frequency.value = 165;
      const roomGain = c.createGain();
      roomGain.gain.value = 0.22;
      roomSrc.connect(roomLp);
      roomLp.connect(roomGain);
      roomGain.connect(masterGain);
      activeNodes.push(hp, lp, rainGain, roomLp, roomGain);

      // Soft sporadic window raindrops
      schedulePeriodic(320, 980, () => {
        const now = c.currentTime;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        const f = 850 + Math.random() * 1000;
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.55, now + 0.045);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.015 + Math.random() * 0.018, now + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.065);
      });
    } else if (valid === 'heide') {
      // Warm gentle breeze across the blooming Heide & Schlossgarten + rare dreamy wind-chimes
      const breezeSrc = loopNoise(brownBuf);
      const bp = c.createBiquadFilter();
      bp.type = 'lowpass';
      bp.frequency.value = 320;
      const bGain = c.createGain();
      bGain.gain.value = 0.25;

      const lfo = c.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.1;
      const lfoG = c.createGain();
      lfoG.gain.value = 150;
      lfo.connect(lfoG);
      lfoG.connect(bp.frequency);
      lfo.start();

      breezeSrc.connect(bp);
      bp.connect(bGain);
      bGain.connect(masterGain);
      activeNodes.push(bp, bGain, lfo, lfoG);

      // Rare soft Ghibli-like pentatonic wind chimes
      const notes = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66]; // D major pentatonic
      schedulePeriodic(4200, 7800, () => {
        const now = c.currentTime;
        const freq = notes[Math.floor(Math.random() * notes.length)];
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.024, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(now);
        osc.stop(now + 2.9);
      });
    } else if (valid === 'kamin') {
      // Cozy alpine fireplace "K-Means" in Grünau im Almtal: warm hearth glow + gentle crackles
      const hearthSrc = loopNoise(brownBuf);
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 160;
      const hGain = c.createGain();
      hGain.gain.value = 0.48;
      hearthSrc.connect(lp);
      lp.connect(hGain);
      hGain.connect(masterGain);

      // Subtle warm hearth drone whisper (D3 + A3)
      const pad1 = c.createOscillator();
      const pad2 = c.createOscillator();
      const padLp = c.createBiquadFilter();
      const padGain = c.createGain();
      pad1.type = 'sine';
      pad2.type = 'triangle';
      pad1.frequency.value = 146.83;
      pad2.frequency.value = 220.0;
      padLp.type = 'lowpass';
      padLp.frequency.value = 260;
      padGain.gain.value = 0.018;
      pad1.connect(padLp);
      pad2.connect(padLp);
      padLp.connect(padGain);
      padGain.connect(masterGain);
      pad1.start();
      pad2.start();
      activeNodes.push(lp, hGain, pad1, pad2, padLp, padGain);

      // Cozy gentle wood crackle pops
      schedulePeriodic(210, 780, () => {
        const now = c.currentTime;
        const burst = c.createBufferSource();
        burst.buffer = pinkBuf;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1100 + Math.random() * 2100;
        bp.Q.value = 2.4;
        const g = c.createGain();
        const peak = 0.05 + Math.random() * 0.12;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(peak, now + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.028 + Math.random() * 0.032);
        burst.connect(bp);
        bp.connect(g);
        g.connect(masterGain);
        burst.start(now, Math.random() * 3.5, 0.075);
      });
    }

    startDreamyMusicLayer(c, valid);
    return valid;
  }

  function setMode(mode) {
    const valid = AMBIENT_MODES.some(m => m.id === mode) ? mode : 'off';
    if (valid === currentMode && (valid === 'off' || masterGain)) return valid;
    currentMode = valid;
    stopCurrent(0.45);
    if (valid === 'off') return 'off';
    return startModeAudio(valid);
  }

  function setMusic(enabled) {
    const next = Boolean(enabled);
    if (next === musicEnabled) return musicEnabled;
    musicEnabled = next;
    if (currentMode !== 'off') {
      const m = currentMode;
      stopCurrent(0.35);
      startModeAudio(m);
    }
    return musicEnabled;
  }

  function setVolume(v) {
    volume = Math.max(0.05, Math.min(1, Number(v) || 0.42));
    if (masterGain && ctx) {
      try {
        masterGain.gain.setTargetAtTime(volume * 0.55, ctx.currentTime, 0.14);
      } catch {}
    }
  }

  function pauseIfHidden() {
    if (ctx && ctx.state === 'running' && currentMode !== 'off') {
      ctx.suspend().catch(() => {});
    }
  }

  function resumeIfVisible() {
    if (ctx && ctx.state === 'suspended' && currentMode !== 'off') {
      ctx.resume().catch(() => {});
    }
  }

  // Soft warm celesta / harp / wooden music-box UI chimes (soothing, never harsh)
  function playChime(kind, combo = 1, enabled = true) {
    if (!enabled) return;
    const c = ensureCtx();
    if (!c) return;
    const tone = (freq, delay, dur, amp, type = 'triangle', cutoff = 1550) => {
      try {
        const t0 = c.currentTime + delay;
        const osc = c.createOscillator();
        const lp = c.createBiquadFilter();
        const g = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        lp.type = 'lowpass';
        lp.frequency.value = cutoff;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(amp, t0 + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(lp);
        lp.connect(g);
        g.connect(c.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.05);
      } catch {}
    };

    const pent = [392.0, 440.0, 493.88, 587.33, 659.25, 783.99]; // warm G4..G5
    if (kind === 'ok') {
      const root = pent[Math.min(pent.length - 2, Math.max(0, (combo - 1) % 5))];
      tone(root, 0, 0.42, 0.058, 'sine', 1600);
      tone(root * 1.25, 0.09, 0.56, 0.062, 'triangle', 1500);
    } else if (kind === 'page') {
      // Silky gentle storybook page-turn harp whisper
      tone(440.0, 0, 0.36, 0.036, 'sine', 1300);
      tone(587.33, 0.07, 0.48, 0.04, 'sine', 1350);
    } else if (kind === 'chapter') {
      // Radiant Ghibli harp chord shimmer for finishing a chapter
      tone(293.66, 0, 0.72, 0.05, 'sine', 1400);
      tone(369.99, 0.09, 0.76, 0.052, 'sine', 1450);
      tone(440.0, 0.18, 0.82, 0.054, 'triangle', 1450);
      tone(554.37, 0.28, 0.92, 0.056, 'sine', 1500);
      tone(659.25, 0.39, 1.15, 0.058, 'sine', 1550);
    } else if (kind === 'celebrate') {
      tone(392.0, 0, 0.42, 0.058);
      tone(493.88, 0.09, 0.46, 0.06);
      tone(587.33, 0.19, 0.52, 0.062);
      tone(783.99, 0.3, 0.78, 0.066, 'sine', 1650);
    } else if (kind === 'trick') {
      // Playful mischievous Gemeinonig pluck
      tone(329.63, 0, 0.2, 0.048);
      tone(311.13, 0.09, 0.24, 0.048);
      tone(349.23, 0.19, 0.32, 0.05);
    } else if (kind === 'wrong') {
      // Feather-soft warm wooden marimba murmur (never jarring)
      tone(293.66, 0, 0.26, 0.034, 'sine', 900);
      tone(246.94, 0.11, 0.34, 0.03, 'sine', 820);
    }
  }

  return {
    setMode,
    setMusic,
    setVolume,
    getMode: () => currentMode,
    getMusic: () => musicEnabled,
    getVolume: () => volume,
    pauseIfHidden,
    resumeIfVisible,
    playChime,
  };
}
