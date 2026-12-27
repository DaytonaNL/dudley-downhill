// Pure game simulation: no rendering, no DOM. Runs the same in the browser and in tests.
// s = metres down the slope, x = sideways, y = height.
import { WORLDS, OBJECTS, LANDMARKS } from './data.js';
import { launchSpeed, rockPower, rockRadius, rockGrip, earnMul } from './economy.js';

export const DT = 1 / 120;
export const G = 20;
export const HALF = 12;          // half width of the path
export const LAUNCH_ANGLE = 0.3;
export const QUICK_PULL = 0.85;  // the Launch button is slightly weaker than a full manual pull

export function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

const TERRAIN = {};
export function terrain(worldIndex) {
  if (TERRAIN[worldIndex]) return TERRAIN[worldIndex];
  const w = WORLDS[worldIndex], R = rng(w.seed);
  const p1 = R() * 6, p2 = R() * 6, p3 = R() * 6;
  const from = -60, n = w.length + 500, H = new Float64Array(n);
  let y = 0;
  for (let i = 0; i < n; i++) {
    const s = i + from;
    let sl = w.slope + w.wave * Math.sin(s / 19 + p1) + w.wave * 0.4 * Math.sin(s / 53 + p2);
    if (s < 0) sl = 0;
    else if (s < 45) sl = 0.32 * smooth(s / 6) * (1 - smooth((s - 26) / 19)) + sl * smooth((s - 26) / 19);
    if (s > w.length) sl *= 1 - smooth((s - w.length) / 40);
    y -= sl; H[i] = y;
  }
  const ridges = [];
  for (let s = 260 + R() * 60; s < w.length - 140; s += 260 + R() * 150) ridges.push({ s0: s, s1: s + 70 + R() * 40, h: 2.6 + R() * 1.4 });
  const profile = (s) => {
    const f = clamp(s - from, 0, n - 2), i = Math.floor(f), t = f - i;
    return H[i] + (H[i + 1] - H[i]) * t;
  };
  const center = (s) => w.curve * smooth((s - 60) / 120) * (Math.sin(s / 95 + p3) * 0.7 + Math.sin(s / 47 + p1) * 0.3);
  // Picture scenery: beside the path, on the side the path bends away from, so it comes into view head-on.
  // The hillside is levelled there (well outside the path) to give it a place to stand.
  const landmarks = [], count = Math.round(w.length / 109), gapS = (w.length - 190) / count;
  for (let i = 0, side = 1; i < count; i++) {
    const name = w.landmarks[i % w.landmarks.length], m = LANDMARKS[name], at = 118 + i * gapS, turn = center(at) - center(at - 90);
    side = Math.abs(turn) > 5 ? -Math.sign(turn) : -side;
    const width = m.h * m.ratio, d = side * ((name === 'kimia' ? 17 : 19.5) + width / 2);
    landmarks.push({ name, s: at, side, d, x: center(at) + d, width, h: m.h });
  }
  // Looked up thousands of times a second, so each 10 m of slope knows its own terraces
  const near = Array.from({ length: Math.ceil(n / 10) }, (_, k) => { const a = from + k * 10; return landmarks.filter((q) => a + 10 > q.s - 62 && a < q.s + 26); });
  const terrace = (d, s) => { for (const q of near[Math.floor((s - from) / 10)] || []) if (s > q.s - 62 && s < q.s + 26 && d * q.side > 0) return smooth((s - q.s + 62) / 22) * smooth((q.s + 26 - s) / 18); return 0; };
  const height = (x, s) => {
    const d = x - center(s), ad = Math.abs(d);
    let h = profile(s);
    if (ad > HALF) { const o = ad - HALF, b = o < 16 ? 0.028 * o * o + 0.05 * o : 7.97 + (o - 16) * 0.4; h += b > 1.31 ? b + (1.31 - b) * terrace(d, s) : b; }
    if (ad < 14) for (const r of ridges) if (s > r.s0 && s < r.s1) {
      const e = smooth((s - r.s0) / 22) * smooth((r.s1 - s) / 22);
      h += r.h * e * Math.exp(-(d * d) / 9);
    }
    return h;
  };
  return (TERRAIN[worldIndex] = { height, center, ridges, profile, landmarks });
}

