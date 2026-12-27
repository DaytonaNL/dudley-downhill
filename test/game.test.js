import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS, SKINS, MAX_LEVEL } from '../src/data.js';
import * as eco from '../src/economy.js';
import { createRun, launch, step, buildLayout, terrain, QUICK_PULL, useKimia } from '../src/sim.js';
import { goalProgress, settleGoals, swapGoal } from '../src/goals.js';
import { campaign, playRun } from '../scripts/balance.js';

const finish = (run, steer = () => 0) => { while (!run.done) { run.steer = steer(run); step(run); run.events.length = 0; } return run; };
const fresh = (world, l, seed) => createRun({ world, levels: { launcher: l, rock: l, earnings: l }, seed });

test('the same launch always gives the same run', () => {
  const go = () => { const r = fresh(0, 4, 9); launch(r, 0.9, 0.2); return finish(r); };
  const a = go(), b = go();
  assert.equal(a.distance, b.distance); assert.equal(a.coins, b.coins);
});
test('every run ends, stays on the slope and has sane numbers', () => {
  for (const w of WORLDS.keys()) for (const l of [0, 12, 30, 60]) for (const dir of [-1, 0, 1]) {
    const r = fresh(w, l, l + 3); launch(r, 1, dir);
    while (!r.done) { r.steer = dir; step(r); assert.ok(Number.isFinite(r.x + r.y + r.s + r.vs)); assert.ok(Math.abs(r.x - r.T.center(r.s)) < 90, `off the slope: ${w}/${l}/${dir}`); r.events.length = 0; }
    assert.ok(r.time < 240, 'run got stuck');
  }
});
test('the very first quick launch buys an upgrade without steering', () => {
  const s = eco.newSave(), r = createRun({ world: 0, levels: s.levels, seed: 1 }); launch(r, QUICK_PULL, 0); finish(r); eco.bankRun(s, r);
  assert.ok(s.coins >= eco.price('launcher', 0), `only ${s.coins} coins`);
});
test('a full pull beats the quick launch, and upgrades go farther', () => {
  const avg = (l, pull) => { let t = 0; for (let i = 1; i <= 12; i++) { const r = fresh(0, l, i); launch(r, pull, 0); t += finish(r).distance; } return t / 12; };
  assert.ok(avg(3, 1) > avg(3, QUICK_PULL)); assert.ok(avg(8, 1) > avg(0, 1) * 1.2);
});
test('bumpers never trap the rock and never break', () => {
  const r = fresh(0, 30, 1), T = terrain(0); launch(r, 1, 0);
  const x = T.center(100); r.objs = [{ type: 'bumper', x, s: 100, y: T.height(x, 100), r: 1.7, h: 2.8, tough: Infinity, value: 0, dmg: 0, wob: 0 }]; r.oi = 0; r.ramps = []; r.patches = [];
  Object.assign(r, { x, s: 90, y: T.height(x, 90) + r.r, vs: 25, vx: 0, vy: 0 }); finish(r);
  assert.ok(r.distance > 150); assert.equal(r.objs[0].broken, undefined);
});
test('layouts have room to pass and vary between runs', () => {
  WORLDS.forEach((w, i) => {
    const a = buildLayout(i, 1), b = buildLayout(i, 2); assert.notDeepEqual(a.objs.map((o) => o.s), b.objs.map((o) => o.s)); assert.ok(a.objs.length > 60 && a.coinsList.length > 60);
    const T = terrain(i);
    for (const seed of [1, 2, 3, 4, 5]) { const { objs } = buildLayout(i, seed); for (let s = 50; s < w.length; s += 4) {
      const wall = objs.filter((o) => o.tough === Infinity && Math.abs(o.s - s) < 4); let free = 0;
      for (let d = -11; d <= 11; d++) if (wall.every((o) => Math.abs(o.x - T.center(s) - d) > o.r + 1)) free++;
      assert.ok(free >= 3, `${w.name} blocked at ${s}`);
    } }
  });
});
test('people appear in every run, the tycoon only sometimes, and pays more', () => {
  let rich = 0;
  for (let i = 0; i < 60; i++) { const { objs } = buildLayout(i % WORLDS.length, i + 1); assert.ok(objs.filter((o) => o.amp).length >= 5); const k = objs.filter((o) => o.type === 'tycoon'); assert.ok(k.length <= 1); rich += k.length; }
  assert.ok(rich > 8 && rich < 35, `${rich} rich in 60 runs`);
  const hit = (type) => { const r = fresh(0, 3, 1), T = r.T, x = T.center(100); r.objs = [{ type, x, x0: x, s: 100, y: T.height(x, 100), r: 0.8, h: 2.3, tough: 0.2, value: type === 'tycoon' ? 40 : 5, dmg: 0, wob: 0, amp: 0, speed: 1, phase: 0 }]; r.coinsList = []; r.ramps = []; r.patches = []; r.launched = true; Object.assign(r, { x, s: 90, distance: 90, y: T.height(x, 90) + r.r, vs: 20 }); while (!r.objs[0].broken && !r.done) step(r); assert.ok(r.objs[0].broken); return r.coins; };
  assert.ok(hit('tycoon') > hit('hiker') * 5);
});
test('people run away from the rock, stay on the path and can still be caught', () => {
  let dodged = 0, caught = 0, fled = 0;
  for (let seed = 1; seed <= 25; seed++) for (const chase of [false, true]) {
    const r = fresh(0, 8, seed); launch(r, 1, 0);
    while (!r.done) {
      const o = r.people?.find((q) => !q.broken && q.s > r.s && q.s < r.s + 25);
      r.steer = chase && o ? Math.max(-1, Math.min(1, (o.x + o.flee * 1 - r.x) / 1.5 || 0)) : 0; step(r);
      for (const e of r.events) if (e.t === 'flee') fled++; else if (e.t === 'smash' && e.o.amp) chase ? caught++ : dodged--;
      r.events.length = 0;
      for (const q of r.people) assert.ok(Math.abs(q.x - r.T.center(q.s)) < 11, 'left the path');
    }
    for (let i = 1; i < r.objs.length; i++) assert.ok(r.objs[i].s >= r.objs[i - 1].s, 'order broken');
  }
  console.log('fled', fled, 'caught by chasing', caught, 'hit by accident', -dodged);
  assert.ok(fled > 40); assert.ok(caught > -dodged * 1.5 && caught > 15);
});
test('buying: price is charged, levels cap, skins are kept', () => {
  const s = eco.newSave(); assert.equal(eco.buyUpgrade(s, 'rock'), false);
  s.coins = 18; assert.equal(eco.buyUpgrade(s, 'rock'), true); assert.deepEqual([s.coins, s.levels.rock], [0, 1]);
  s.levels.rock = MAX_LEVEL; s.coins = 1e11; assert.equal(eco.buyUpgrade(s, 'rock'), false);
  for (const k of SKINS) assert.ok(eco.buySkin(s, k.id)); const c = s.coins; eco.buySkin(s, 'mossy'); assert.equal(s.coins, c);
});
test('damaged saves never break the game and progress codes round-trip', () => {
  for (const bad of [null, 5, 'x', {}, { coins: -5, levels: { rock: 'a', launcher: 999 }, best: 3, world: 9, skin: 'nope' }, { coins: NaN, skins: 7 }]) {
    const s = eco.cleanSave(bad); assert.ok(s.coins >= 0 && s.levels.launcher <= MAX_LEVEL && s.world === 0 && s.skin === 'granite'); fresh(s.world, s.levels.rock, 1);
  }
  const s = eco.newSave(); s.coins = 77; s.pending = 5; s.finished[0] = 1; s.world = 1;
  s.levels.rock = 17; s.best = WORLDS.map((w, i) => [1200, 640][i] || 0); for (const k of SKINS) if (k.price && k.id !== 'gold') s.skins.push(k.id); s.skin = 'bubblegum'; s.runs = 40;
  const code = eco.exportCode(s), t = eco.importCode(` ${code}\n`); assert.ok(code.length < 150, code); assert.equal(t.coins, 82); assert.equal(t.world, 1);
  assert.deepEqual([t.levels, t.best, t.finished, t.skins, t.skin], [s.levels, s.best, s.finished, SKINS.map((k) => k.id).filter((k) => k !== 'gold'), 'bubblegum']);
  assert.equal(eco.importCode(code.replace('DUDLEY-2a', 'DUDLEY-zz')), null, 'typos are caught'); assert.equal(eco.importCode(btoa(JSON.stringify(s))).coins, 82, 'old codes still work'); assert.equal(eco.importCode('garbage'), null);
});
test('pacing: a casual player finishes all slopes and can nearly always buy something', () => {
  const r = campaign(0.5, 1); console.log(JSON.stringify(r));
  assert.ok(r.done); assert.ok(r.perWorld[0] >= 8 && r.perWorld[0] <= 45); assert.ok(r.runs < 260, `${r.runs} runs`); assert.ok(r.dry / r.runs < 0.3); assert.ok(r.drought <= 5);
});

