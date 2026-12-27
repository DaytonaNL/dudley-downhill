// All sounds are generated live, so there is nothing to download.
let ctx, master, noiseBuf, rollGain, rollFilter, on = true;
export function initAudio() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = on ? 0.5 : 0;
    const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    rollFilter = ctx.createBiquadFilter(); rollFilter.type = 'lowpass'; rollFilter.frequency.value = 120;
    rollGain = ctx.createGain(); rollGain.gain.value = 0;
    src.connect(rollFilter); rollFilter.connect(rollGain); rollGain.connect(master); src.start();
    ctx.resume().catch(() => {});
  } catch { ctx = null; }
}
export function setSound(v) { on = v; if (ctx) master.gain.setTargetAtTime(v ? 0.5 : 0, ctx.currentTime, 0.02); }
export function setRoll(speed, grounded) {
  if (!ctx) return;
  rollGain.gain.setTargetAtTime(grounded ? Math.min(0.55, speed * 0.014) : 0, ctx.currentTime, 0.05);
  rollFilter.frequency.setTargetAtTime(90 + speed * 9, ctx.currentTime, 0.08);
}
function tone(f0, f1, dur, vol, type = 'sine', at = 0) {
  if (!ctx || !on) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function burst(freq, dur, vol, type = 'bandpass', q = 1) {
  if (!ctx || !on) return;
  const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.5, dur + 0.02);
}
const V = () => 0.92 + Math.random() * 0.16;
let coinStep = 0, coinAt = 0;
export const sfx = {
  tap() { tone(520, 700, 0.07, 0.2, 'triangle'); },
  buy() { tone(440, 660, 0.1, 0.3, 'triangle'); tone(660, 990, 0.16, 0.3, 'triangle', 0.08); },
  no() { tone(200, 150, 0.14, 0.25, 'triangle'); },
  launch() { tone(110, 420, 0.22, 0.6, 'triangle'); burst(900, 0.35, 0.35, 'bandpass', 0.6); },
  coin() {
    const now = performance.now(); coinStep = now - coinAt < 600 ? Math.min(coinStep + 1, 10) : 0; coinAt = now;
    const f = 880 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][coinStep] / 12);
    tone(f, f, 0.05, 0.14, 'square'); tone(f * 1.5, f * 1.5, 0.16, 0.12, 'square', 0.045);
  },
  smash(mat, big) {
    const v = V(), k = big ? 0.7 : 1, a = big ? 1 : 0.65;
    tone(150 * v * k, 45, 0.18, a, 'sine');
    if (mat === 'wood') { burst(900 * v * k, 0.16, 0.9 * a, 'bandpass', 1.5); burst(2400 * v, 0.07, 0.4 * a); tone(320 * v * k, 190, 0.07, 0.35, 'square'); }
    else if (mat === 'person') { tone(260 * v, 880, 0.2, 0.5, 'triangle'); tone(880, 420, 0.26, 0.3, 'sine', 0.18); }
    else if (mat === 'stone') { burst(500 * v * k, 0.24, 1.1 * a, 'lowpass'); burst(1700 * v, 0.1, 0.5 * a); }
    else if (mat === 'glass') { for (const m of [1, 1.34, 1.9]) tone(1500 * m * v, 1300 * m, 0.2, 0.13, 'sine', m * 0.02); burst(5200, 0.18, 0.5, 'highpass'); }
    else if (mat === 'leaf') { burst(3000 * v, 0.22, 0.5 * a, 'bandpass', 0.7); tone(260 * v, 120, 0.1, 0.35, 'triangle'); }
    else { burst(700 * v, 0.2, 0.7 * a, 'lowpass'); tone(300 * v, 160, 0.1, 0.25); }
  },
  bonk(hit) { tone(230, 90, 0.2, Math.min(1, 0.4 + hit * 0.03), 'triangle'); tone(610, 560, 0.12, 0.2, 'sine'); },
  land(hit) { tone(95, 38, 0.2, Math.min(0.9, hit * 0.06)); burst(260, 0.14, Math.min(0.6, hit * 0.04), 'lowpass'); },
  boost() { tone(300, 1200, 0.3, 0.25, 'sawtooth'); },
  finish() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, 0.2, 0.35, 'triangle', i * 0.11)); },
  eek() { tone(620 * V(), 1150, 0.13, 0.16, 'triangle'); },
  full() { [784, 988, 1319].forEach((f, i) => tone(f, f, 0.14, 0.22, 'triangle', i * 0.06)); },
  kimia() { tone(70, 34, 0.5, 1, 'sine'); burst(420, 0.45, 1, 'lowpass'); tone(330, 1320, 0.45, 0.28, 'sawtooth'); [659, 988, 1319, 1976].forEach((f, i) => tone(f, f, 0.3, 0.16, 'triangle', 0.08 + i * 0.05)); },
  goal() { [784, 1047, 1319, 1568].forEach((f, i) => tone(f, f, 0.16, 0.24, 'triangle', i * 0.07)); },
  jackpot() { [523, 523, 784, 1047].forEach((f, i) => tone(f, f, 0.18, 0.3, 'square', i * 0.09)); },
  record() { [659, 880, 1175].forEach((f, i) => tone(f, f, 0.16, 0.25, 'triangle', i * 0.08)); },
};
