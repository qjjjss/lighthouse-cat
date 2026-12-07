// All sounds are synthesized with WebAudio: no audio files, no network requests.
// The context starts on the first user gesture (browsers block audio before that).
export function createAudio() {
  let ctx = null;
  let muted = false;
  let rainNodes = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, when = 0) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + when;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t0);
  }

  return {
    unlock() {
      // Called on the first gesture: starts the context and the soft rain loop.
      const c = ensure();
      if (!c) return;
      if (c.state === 'suspended') c.resume().catch(() => {});
      if (rainNodes) return;
      try {
        const len = c.sampleRate * 2;
        const buffer = c.createBuffer(1, len, c.sampleRate);
        const data = buffer.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i += 1) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.02 * white) / 1.02;
          data[i] = last * 3.2;
        }
        const src = c.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        const filter = c.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 420;
        const gain = c.createGain();
        gain.gain.value = muted ? 0 : 0.05;
        src.connect(filter).connect(gain).connect(c.destination);
        src.start();
        rainNodes = { src, gain };
      } catch {
        rainNodes = null;
      }
    },
    click() { tone(660, 0.07, 'triangle', 0.12); },
    pickup() { tone(523, 0.1, 'sine', 0.16); tone(784, 0.14, 'sine', 0.16, 0.09); },
    clunk() { tone(180, 0.12, 'square', 0.1); tone(120, 0.18, 'square', 0.12, 0.08); },
    meow() { tone(620, 0.16, 'sawtooth', 0.05, 0, 880); tone(880, 0.14, 'sawtooth', 0.04, 0.14, 520); },
    strike() { noise(0.25, 0.5, 2600); tone(190, 0.3, 'sine', 0.1, 0.02, 90); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'sine', 0.16, i * 0.11));
      tone(1319, 0.5, 'sine', 0.14, 0.48);
    },
    lose() { tone(392, 0.3, 'sine', 0.12); tone(311, 0.5, 'sine', 0.12, 0.25); },
    setMuted(m) {
      muted = m;
      if (rainNodes) rainNodes.gain.gain.value = m ? 0 : 0.05;
    },
    isMuted() { return muted; },
  };
}