export function buildLayout(worldIndex, seed) {
  const w = WORLDS[worldIndex], T = terrain(worldIndex), R = rng(seed * 97 + w.seed);
  const objs = [], coins = [], ramps = [], patches = [];
  const pick = (a) => a[Math.floor(R() * a.length)];
  const X = (off, s) => T.center(s) + off;
  const put = (type, off, s) => {
    const o = OBJECTS[type], x = X(off, s);
    if (s > w.length - 14) return;
    for (const q of objs) if (Math.abs(q.s - s) < 8 && Math.hypot(q.x - x, q.s - s) < q.r + o.r + 0.4) return;
    objs.push({ type, x, s, y: T.height(x, s), r: o.r, h: o.h, tough: o.tough, value: o.value, rot: (R() - 0.5) * 0.7, dmg: 0, broken: false, wob: 0 });
  };
  const coin = (off, s, up = 0) => { if (s < w.length - 5) { const x = X(off, s); coins.push({ x, s, y: T.height(x, s) + 1.1 + up, got: false }); } };
  const line = (off, s, n, amp = 0, up = 0) => { for (let i = 0; i < n; i++) coin(off + Math.sin(i * 0.7) * amp, s + i * 3.2, up); };

  const hard = w.hard || 0;
  const patterns = {
    scatter(s, p) {
      for (let i = 0; i < 7; i++) put(R() < 0.3 + p * 0.3 ? pick(w.mid) : pick(w.easy), (R() * 2 - 1) * 10.5, s + R() * 42);
      line((R() * 2 - 1) * 7, s + 8, 5);
    },
    sweep(s) {
      const o = (R() * 2 - 1) * 4;
      line(o, s, 12, 5);
      for (let i = 0; i < 5; i++) put(pick(w.easy), o + (i % 2 ? 7 : -7) * (0.7 + R() * 0.4), s + 4 + i * 8);
    },
    gate(s, p) {
      const gap = Math.floor(R() * 5);
      for (let i = 0; i < 6; i++) put(i === gap || i === gap + 1 ? pick(w.easy) : R() < 0.35 + p * 0.25 + hard * 0.2 ? 'bumper' : pick(w.mid), -10 + i * 4, s + 20);
      line(-8 + gap * 4, s + 4, 4); line(-8 + gap * 4, s + 26, 4);
    },
    ramp(s) {
      const o = (R() * 2 - 1) * 6, s0 = s + 6;
      ramps.push({ x: X(o, s0 + 5), s0, len: 10, half: 3, h: 2.7 });
      for (let i = 0; i < 7; i++) coin(o, s0 + 13 + i * 3.2, 3.2 + Math.sin((i / 6) * Math.PI) * 1.4);
      const side = o > 0 ? -1 : 1;
      put(pick(w.mid), o + side * 8, s0 + 6); put(pick(w.easy), o + side * 6, s0 + 20);
      put(pick(w.big), o, s0 + 41);
    },
    slalom(s) {
      const f = R() < 0.5 ? 1 : -1;
      for (let i = 0; i < 4; i++) {
        put('bumper', f * (i % 2 ? 4.5 : -4.5), s + 4 + i * 12);
        line(f * (i % 2 ? -4.5 : 4.5), s + 1 + i * 12, 2);
        put(pick(w.easy), f * (i % 2 ? -8.5 : 8.5), s + 4 + i * 12);
      }
    },
    village(s, p) {
      const f = R() < 0.5 ? 1 : -1;
      put(pick(w.big), f * 6, s + 12); put(p > 0.35 ? pick(w.big) : pick(w.mid), f * 8, s + 28);
      for (let i = 0; i < 4; i++) put(pick(w.easy), f * (2 + R() * 8), s + 4 + i * 10);
      line(-f * 6, s + 8, 6);
      put(pick(w.easy), -f * 7, s + 36);
    },
    mud(s) {
      const f = R() < 0.5 ? 1 : -1;
      patches.push({ kind: 'mud', x: X(f * 5, s + 18), s: s + 18, rx: 5.5, rs: 9 });
      patches.push({ kind: 'mud', x: X(f * 3, s + 38), s: s + 38, rx: 4, rs: 6 });
      patches.push({ kind: 'boost', x: X(-f * 7.5, s + 22), s: s + 22, rx: 2.2, rs: 5 });
      line(f * 5, s + 12, 5); put('bumper', -f * 3.2, s + 14); put(pick(w.mid), -f * 7.5, s + 38);
    },
    // Bumpers on wheels that slide across the path: time your way past them
    sliders(s) {
      for (let i = 0; i < 3; i++) {
        const at = s + 8 + i * 17, amp = 4.5 + hard * 2, x = X(0, at), o = OBJECTS.slider;
        if (at < w.length - 20) objs.push({ type: 'slider', x, x0: x, s: at, y: T.height(x, at), r: o.r, h: o.h, tough: o.tough, value: 0, rot: 0, dmg: 0, broken: false, wob: 0, slide: amp, speed: 0.8 + hard * 0.7 + R() * 0.3, phase: R() * 6 });
        line(i % 2 ? 8 : -8, at - 4, 3);
      }
    },
    // Two walls of bumpers with a single gap each
    chicane(s) {
      let gap = Math.floor(R() * 5);
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 6; i++) put(i === gap || i === gap + 1 ? pick(w.easy) : 'bumper', -10 + i * 4, s + 8 + j * 32);
        line(-8 + gap * 4, s + j * 32, 2); gap = (gap + 2 + Math.floor(R() * 2)) % 5;
      }
    },
    fork(s) {
      const f = R() < 0.5 ? 1 : -1;
      for (let i = 0; i < 3; i++) put(pick(w.big), f * 7.5, s + 10 + i * 18);
      line(f * 7.5, s + 16, 3); line(-f * 7.5, s + 6, 9, 1.5);
      for (let i = 0; i < 3; i++) put(pick(w.easy), -f * (6 + R() * 4), s + 14 + i * 14);
    },
  };

  const bag = ['scatter', 'sweep', 'gate', 'ramp', 'slalom', 'village', 'mud', ...(w.extra || [])];
  let last = '';
  line(0, 34, 3);
  for (let s = 48; s < w.length - 40;) {
    const p = s / w.length;
    const ridge = T.ridges.find((r) => s + 48 > r.s0 && s < r.s1 - 15);
    let name = ridge ? 'fork' : pick(bag);
    if (!ridge) while (name === last || (s < 100 && (name === 'slalom' || name === 'gate'))) name = pick(bag);
    patterns[name](s, p); last = name;
    s += name === 'ramp' ? 62 : 52;
  }
  // People stroll from side to side where there is room. The tycoon turns up in about one run out of three.
  const person = (type, s, amp, speed) => {
    for (let i = 0; i < 12; i++, s += 3) {
      const off = (R() * 2 - 1) * (10 - amp), x = X(off, s), o = OBJECTS[type];
      if (s > w.length - 20 || objs.some((q) => Math.abs(q.s - s) < q.r + o.r + 0.5 && Math.abs(q.x - x) < q.r + o.r + amp)) continue;
      objs.push({ type, x, x0: x, s, y: T.height(x, s), r: o.r, h: o.h, tough: o.tough, value: o.value, rot: 0, dmg: 0, broken: false, wob: 0, amp, speed, phase: R() * 6 });
      return;
    }
  };
  for (let s = 75 + R() * 20; s < w.length - 60; s += 60 + R() * 50) person(w.person, s, 1.5 + R() * 1.5, 0.8 + R() * 0.6);
  if (R() < 0.35) person('tycoon', 130 + R() * w.length * 0.3, 4, 1.5);
  objs.sort((a, b) => a.s - b.s); coins.sort((a, b) => a.s - b.s);
  return { objs, coinsList: coins, ramps, patches };
}

