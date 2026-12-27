// Plays the game with a simple bot to check pacing. Usage: node scripts/balance.js [skill 0..1 for a full log]
import { WORLDS, MAX_LEVEL } from '../src/data.js';
import { newSave, bankRun, buyUpgrade, price, worldUnlocked } from '../src/economy.js';
import { createRun, launch, step, useKimia, impactOf, rng, HALF } from '../src/sim.js';

export function botSteer(run, skill, R) {
  const c = run.T.center(run.s + 14); let best = -1e9, bx = c;
  for (let o = -10; o <= 10; o += 2) {
    const x = c + o; let v = -Math.abs(x - run.x) * 0.12 - Math.abs(o) * 0.03;
    for (let i = run.oi; i < run.objs.length; i++) {
      const q = run.objs[i]; if (q.s > run.s + 34) break;
      if (q.broken || q.s < run.s + 1 || Math.abs(q.x - x) > q.r + run.r) continue;
      v += impactOf(run) > q.tough ? q.value * 0.5 : -14;
    }
    for (let i = run.ci; i < run.coinsList.length; i++) { const q = run.coinsList[i]; if (q.s > run.s + 30) break; if (!q.got && q.s > run.s && Math.abs(q.x - x) < 1.6) v += 0.8; }
    for (const q of run.patches) if (q.s > run.s && q.s < run.s + 30 && Math.abs(q.x - x) < q.rx) v += q.kind === 'mud' ? -5 : 6;
    v += (R() - 0.5) * 26 * (1 - skill);
    if (v > best) { best = v; bx = x; }
  }
  return Math.max(-1, Math.min(1, (bx - run.x) / 3));
}
export function playRun(save, skill, seed) {
  const run = createRun({ world: save.world, levels: { ...save.levels }, seed }), R = rng(seed + 5);
  launch(run, 0.85 + skill * 0.15, 0);
  for (let i = 0; !run.done; i++) { if (i % 24 === 0) { run.steer = botSteer(run, skill, R); if (run.meter === 1 && R() < 0.05 + skill * 0.3) useKimia(run); } step(run); run.events.length = 0; }
  return run;
}
export function campaign(skill, seed0 = 1, log = false, maxRuns = 420) {
  const s = newSave(), out = { perWorld: WORLDS.map(() => 0), secs: 0, kimia: 0, goals: 0, dry: 0, runs: 0, drought: 0 }; let since = 0;
  while (s.finished.at(-1) === 0 && out.runs < maxRuns) {
    const run = playRun(s, skill, seed0 * 1000 + out.runs), res = bankRun(s, run);
    out.runs++; out.perWorld[run.world]++; out.secs += run.time; out.kimia += run.stats.kimia; out.goals = s.goalsDone; if (run.finished && !out.at) out.at = []; if (res.firstFinish) out.at.push(Object.values(s.levels).join('/'));
    let n = 0;
    for (;;) {
      const k = ['launcher', 'rock', 'earnings'].sort((a, b) => price(a, s.levels[a]) - price(b, s.levels[b]))[0];
      if (!buyUpgrade(s, k)) break; n++;
    }
    if (!n && Object.values(s.levels).some((l) => l < MAX_LEVEL)) { out.dry++; out.drought = Math.max(out.drought, ++since); } else since = 0;
    if (log) console.log(`#${out.runs} ${WORLDS[run.world].name} ${res.dist}m ${run.time.toFixed(0)}s +${res.coins} smash ${res.smashed} bought ${n} lv ${Object.values(s.levels)}${res.finished ? ' FINISH' : ''}`);
    while (s.world < WORLDS.length - 1 && worldUnlocked(s, s.world + 1)) s.world++;
  }
  out.levels = s.levels; out.done = s.finished.at(-1) > 0;
  return out;
}
if (process.argv[1].endsWith('balance.js')) {
  const [skill, seed] = process.argv.slice(2);
  if (seed) console.log(skill, seed, JSON.stringify(campaign(+skill, +seed)));
  else if (skill) campaign(+skill, 1, true);
  else { // several players at once, one process each
    const { spawn } = await import('node:child_process');
    for (const k of [0, 0.5, 1]) for (const q of [1, 2]) spawn(process.execPath, [process.argv[1], k, q], { stdio: 'inherit' });
  }
}