test('every new slope is harder than the one before with the same rock', () => {
  const share = (w, l) => { let d = 0; for (let i = 1; i <= 10; i++) d += playRun({ world: w, levels: { launcher: l, rock: l, earnings: 0 } }, 0.5, i * 7).distance; return d / 10 / WORLDS[w].length; };
  const at = WORLDS.map((_, w) => share(w, 35)); console.log(at.map((x) => x.toFixed(2)).join(' '));
  for (let w = 2; w < WORLDS.length; w++) assert.ok(at[w] < at[w - 1], `${WORLDS[w].name} is not harder`);
  assert.ok(share(6, 60) < 0.9, 'the last slope stays a challenge with everything maxed');
});
test('Kimia power needs a full meter, clears bumpers, then wears off; scenery is never an obstacle', () => {
  const r = fresh(0, 5, 2), T = r.T; launch(r, 1, 0); assert.equal(useKimia(r), false);
  const x = T.center(100), wall = (s) => ({ type: 'bumper', x, s, y: T.height(x, s), r: 1.7, h: 2.8, tough: Infinity, value: 0, dmg: 0, wob: 0 });
  r.objs = [wall(100), wall(115), wall(260)]; r.oi = 0; r.ramps = []; r.patches = []; r.coinsList = []; Object.assign(r, { x, s: 85, y: T.height(x, 85) + r.r, vs: 25, vx: 0, vy: 0, meter: 1 });
  assert.equal(useKimia(r), true); assert.equal(r.meter, 0); assert.equal(useKimia(r), false); assert.ok(r.objs[0].broken); for (let i = 0; i < 240; i++) step(r); assert.ok(r.objs[1].broken); assert.ok(r.kimia > 0); for (let i = 0; i < 100; i++) step(r); assert.equal(r.kimia, 0); assert.ok(!r.objs[2].broken);
  WORLDS.forEach((w, i) => { const t = terrain(i); assert.ok(t.landmarks.length >= 6); for (const q of t.landmarks) { assert.ok(Math.abs(q.d) - q.width / 2 >= 16.9); assert.ok(q.s < w.length); } });
  WORLDS.forEach((_, i) => assert.equal(new Set(terrain(i).landmarks.map((q) => q.name)).size, 11, 'every slope shows all the scenery'));
});
test('three goals: finishing one pays once and brings a new one', () => {
  const s = eco.newSave(); assert.equal(s.goals.length, 3);
  for (let i = 0; i < 400; i++) {
    const g = s.goals[i % 3], r = fresh(0, 3, 1); r.finished = true; r.distance = 1e5; for (const k of ['hits', 'people', 'coins', 'combo', 'ramps', 'boosts', 'kimia', 'clean']) r.stats[k] = 1e5; if (g.o) r.stats.types[g.o] = 1e5; r.stats.types.tycoon = 1;
    const c = s.coins, out = settleGoals(s, r), n = out.filter((x) => x.done).length; assert.ok(n >= 1); assert.equal(s.coins, c + n * out[0].reward); assert.equal(s.goals.length, 3); assert.equal(new Set(s.goals.map((x) => x.k)).size, 3); assert.ok(!s.goals.includes(g));
    const old = s.goals[0]; swapGoal(s, 0); assert.notEqual(s.goals[0].k, old.k); if (i % 9 === 0) { s.finished = s.finished.map((_, j) => +(j < i / 60)); const back = eco.importCode(eco.exportCode(s)); assert.deepEqual(back.goals, s.goals); assert.equal(back.goalsDone, s.goalsDone); }
  }
  const sum = eco.newSave(); sum.goals[0] = { k: 9, n: 5, have: 3, o: 'crate' }; const r = fresh(0, 3, 1); r.stats.types.crate = 1; settleGoals(sum, r); assert.equal(sum.goals[0].have, 4); assert.equal(goalProgress(sum.goals[0]), 4);
});
test('saves and codes from before this update keep everything', () => {
  const old = { v: 1, coins: 4321, levels: { launcher: 30, rock: 28, earnings: 25 }, world: 2, best: [1200, 1800, 2400], finished: [3, 2, 1], runs: 90, smashed: 1500, skins: ['granite', 'lava'], skin: 'lava', sound: false, buzz: true, seenSummary: true, pending: 9 };
  for (const s of [eco.cleanSave(old), eco.importCode(btoa(JSON.stringify(old)))]) { assert.equal(s.coins, 4330); assert.deepEqual(s.levels, old.levels); assert.deepEqual(s.best, [1200, 1800, 2400, 0, 0, 0, 0]); assert.equal(s.skin, 'lava'); assert.equal(s.goals.length, 3); assert.ok(eco.worldUnlocked(s, 3)); assert.ok(!eco.worldUnlocked(s, 4)); }
});