export function createRun({ world, levels, seed }) {
  const w = WORLDS[world], T = terrain(world), r = rockRadius(levels.rock);
  const L = buildLayout(world, seed);
  return {
    world, w, T, ...L, r, levels, power: rockPower(levels.rock), grip: rockGrip(levels.rock),
    mul: earnMul(levels.earnings) * w.coinMul,
    x: 0, s: 0, y: T.height(0, 0) + r + 1.6, vx: 0, vs: 0, vy: 0,
    steer: 0, grounded: false, time: 0, slow: 0, distance: 0, coins: 0, smashed: 0,
    meter: 0, kimia: 0, cleanFrom: 0, stats: { hits: 0, people: 0, coins: 0, combo: 0, ramps: 0, boosts: 0, kimia: 0, clean: 0, types: {} },
    combo: 0, comboT: 0, done: false, finished: false, launched: false, events: [], oi: 0, ci: 0, mud: false,
  };
}

export function launchVelocity(run, pull, aim) {
  const v = launchSpeed(run.levels.launcher) * (0.35 + 0.65 * clamp(pull, 0, 1)), a = clamp(aim, -1, 1) * 0.32;
  const f = v * Math.cos(LAUNCH_ANGLE);
  return { vs: f * Math.cos(a), vx: f * Math.sin(a), vy: v * Math.sin(LAUNCH_ANGLE) };
}
export function launch(run, pull, aim) {
  Object.assign(run, launchVelocity(run, pull, aim)); run.launched = true;
  run.events.push({ t: 'launch', pull });
}
export function trajectory(run, pull, aim, n = 14) {
  const v = launchVelocity(run, pull, aim), pts = [];
  for (let i = 1; i <= n; i++) {
    const t = i * 0.11, x = run.x + v.vx * t, s = run.s + v.vs * t, y = run.y + v.vy * t - (G * t * t) / 2;
    if (y < run.T.height(x, s) + 0.3) break;
    pts.push({ x, s, y });
  }
  return pts;
}

