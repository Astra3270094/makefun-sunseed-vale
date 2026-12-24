// Synthesized sound, no audio files: a gentle plucked-string melody over
// soft wind, birdsong by day, and chimes for lanterns and sun shards.
export function createAudio() {
  let ctx = null, master = null, musicTimer = 0, step = 0;
  const SCALE = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3];
  const MELODY = [0, 2, 4, 5, 4, 2, 1, 2, 0, -1, 0, 2, 4, 7, 5, 4, 2, 1, 2, 0];

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    // Wind: filtered noise, breathing slowly.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const wind = ctx.createBufferSource();
    wind.buffer = buffer; wind.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass'; windFilter.frequency.value = 420;
    const windGain = ctx.createGain(); windGain.gain.value = 0.045;
    wind.connect(windFilter).connect(windGain).connect(master);
    wind.start();
    const lfo = ctx.createOscillator(), lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07; lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(windGain.gain);
    lfo.start();
    return true;
  }

  function pluck(freq, when, vol = 0.16, decay = 1.6) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'triangle'; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(vol, when + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, when + decay);
    osc.connect(gain).connect(master);
    osc.start(when); osc.stop(when + decay + 0.1);
    const harm = ctx.createOscillator(), hg = ctx.createGain();
    harm.type = 'sine'; harm.frequency.value = freq * 2;
    hg.gain.setValueAtTime(vol * 0.35, when);
    hg.gain.exponentialRampToValueAtTime(0.0008, when + decay * 0.6);
    harm.connect(hg).connect(master);
    harm.start(when); harm.stop(when + decay);
  }

  function tone(freq, dur, vol, type = 'sine', slideTo = null) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(gain).connect(master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  return {
    start() { ensure(); },
    // Called each frame; schedules the next melody note when due.
    update(dt, darkness) {
      if (!ctx) return;
      musicTimer -= dt;
      if (musicTimer <= 0) {
        musicTimer = 0.62;
        const note = MELODY[step % MELODY.length];
        if (note >= 0) pluck(SCALE[note], ctx.currentTime, 0.11 - darkness * 0.03);
        if (step % 8 === 0) pluck(SCALE[0] / 2, ctx.currentTime, 0.09, 3.2);
        if (step % 8 === 4) pluck(SCALE[3] / 2, ctx.currentTime, 0.07, 3.2);
        step++;
        if (darkness < 0.4 && Math.random() < 0.16) // birdsong
          tone(2200 + Math.random() * 900, 0.16, 0.03, 'sine', 2900 + Math.random() * 700);
      }
    },
    chime() { if (ctx) [659.3, 880, 1318.5].forEach((f, i) =>
      setTimeout(() => tone(f, 1.1, 0.14), i * 110)); },
    shard() { tone(1568, 0.5, 0.1); setTimeout(() => tone(2093, 0.7, 0.08), 80); },
    pop() { tone(520, 0.14, 0.1, 'triangle', 760); },
    splash() { tone(300, 0.3, 0.05, 'sine', 160); },
    fanfare() {
      if (!ctx) return;
      [523.3, 659.3, 784, 1046.5, 784, 1046.5].forEach((f, i) =>
        setTimeout(() => pluck(f, ctx.currentTime, 0.18, 2.2), i * 190));
    },
  };
}
