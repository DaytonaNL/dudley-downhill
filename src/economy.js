import { UPGRADES, MAX_LEVEL, WORLDS, SKINS } from './data.js';
import { fillGoals, settleGoals, cleanGoals, packGoals, unpackGoals } from './goals.js';

// Upgrades past level 30 (for the later slopes) grow more gently, so the rock stays steerable and the slopes stay hard.
const lo = (l) => Math.min(l, 30), hi = (l) => Math.max(0, l - 30);
export const launchSpeed = (lvl) => 16 + 1.5 * lo(lvl) + 0.8 * hi(lvl);                      // m/s at full pull
export const rockPower = (lvl) => Math.pow(1.135, lo(lvl)) * Math.pow(1.1, hi(lvl));       // impact strength at 20 m/s
export const rockRadius = (lvl) => 0.9 + 0.043 * lo(lvl) + 0.008 * hi(lvl);                 // metres
export const rockGrip = (lvl) => 1 / (1 + 0.024 * lo(lvl) + 0.009 * hi(lvl));            // heavier rocks lose less speed
export const earnMul = (lvl) => 1 + 0.12 * lvl;

const LATE = 1.15; // price growth per level past 30
export function price(kind, lvl) {
  if (lvl >= MAX_LEVEL) return Infinity;
  const u = UPGRADES[kind];
  const p = u.base * Math.pow(u.growth, lo(lvl)) * Math.pow(LATE, hi(lvl));
  return p < 100 ? Math.round(p) : Math.round(p / 5) * 5;
}

export function effectText(kind, lvl) {
  if (kind === 'launcher') return `${Math.round(launchSpeed(lvl) * 3.6)} km/h`;
  if (kind === 'rock') return `${Math.round(rockPower(lvl) * 10)} power`;
  return `×${earnMul(lvl).toFixed(2)} coins`;
}

export function newSave() {
  return fillGoals({
    v: 1, coins: 0, levels: { launcher: 0, rock: 0, earnings: 0 }, world: 0,
    best: WORLDS.map(() => 0), finished: WORLDS.map(() => 0), runs: 0, smashed: 0,
    skins: ['granite'], skin: 'granite', sound: true, buzz: true, seenSummary: false, pending: 0,
    goals: [], goalNo: 0, goalsDone: 0,
  });
}

const int = (x, max = 1e12) => (Number.isFinite(x) ? Math.min(max, Math.max(0, Math.floor(x))) : 0);

// Accepts anything (old, damaged or hand-edited data) and always returns a playable save.
export function cleanSave(raw) {
  const s = newSave();
  if (!raw || typeof raw !== 'object') return s;
  s.coins = int(raw.coins) + int(raw.pending);
  for (const k in s.levels) s.levels[k] = int(raw.levels?.[k], MAX_LEVEL);
  WORLDS.forEach((w, i) => {
    s.best[i] = int(raw.best?.[i], w.length);
    s.finished[i] = int(raw.finished?.[i]);
  });
  s.runs = int(raw.runs); s.smashed = int(raw.smashed);
  s.skins = SKINS.filter((k) => k.price === 0 || (Array.isArray(raw.skins) && raw.skins.includes(k.id))).map((k) => k.id);
  s.skin = s.skins.includes(raw.skin) ? raw.skin : 'granite';
  s.world = int(raw.world, WORLDS.length - 1);
  if (!worldUnlocked(s, s.world)) s.world = 0;
  s.sound = raw.sound !== false; s.buzz = raw.buzz !== false; s.seenSummary = !!raw.seenSummary;
  cleanGoals(s, raw);
  return s;
}

export const worldUnlocked = (s, i) => i === 0 || s.finished[i - 1] > 0;

export function buyUpgrade(s, kind) {
  const p = price(kind, s.levels[kind]);
  if (s.coins < p) return false;
  s.coins -= p; s.levels[kind]++;
  return true;
}

export function buySkin(s, id) {
  const k = SKINS.find((x) => x.id === id);
  if (!k) return false;
  if (!s.skins.includes(id)) {
    if (s.coins < k.price) return false;
    s.coins -= k.price; s.skins.push(id);
  }
  s.skin = id;
  return true;
}

// Adds a finished run to the save and returns what the summary shows.
export function bankRun(s, run) {
  const w = run.world, dist = Math.floor(run.distance);
  const record = dist > s.best[w];
  const firstFinish = run.finished && !s.finished[w];
  const coins = Math.round(run.coins), goals = settleGoals(s, run);
  s.coins += coins; s.pending = 0; s.runs++; s.smashed += run.smashed;
  s.best[w] = Math.max(s.best[w], dist);
  if (run.finished) s.finished[w]++;
  return { dist, coins, smashed: run.smashed, best: s.best[w], record, finished: run.finished, firstFinish, goals };
}

const KEY = 'dudley-downhill-save';
export function load(store) {
  let text = null;
  try { text = store.getItem(KEY); return cleanSave(JSON.parse(text)); } catch {
    // Unreadable save: set it aside instead of overwriting it
    if (text) try { store.setItem(`${KEY}-unreadable`, text); } catch { /* storage is full */ }
    return newSave();
  }
}
export function persist(store, s) {
  try { store.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}
// Short progress code, e.g. DUDLEY-rs-5.4.3-1-... Order of skins in CODE_SKINS must never change; add new ones at the end.
const CODE_SKINS = ['granite', 'mossy', 'melon', 'cookie', 'lava', 'glacier', 'galaxy', 'gold', 'bubblegum'];
const b36 = (n) => Math.floor(n).toString(36), un = (t) => parseInt(t, 36);
const check = (t) => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) % 46649; return b36(h); };
export function exportCode(s) {
  const l = s.levels, mask = s.skins.reduce((m, k) => m | (1 << CODE_SKINS.indexOf(k)), 0);
  const body = [s.coins + s.pending, [l.launcher, l.rock, l.earnings], s.world, s.best, s.finished, s.runs, s.smashed, mask, CODE_SKINS.indexOf(s.skin), packGoals(s)].map((v) => [].concat(v).map(b36).join('.')).join('-');
  return `DUDLEY-${body}-${check(body)}`;
}
export function importCode(code) {
  code = String(code).replace(/\s/g, '');
  const m = /^dudley-(.+)-([0-9a-z]+)$/i.exec(code);
  if (m) {
    const body = m[1].toLowerCase(), f = body.split('-').map((p) => p.split('.').map(un));
    if (check(body) !== m[2].toLowerCase() || f.length < 9) return null;
    const [[coins], [launcher, rock, earnings], [world], best, finished, [runs], [smashed], [mask], [skin], goals] = f; // codes from before the goals have 9 parts
    return cleanSave({ ...unpackGoals(goals), coins, levels: { launcher, rock, earnings }, world, best, finished, runs, smashed, skins: CODE_SKINS.filter((_, i) => mask & (1 << i)), skin: CODE_SKINS[skin], seenSummary: runs > 0 });
  }
  try { // codes from the first version
    const raw = JSON.parse(atob(code));
    return raw && raw.v === 1 && raw.levels ? cleanSave(raw) : null;
  } catch { return null; }
}