export const speedOf = (q) => Math.hypot(q.vx, q.vs, q.vy);
export const impactOf = (run) => run.power * clamp(Math.hypot(run.vx, run.vs) / 20, 0.25, 1.6);

const addCoins = (run, base) => { const c = base * run.mul; run.coins += c; return c; };

function rampAt(run) {
  for (const q of run.ramps) if (run.s > q.s0 && run.s < q.s0 + q.len && Math.abs(run.x - q.x) < q.half + run.r * 0.3) return q;
  return null;
}

export function step(run) {
  if (run.done || !run.launched) return;
  const { T, w } = run, dt = DT;
  run.time += dt;
  const fwd = Math.max(0, run.vs);
  // Steering: strong on the ground, gentle in the air. Never costs speed.
  let target = run.steer * (5 + Math.min(fwd, 40) * 0.24);
  // The hillside pushes back: steering outward fades out beyond the path edge, then turns into a nudge back.
  const off0 = run.x - T.center(run.s), over = Math.abs(off0) - HALF;
  if (over > 0 && target * off0 > 0) target *= Math.max(0, 1 - over / 6);
  if (over > 9) run.vx -= Math.sign(off0) * Math.min(60, (over - 9) * 5) * dt;
  const k = run.grounded ? 6 : 1.8;
  if (run.steer || run.grounded) {
    const h2 = run.vx * run.vx + run.vs * run.vs;
    run.vx += (target - run.vx) * Math.min(1, (run.steer ? k : 1.6) * dt);
    if (run.vs > 2) run.vs = Math.sqrt(Math.max(4, h2 - run.vx * run.vx)); // turning redirects speed, it does not eat it
  }
  run.vy -= G * dt;
  run.x += run.vx * dt; run.s += run.vs * dt; run.y += run.vy * dt;
  if (run.s < -8) { run.s = -8; run.vs = Math.abs(run.vs) * 0.3; }

  // Ground contact
  let h = T.height(run.x, run.s);
  const e = 0.25;
  let gx = (T.height(run.x + e, run.s) - T.height(run.x - e, run.s)) / (2 * e);
  let gs = (T.height(run.x, run.s + e) - T.height(run.x, run.s - e)) / (2 * e);
  const ramp = rampAt(run);
  run.kimia = Math.max(0, run.kimia - dt);
  let onRamp = false;
  if (ramp) {
    const rh = h + (ramp.h * (run.s - ramp.s0)) / ramp.len;
    if (rh - (run.y - run.r) < 0.9) { onRamp = run.y - run.r <= rh + 0.05; h = rh; gs += ramp.h / ramp.len; }
  }
  const gap = run.y - run.r - h, was = run.grounded;
  if (gap <= 0 || (was && !run.wasRamp && gap < 0.12)) {
    run.y = h + run.r;
    const l = Math.hypot(gx, 1, gs), nx = -gx / l, ny = 1 / l, ns = -gs / l;
    const vn = run.vx * nx + run.vy * ny + run.vs * ns;
    if (vn < 0) {
      const hit = -vn, b = hit > 5 ? 0.32 : 0;
      run.vx -= (1 + b) * vn * nx; run.vy -= (1 + b) * vn * ny; run.vs -= (1 + b) * vn * ns;
      if (hit > 5) run.events.push({ t: 'land', hit });
    } else if (gap > 0) { run.vx -= vn * nx; run.vy -= vn * ny; run.vs -= vn * ns; }
    run.grounded = true;
    // Rolling resistance
    let mu = 0.125 * w.drag * run.grip;
    const off = Math.abs(run.x - T.center(run.s)) - HALF;
    if (off > 0) mu *= 1 + Math.min(1.2, off * 0.3);
    run.mud = false;
    for (const q of run.patches) {
      const a = (run.x - q.x) / q.rx, b = (run.s - q.s) / q.rs;
      if (a * a + b * b < 1) {
        if (q.kind === 'mud') { mu *= 2.4; run.mud = true; }
        else { run.vs += 26 * dt; if (!q.used) { q.used = true; run.stats.boosts++; run.events.push({ t: 'boost' }); } }
      }
    }
    const v = speedOf(run);
    if (v > 0.01) {
      const f = Math.max(0, 1 - ((mu * G + 0.00015 * v * v) * dt) / v);
      run.vx *= f; run.vs *= f; run.vy *= f;
    }
  } else run.grounded = false;
  if (onRamp && !ramp.used) { ramp.used = true; run.stats.ramps++; }
  run.wasRamp = onRamp;

  movePeople(run);
  collide(run);

  while (run.ci < run.coinsList.length && run.coinsList[run.ci].s < run.s - 5) run.ci++;
  for (let i = run.ci; i < run.coinsList.length; i++) {
    const c = run.coinsList[i];
    if (c.s > run.s + 5) break;
    if (!c.got && Math.hypot(c.x - run.x, c.s - run.s, c.y - run.y) < run.r + 1.15) {
      c.got = true; run.stats.coins++; charge(run, 0.006); addCoins(run, 1); run.events.push({ t: 'coin', x: c.x, s: c.s, y: c.y });
    }
  }
  if ((run.comboT -= dt) <= 0) run.combo = 0;

  if (run.s > run.distance) {
    addCoins(run, (Math.min(run.s, w.length) - Math.min(run.distance, w.length)) * 0.07);
    run.distance = Math.min(run.s, w.length);
    run.stats.clean = Math.max(run.stats.clean, run.distance - run.cleanFrom);
  }
  if (run.s >= w.length) {
    run.finished = run.done = true; run.distance = w.length;
    run.coins += w.finishBonus; run.events.push({ t: 'finish' });
    return;
  }
  // The run ends once the rock has clearly run out of steam.
  const hv = Math.hypot(run.vx, run.vs);
  run.slow = hv < 3.5 ? run.slow + dt : 0;
  if (run.slow > 0.7 || run.time > 240) { run.done = true; run.events.push({ t: 'stop' }); }
}

