// Three small goals at a time. Finishing one pays coins and brings a new one.
import { OBJECTS, WORLDS } from './data.js';

const TYPES = Object.keys(OBJECTS);
const s1 = (n, one, many) => (n === 1 ? one : many);
const NAMES = {
  crate: 'crates', hay: 'hay bales', fence: 'fences', sign: 'signs', beehive: 'beehives', barrel: 'barrels', scarecrow: 'scarecrows', sapling: 'young trees', pot: 'pots', cactus: 'cacti', minecart: 'mine carts',
  sled: 'sleds', skirack: 'ski racks', snowman: 'snowmen', pine: 'pine trees', mailbox: 'mailboxes', bike: 'bikes', flowercart: 'flower carts', stall: 'market stalls', lamppost: 'lamp posts',
  cone: 'traffic cones', bin: 'bins', scooter: 'scooters', vending: 'vending machines', lollipop: 'lollipops', gumdrop: 'gumdrops', candycane: 'candy canes', cupcake: 'cupcakes', donut: 'donuts',
  brazier: 'fire bowls', totem: 'totems', obsidian: 'black rocks', crystal: 'crystals', idol: 'stone heads',
};
// Saved goals refer to kinds by position in this list, so only add new ones at the end.
// n: [first target, extra per tier, highest]. sum: progress adds up over several runs.
const KINDS = [
  { id: 'hits', n: [10, 3, 60], text: (n) => `Smash ${n} things in one run` },
  { id: 'people', n: [2, 0.4, 7], text: (n) => `Bump ${n} ${s1(n, 'person', 'people')} in one run` },
  { id: 'coins', n: [15, 4, 80], text: (n) => `Grab ${n} coins in one run` },
  { id: 'combo', n: [4, 0.7, 16], text: (n) => `Smash ${n} in a row` },
  { id: 'ramps', n: [1, 0.2, 3], text: (n) => `Take ${n} ${s1(n, 'ramp', 'ramps')} in one run` },
  { id: 'boosts', n: [1, 0.15, 2], text: (n) => `Hit ${n} boost ${s1(n, 'strip', 'strips')} in one run` },
  { id: 'kimia', n: [1, 0.25, 4], text: (n) => `Use Kimia power ${n === 1 ? 'once' : `${n}×`} in one run` },
  { id: 'clean', n: [150, 40, 800], text: (n) => `Roll ${n} m without a bonk` },
  { id: 'dist', n: [300, 100, 2500], text: (n) => `Roll ${n} m in one run` },
  { id: 'type', n: [5, 1, 25], sum: true, text: (n, o) => `Smash ${n} ${NAMES[o]}` },
  { id: 'rich', n: [1, 0, 1], sum: true, text: () => 'Bump the businessman' },
  { id: 'finish', n: [1, 0, 1], sum: true, text: () => 'Finish any slope' },
];
const topWorld = (s) => { let i = 0; while (i < WORLDS.length - 1 && s.finished[i] > 0) i++; return i; };
const pseudo = (a) => { const x = Math.sin(a * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); };

function make(s) {
  const no = s.goalNo++, top = topWorld(s), tier = Math.floor(s.goalsDone / 3) + top * 2, used = s.goals.map((g) => g.k);
  let k = [0, 2, 1][no] ?? Math.floor(pseudo(no) * KINDS.length);
  const bad = (i) => used.includes(i) || (KINDS[i].id === 'finish' && s.goalsDone < 4) || (KINDS[i].id === 'dist' && Math.max(...s.best) < 100);
  while (bad(k)) k = (k + 1) % KINDS.length;
  const q = KINDS[k], g = { k, n: Math.min(q.n[2], Math.floor(q.n[0] + q.n[1] * tier)), have: 0 };
  if (q.id === 'dist') g.n = Math.max(150, Math.min(g.n, Math.ceil((Math.max(...s.best) * 1.15) / 50) * 50, WORLDS[top].length));
  if (q.id === 'type') { const w = WORLDS[top], a = [...new Set([...w.easy, ...w.mid])].filter((o) => NAMES[o]); g.o = a[Math.floor(pseudo(no + 0.5) * a.length)]; }
  return g;
}
export function fillGoals(s) { while (s.goals.length < 3) s.goals.push(make(s)); return s; }
export const goalText = (g) => KINDS[g.k].text(g.n, g.o);
export function goalReward(s) {
  const c = 25 * WORLDS[topWorld(s)].coinMul * (1 + 0.12 * s.levels.earnings) * Math.min(2, 1 + s.goalsDone * 0.03);
  return c < 100 ? Math.round(c / 5) * 5 : Math.round(c / 10) * 10;
}
// How far a goal is, counting the current run
export function goalProgress(g, run) {
  const q = KINDS[g.k], st = run?.stats; let v = 0;
  if (st) v = q.id === 'type' ? st.types[g.o] || 0 : q.id === 'rich' ? st.types.tycoon || 0 : q.id === 'finish' ? +run.finished : q.id === 'dist' ? Math.floor(run.distance) : Math.floor(st[q.id]);
  return Math.min(g.n, (q.sum ? g.have : 0) + v);
}
// After a run: pays finished goals, keeps running totals and brings in new goals. Returns what the summary shows.
export function settleGoals(s, run) {
  const reward = goalReward(s), out = s.goals.map((g) => ({ text: goalText(g), n: g.n, have: goalProgress(g, run), done: goalProgress(g, run) >= g.n, reward }));
  s.goals = s.goals.filter((g, i) => { if (KINDS[g.k].sum) g.have = out[i].have; if (out[i].done) { s.coins += reward; s.goalsDone++; } return !out[i].done; });
  fillGoals(s);
  return out;
}
export function swapGoal(s, i) {
  if (!s.goals[i]) return;
  const fresh = make(s); s.goals[i] = fresh; // made while the old one still counts, so it never comes straight back
}
const int = (x, max) => (Number.isFinite(x) ? Math.min(max, Math.max(0, Math.floor(x))) : 0);
export function cleanGoals(s, raw) {
  s.goalNo = int(raw.goalNo, 1e6); s.goalsDone = int(raw.goalsDone, 1e6); s.goals = [];
  for (const g of Array.isArray(raw.goals) ? raw.goals : []) {
    const q = KINDS[g?.k]; if (!q || s.goals.length === 3 || s.goals.some((x) => x.k === g.k) || (q.id === 'type' && !NAMES[g.o])) continue;
    const n = Math.max(1, int(g.n, q.n[2])), c = { k: g.k, n, have: q.sum ? int(g.have, n - 1) : 0 };
    if (q.id === 'type') c.o = g.o;
    s.goals.push(c);
  }
  fillGoals(s);
}
export const packGoals = (s) => [s.goalNo, s.goalsDone, ...s.goals.flatMap((g) => [g.k, g.n, g.have, Math.max(0, TYPES.indexOf(g.o))])];
export function unpackGoals(f) {
  if (!f) return {};
  const goals = []; for (let i = 2; i + 3 < f.length; i += 4) goals.push({ k: f[i], n: f[i + 1], have: f[i + 2], o: TYPES[f[i + 3]] });
  return { goalNo: f[0], goalsDone: f[1], goals };
}
