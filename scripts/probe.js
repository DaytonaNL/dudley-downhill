import { newSave } from '../src/economy.js';
import { createRun, launch, step, rng } from '../src/sim.js';
import { botSteer } from './balance.js';
const [lv = 8, skill = 0.7, world = 0] = process.argv.slice(2).map(Number);
for (let seed = 1; seed <= 8; seed++) {
  const s = newSave(); s.world = world; for (const k in s.levels) s.levels[k] = lv;
  const run = createRun({ world, levels: s.levels, seed }), R = rng(seed);
  launch(run, 0.95, 0); let out = '', nx = 0;
  for (let i = 0; !run.done; i++) {
    if (i % 24 === 0) run.steer = botSteer(run, skill, R); step(run);
    for (const e of run.events) if (e.t === 'bonk') out += ` [${e.o.type}@${e.o.s | 0} v${run.vs.toFixed(0)}]`;
    run.events.length = 0;
    if (run.s > nx) { out += ` ${nx}:${run.vs.toFixed(0)}`; nx += 60; }
  }
  console.log(seed, run.distance | 0, run.time.toFixed(0) + 's', 'smash', run.smashed, out);
}