// People stroll until the rock gets close, then run for it: away from its lane and down the slope.
// They are slower than the rock, so a well-timed swipe still catches them.
function movePeople(run) {
  const { T } = run, dt = DT;
  if (run.peopleOf !== run.objs) { run.peopleOf = run.objs; run.people = run.objs.filter((o) => o.amp); run.sliders = run.objs.filter((o) => o.slide); }
  for (const o of run.sliders) if (!o.broken && o.s < run.s + 280) { o.x = o.x0 + Math.sin(run.time * o.speed + o.phase) * o.slide; o.y = T.height(o.x, o.s); }
  for (const o of run.people) {
    const gap = o.s - run.s;
    if (o.broken || gap > 280 || gap < -8) continue;
    const rich = o.type === 'tycoon';
    if (!o.flee && gap > 0 && gap < 8 + run.vs * (rich ? 0.95 : 0.75) && run.vs > 4) {
      const d = o.x - T.center(o.s), away = Math.sign(o.x - run.x) || 1;
      o.flee = Math.abs(d) > 7.5 && away * d > 0 ? -away : away; // no room on that side: dash across instead
      o.v = 0; run.events.push({ t: 'flee', o });
    }
    if (o.flee && gap > -2) {
      o.v = Math.min(1, o.v + dt * 4);
      const side = (rich ? 6.2 : 4.6) * o.v, x = o.x + o.flee * side * dt, s = o.s + (rich ? 7 : 5.5) * o.v * dt;
      const i0 = run.objs.indexOf(o, run.oi);
      let blocked = false;
      for (let i = Math.max(run.oi, i0 - 6); i < Math.min(run.objs.length, i0 + 7); i++) { const q = run.objs[i]; if (!q.amp && !q.broken && Math.hypot(q.x - x, q.s - s) < q.r + o.r) blocked = true; }
      if (blocked) { o.x += o.flee * side * dt; } else { o.x = x; if (s < run.w.length - 16) o.s = s; }
      const c = T.center(o.s); o.x = clamp(o.x, c - 10.5, c + 10.5);
      for (let i = i0; i >= 0 && run.objs[i + 1]?.s < o.s; i++) { run.objs[i] = run.objs[i + 1]; run.objs[i + 1] = o; } // keep the list sorted
    } else if (!o.flee) o.x = o.x0 + Math.sin(run.time * o.speed + o.phase) * o.amp;
    o.y = T.height(o.x, o.s);
  }
}

