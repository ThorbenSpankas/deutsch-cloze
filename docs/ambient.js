// Procedural Offline Ambient Soundscape & Cozy Acoustic Chime Engine (Web Audio API).
// Zero external audio files — 100% offline, silky fade-in/out, deeply calming sound design.

export const AMBIENT_MODES = [
  { id: 'off', icon: '🔇', label: 'Silencio', desc: 'Sin sonido de fondo', particle: 'none' },
  { id: 'ocean', icon: '🌊', label: 'Nordsee · Juist', desc: 'Olas suaves y brisa marina', particle: 'sparkles' },
  { id: 'rain', icon: '🌧️', label: 'Lluvia en Oldenburg', desc: 'Lluvia cálida en la ventana', particle: 'rain' },
  { id: 'heide', icon: '🌸', label: 'Heide & Schlossgarten', desc: 'Brisa entre árboles y campanillas suaves', particle: 'petals' },
  { id: 'kamin', icon: '🔥', label: 'Chimenea · Almtal', desc: 'Fuego acogedor de cabaña alpina', particle: 'snow' },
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
  let volume = 0.4;
  let activeNodes = [];
  let activeTimers = [];
  let masterGain = null;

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

  function stopCurrent(fadeSec = 0.45) {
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
    }, Math.round((fadeSec + 0.1) * 1000));
  }

  function loopNoise(buf) {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.start();
    activeNodes.push(src);
    return src;
  }

  function schedulePeriodic(minMs, maxMs, fn) {
    let alive = true;
    const run = () => {
      if (!alive || !masterGain || !ctx) return;
      try { fn(); } catch {}
      const delay = minMs + Math.random() * (maxMs - minMs);
      const tid = setTimeout(run, delay);
      activeTimers.push(tid);
    };
    const tid = setTimeout(run, minMs * 0.6);
    activeTimers.push(tid);
    activeNodes.push({ disconnect: () => { alive = false; } });
  }

  function setMode(mode) {
    const valid = AMBIENT_MODES.some(m => m.id === mode) ? mode : 'off';
    if (valid === currentMode && (valid === 'off' || masterGain)) return valid;
    currentMode = valid;
    stopCurrent(0.4);
    if (valid === 'off') return 'off';

    const c = ensureCtx();
    if (!c) return valid;

    masterGain = c.createGain();
    masterGain.gain.setValueAtTime(0.0001, c.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume * 0.55), c.currentTime + 0.85);
    masterGain.connect(c.destination);
    activeNodes.push(masterGain);

    if (valid === 'ocean') {
      // Slow rolling North Sea waves on Juist
      const waveSrc = loopNoise(brownBuf);
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 310;
      lp.Q.value = 0.7;

      const waveGain = c.createGain();
      waveGain.gain.value = 0.45;

      const lfo = c.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.085; // ~11.7s calming ocean breath
      const lfoFreqGain = c.createGain();
      lfoFreqGain.gain.value = 210;
      const lfoAmpGain = c.createGain();
      lfoAmpGain.gain.value = 0.25;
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
      foamBp.frequency.value = 820;
      foamBp.Q.value = 0.55;
      const foamGain = c.createGain();
      foamGain.gain.value = 0.14;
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
      lp.frequency.value = 1250;
      const rainGain = c.createGain();
      rainGain.gain.value = 0.42;
      rainSrc.connect(hp);
      hp.connect(lp);
      lp.connect(rainGain);
      rainGain.connect(masterGain);

      // Soft warm indoor bass hush
      const roomSrc = loopNoise(brownBuf);
      const roomLp = c.createBiquadFilter();
      roomLp.type = 'lowpass';
      roomLp.frequency.value = 170;
      const roomGain = c.createGain();
      roomGain.gain.value = 0.22;
      roomSrc.connect(roomLp);
      roomLp.connect(roomGain);
      roomGain.connect(masterGain);
      activeNodes.push(hp, lp, rainGain, roomLp, roomGain);

      // Soft sporadic window raindrops
      schedulePeriodic(280, 920, () => {
        const now = c.currentTime;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        const f = 900 + Math.random() * 1100;
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.55, now + 0.045);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.018 + Math.random() * 0.02, now + 0.006);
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
      bp.frequency.value = 340;
      const bGain = c.createGain();
      bGain.gain.value = 0.28;

      const lfo = c.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.11;
      const lfoG = c.createGain();
      lfoG.gain.value = 160;
      lfo.connect(lfoG);
      lfoG.connect(bp.frequency);
      lfo.start();

      breezeSrc.connect(bp);
      bp.connect(bGain);
      bGain.connect(masterGain);
      activeNodes.push(bp, bGain, lfo, lfoG);

      // Rare soft Ghibli-like pentatonic wind chimes
      const notes = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66]; // D major pentatonic
      schedulePeriodic(3400, 6800, () => {
        const now = c.currentTime;
        const freq = notes[Math.floor(Math.random() * notes.length)];
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.032, now + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(now);
        osc.stop(now + 2.7);
      });
    } else if (valid === 'kamin') {
      // Cozy alpine fireplace in Grünau im Almtal: warm hearth glow + gentle crackles
      const hearthSrc = loopNoise(brownBuf);
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 165;
      const hGain = c.createGain();
      hGain.gain.value = 0.52;
      hearthSrc.connect(lp);
      lp.connect(hGain);
      hGain.connect(masterGain);

      // Subtle warm drone pad (C3 + G3 whisper)
      const pad1 = c.createOscillator();
      const pad2 = c.createOscillator();
      const padLp = c.createBiquadFilter();
      const padGain = c.createGain();
      pad1.type = 'sine';
      pad2.type = 'triangle';
      pad1.frequency.value = 130.81;
      pad2.frequency.value = 196.0;
      padLp.type = 'lowpass';
      padLp.frequency.value = 280;
      padGain.gain.value = 0.022;
      pad1.connect(padLp);
      pad2.connect(padLp);
      padLp.connect(padGain);
      padGain.connect(masterGain);
      pad1.start();
      pad2.start();
      activeNodes.push(lp, hGain, pad1, pad2, padLp, padGain);

      // Cozy gentle wood crackle pops
      schedulePeriodic(190, 760, () => {
        const now = c.currentTime;
        const burst = c.createBufferSource();
        burst.buffer = pinkBuf;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1200 + Math.random() * 2400;
        bp.Q.value = 2.2;
        const g = c.createGain();
        const peak = 0.06 + Math.random() * 0.14;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(peak, now + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.025 + Math.random() * 0.03);
        burst.connect(bp);
        bp.connect(g);
        g.connect(masterGain);
        burst.start(now, Math.random() * 3.5, 0.07);
      });
    }
    return valid;
  }

  function setVolume(v) {
    volume = Math.max(0.05, Math.min(1, Number(v) || 0.4));
    if (masterGain && ctx) {
      try {
        masterGain.gain.setTargetAtTime(volume * 0.55, ctx.currentTime, 0.12);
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

  // Soft warm celesta/kalimba acoustic UI chimes (soothing, never harsh)
  function playChime(kind, combo = 1, enabled = true) {
    if (!enabled) return;
    const c = ensureCtx();
    if (!c) return;
    const tone = (freq, delay, dur, amp) => {
      try {
        const t0 = c.currentTime + delay;
        const osc = c.createOscillator();
        const lp = c.createBiquadFilter();
        const g = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t0);
        lp.type = 'lowpass';
        lp.frequency.value = 1800;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(amp, t0 + 0.022);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(lp);
        lp.connect(g);
        g.connect(c.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.04);
      } catch {}
    };

    const pent = [392.0, 440.0, 493.88, 587.33, 659.25, 783.99]; // warm G4..G5
    if (kind === 'ok') {
      const root = pent[Math.min(pent.length - 2, Math.max(0, (combo - 1) % 5))];
      tone(root, 0, 0.32, 0.065);
      tone(root * 1.25, 0.08, 0.42, 0.07);
    } else if (kind === 'celebrate') {
      tone(392.0, 0, 0.35, 0.065);
      tone(493.88, 0.09, 0.38, 0.068);
      tone(587.33, 0.18, 0.42, 0.07);
      tone(783.99, 0.28, 0.65, 0.075);
    } else if (kind === 'trick') {
      // Playful mischievous Gemeinonig pluck
      tone(329.63, 0, 0.18, 0.055);
      tone(311.13, 0.09, 0.22, 0.055);
      tone(349.23, 0.18, 0.28, 0.055);
    } else if (kind === 'wrong') {
      tone(246.94, 0, 0.22, 0.045);
      tone(220.0, 0.09, 0.28, 0.042);
    }
  }

  return {
    setMode,
    setVolume,
    getMode: () => currentMode,
    getVolume: () => volume,
    pauseIfHidden,
    resumeIfVisible,
    playChime,
  };
}
