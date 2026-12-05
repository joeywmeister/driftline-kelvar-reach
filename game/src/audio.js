// Small synthesized sound effects from the WebAudio API — no audio files, nothing
// to load. Sounds start only after the player's first key or click, as browsers
// require, and M mutes them.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx || muted) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, seconds, type = 'sine', gain = 0.06, slideTo = null) {
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const amp = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + seconds);
      amp.gain.setValueAtTime(gain, ac.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + seconds);
      osc.connect(amp).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + seconds);
    } catch {
      // Sound is garnish; a silent ship still flies.
    }
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    scanTick() { tone(880, 0.07, 'sine', 0.03, 1180); },
    discovery() { tone(523, 0.16, 'triangle', 0.07); setTimeout(() => tone(784, 0.22, 'triangle', 0.07), 90); },
    dock() { tone(330, 0.14, 'square', 0.04, 262); },
    thud() { tone(90, 0.18, 'sawtooth', 0.08, 55); },
    win() { tone(523, 0.2, 'triangle', 0.07); setTimeout(() => tone(659, 0.2, 'triangle', 0.07), 120); setTimeout(() => tone(784, 0.34, 'triangle', 0.08), 240); },
    lose() { tone(300, 0.5, 'sawtooth', 0.06, 70); },
  };
}
