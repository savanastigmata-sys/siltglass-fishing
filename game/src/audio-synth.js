// audio-synth.js — every sound made from oscillators and filtered noise.
// One job: the quarry soundscape with no audio files. Cast whoosh, bobber
// plip, nibble ticks, the bite gulp, reel clicks, line creak under tension,
// the splash of a leap and the coin chime at the shop. Starts on first input
// (browser autoplay rules) and never throws if audio is unavailable.

let ctx = null;
let master = null;

export function wakeAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    waterBed();
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, filterFreq, gain = 0.2, type = 'lowpass', delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

function waterBed() {
  // a slow breathing wash under everything, like the sluice breathing
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.05; data[i] = last * 2.4; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.1;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.045;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start(); lfo.start();
}

export const sfx = {
  cast: () => noise(0.34, 2400, 0.16, 'bandpass'),
  plip: () => { tone(620, 0.16, 'sine', 0.22, 210); noise(0.12, 900, 0.1); },
  nibble: () => tone(880, 0.07, 'triangle', 0.12, 660),
  bite: () => { tone(300, 0.24, 'sine', 0.3, 90); noise(0.2, 700, 0.2); },
  strike: () => noise(0.16, 3000, 0.14, 'bandpass'),
  reelClick: () => tone(1500 + Math.random() * 500, 0.03, 'square', 0.035),
  creak: (tension) => tone(90 + tension * 190, 0.14, 'sawtooth', 0.028 + tension * 0.05, 70 + tension * 150),
  splash: (big = 1) => noise(0.42, 1100, 0.24 * big),
  snap: () => { tone(1900, 0.1, 'square', 0.16, 300); noise(0.14, 3600, 0.12, 'highpass'); },
  landed: () => { tone(523, 0.18, 'triangle', 0.22); tone(659, 0.2, 'triangle', 0.22, null, 0.11);
                  tone(784, 0.34, 'triangle', 0.26, null, 0.22); },
  lost: () => tone(392, 0.4, 'triangle', 0.18, 196),
  coin: () => { tone(1318, 0.1, 'square', 0.09); tone(1760, 0.22, 'square', 0.09, null, 0.07); },
  buy: () => { sfx.coin(); tone(1046, 0.26, 'triangle', 0.18, null, 0.13); },
  gull: () => tone(1180, 0.32, 'sawtooth', 0.035, 760),
};