// ---------- Kimia power ----------
// Smashing fills the meter. When it is full a tap sets off a golden shockwave and a short burst in which nothing can stop the rock.
export const KIMIA_TIME = 2.6;
const charge = (run, v) => { if (run.kimia > 0) return; const was = run.meter; run.meter = Math.min(1, was + v); if (was < 1 && run.meter === 1) run.events.push({ t: 'full' }); };
export function useKimia(run) {
  if (run.meter < 1 || run.kimia > 0 || run.done || !run.launched) return false;
  run.meter = 0; run.kimia = KIMIA_TIME; run.stats.kimia++;
  const h = Math.hypot(run.vx, run.vs) || 1, k = (h + 7 + h * 0.1) / h; run.vx *= k; run.vs = Math.max(run.vs * k, 12);
  run.events.push({ t: 'kimia' });
  for (const o of run.objs) if (!o.broken && o.s > run.s - 4 && o.s < run.s + 20 && Math.abs(o.x - run.x) < 9) smash(run, o, true);
  return true;
}
function smash(run, o, wave = false) {
  const st = run.stats, person = !!OBJECTS[o.type].person;
  o.broken = true; run.smashed++; run.combo++; run.comboT = 2;
  st.hits++; st.combo = Math.max(st.combo, run.combo); st.types[o.type] = (st.types[o.type] || 0) + 1; if (person) st.people++;
  charge(run, o.type === 'tycoon' ? 0.4 : person ? 0.14 : 0.065);
  const c = addCoins(run, (o.value || 6) * (1 + 0.1 * Math.min(10, run.combo - 1)));
  run.events.push({ t: 'smash', o, coins: c, combo: run.combo, speed: Math.hypot(run.vx, run.vs), wave });
}

function collide(run) {
  while (run.oi < run.objs.length && run.objs[run.oi].s < run.s - 8) run.oi++;
  for (let i = run.oi; i < run.objs.length; i++) {
    const o = run.objs[i];
    if (o.s > run.s + 8) break;
    if (o.broken || run.y - run.r > o.y + o.h) continue;
    const dx = run.x - o.x, ds = run.s - o.s, d = Math.hypot(dx, ds), min = o.r + run.r * 0.85;
    if (d >= min) continue;
    if (run.kimia > 0) { smash(run, o); continue; }
    const imp = impactOf(run);
    o.dmg += Math.min(0.6, imp / o.tough) * (o.cool > run.time ? 0 : 1);
    if (imp >= o.tough || o.dmg >= 1) {
      const loss = 0.003 + 0.09 * Math.pow(Math.min(1, o.tough / imp), 1.5);
      run.vx *= 1 - loss; run.vs *= 1 - loss;
      smash(run, o);
    } else {
      // Too tough: glance off to the side, keeping some forward speed so the run rarely dies on the spot.
      // Sliding sideways (instead of being pushed back) means it can never get stuck behind an object.
      if (!(o.cool > run.time)) o.side = Math.abs(dx) > 0.05 ? Math.sign(dx) : Math.sign(run.T.center(o.s) - o.x) || 1;
      run.x += o.side * Math.min(min - Math.abs(dx), 0.13);
      const before = run.vs, nx = d > 0.01 ? dx / d : o.side, ns = d > 0.01 ? ds / d : 0, vn = run.vx * nx + run.vs * ns;
      if (vn < 0 && !(o.cool > run.time)) {
        const direct = Math.max(0, -ns);                       // 1 = head-on, 0 = just a graze
        run.vs = before * (1 - 0.26 * direct);
        run.vx = o.side * Math.min(9, 3 + before * 0.2); run.vy += Math.min(4, -vn * 0.2);
        run.combo = 0; run.cleanFrom = run.distance; o.wob = 1; o.cool = run.time + 0.35;
        run.events.push({ t: 'bonk', o, hit: -vn });
      }
    }
  }
}
