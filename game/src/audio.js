// audio.js — all sound synthesized with WebAudio oscillators and noise.
// No assets: water lap, cast whoosh, bobber plip, bite alarm, reel clicks,
// line creak under tension, catch chime, coin sparkle, gentle dusk pad.

let ctx = null;
let master = null;
let ambientNodes = null;

export function ensureAudio(state) {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = state && state.muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startAmbient();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(muted) {
  if (master) master.gain.value = muted ? 0 : 0.5;
}

function tone(freq, dur, type, vol, slideTo, delay) {
  if (!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol || 0.2, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, vol, filterFreq, delay) {
  if (!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq || 900;
  filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol || 0.2, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

function startAmbient() {
  if (!ctx || ambientNodes) return;
  // Slow filtered-noise water lap + a soft two-note pad that never hurries.
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.97 + (Math.random() * 2 - 1) * 0.05;
    data[i] = last * 2.4;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 520;
  const gain = ctx.createGain();
  gain.gain.value = 0.16;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.14;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.07;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
  ambientNodes = { src, lfo };
}

export const sfx = {
  cast() { noise(0.45, 0.22, 1400); tone(320, 0.4, 'sine', 0.05, 90); },
  plip() { tone(620, 0.16, 'sine', 0.16, 240); noise(0.12, 0.1, 2000); },
  nibble() { tone(880, 0.09, 'sine', 0.08, 660); },
  bite() { tone(1180, 0.14, 'square', 0.12); tone(1180, 0.18, 'square', 0.12, null, 0.16); noise(0.3, 0.24, 1100); },
  hook() { tone(240, 0.2, 'triangle', 0.22, 520); noise(0.25, 0.2, 900); },
  reelClick() { noise(0.04, 0.07, 3200); },
  creak(tension) { tone(70 + tension * 1.1, 0.22, 'sawtooth', 0.045); },
  surge() { noise(0.5, 0.26, 700); tone(160, 0.45, 'triangle', 0.14, 80); },
  snap() { noise(0.16, 0.34, 2600); tone(900, 0.3, 'sawtooth', 0.12, 120, 0.02); },
  splash() { noise(0.55, 0.3, 850); },
  catchJingle(rarity) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => tone(f, 0.34, 'triangle', 0.18, null, i * 0.11));
    if (rarity >= 4) [1319, 1568].forEach((f, i) => tone(f, 0.5, 'sine', 0.16, null, 0.46 + i * 0.14));
  },
  coin() { tone(1568, 0.12, 'square', 0.07); tone(2093, 0.22, 'square', 0.07, null, 0.08); },
  buy() { sfx.coin(); tone(784, 0.3, 'triangle', 0.14, null, 0.16); },
  denied() { tone(196, 0.22, 'square', 0.1, 147); },
  ui() { tone(740, 0.07, 'sine', 0.08); },
};
