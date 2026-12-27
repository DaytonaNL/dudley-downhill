// Plays the built game in a phone-sized browser and saves screenshots to shots/. Usage: node scripts/shots.js [url]
import { devices } from 'playwright-core';
import { launchBrowser } from './browser.js';
import { mkdirSync } from 'node:fs';
const url = process.argv[2] || 'http://localhost:4173/';
mkdirSync('shots', { recursive: true });
const b = await launchBrowser();
const errors = [];
async function open(opts = {}) {
  const c = await b.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined, ...opts }), p = await c.newPage();
  p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && errors.push(m.text()));
  await p.goto(url + '#debug'); await p.waitForTimeout(1200); return p;
}
const patch = (p, w, extra = {}) => p.evaluate(([w, extra]) => { const s = __game.save; s.coins = 3000; s.world = w; s.runs = 20; s.finished = s.finished.map((_, i) => +(i < w)); s.best = s.best.map((_, i) => (i < w ? 9999 : 300)); const l = [9, 17, 26, 33, 41, 49, 56][w]; s.levels = { launcher: l, rock: l, earnings: l }; Object.assign(s, extra); __game.save = s; }, [w, extra]);
async function firstRun() {
  const p = await open(); await p.screenshot({ path: 'shots/01-menu.png' });
  const f = (t, x, y) => p.evaluate(([t, x, y]) => document.getElementById('c').dispatchEvent(new PointerEvent(t, { pointerId: 5, clientX: x, clientY: y, bubbles: true })), [t, x, y]);
  await f('pointerdown', 195, 300); await f('pointermove', 180, 420); await p.waitForTimeout(400); await p.screenshot({ path: 'shots/02-aim.png' }); await f('pointerup', 180, 420);
  await p.waitForTimeout(2500); await p.screenshot({ path: 'shots/03-run.png' });
  await p.waitForFunction(() => __game.mode === 'result', null, { timeout: 60000 }); await p.waitForTimeout(1100); await p.screenshot({ path: 'shots/04-result.png' });
}
async function world(w) {
  const p = await open(); await patch(p, w); await p.waitForTimeout(500); await p.screenshot({ path: `shots/w${w}-a.png` });
  await p.evaluate(() => __game.start(1, 0));
  for (const i of ['b', 'c', 'd']) { await p.waitForTimeout(2300); await p.screenshot({ path: `shots/w${w}-${i}.png` }); }
  // Drop the rock just before the finish to check the ending
  await p.evaluate(() => { const r = __game.run; r.done = false; r.s = r.distance = r.w.length - 75; r.x = r.T.center(r.s); r.y = r.T.height(r.x, r.s) + r.r; r.vs = 34; r.vx = r.vy = 0; r.oi = r.ci = 0; });
  await p.waitForTimeout(1300); await p.screenshot({ path: `shots/w${w}-e.png` }); await p.waitForTimeout(1500); await p.screenshot({ path: `shots/w${w}-f.png` });
}
async function people(w) {
  const p = await open(); await patch(p, w, { skin: 'bubblegum', skins: ['granite', 'bubblegum'], runs: 9 }); await p.waitForTimeout(400); await p.screenshot({ path: `shots/x${w}-a.png` });
  await p.evaluate(() => { const r = __game.run, T = r.T; r.objs = r.objs.filter((o) => o.s > 130); [r.w.person, 'tycoon'].forEach((type, i) => { const s = 95 + i * 6, x = T.center(s) + (i ? 3.4 : -2); r.objs.unshift({ type, x, x0: x, s, y: T.height(x, s), r: 0.9, h: 2.4, tough: 0.2, value: i ? 40 : 5, rot: 0, dmg: 0, wob: 0, amp: 0.3, speed: 1, phase: 0 }); }); r.objs.sort((a, b) => a.s - b.s); r.coinsList = [];
    __game.start(1, 0); Object.assign(r, { s: 78, x: T.center(95) - 1, y: T.height(T.center(95) - 1, 78) + r.r, vs: 18, vx: 0, vy: 0 }); });
  for (const [i, t] of [['b', 250], ['c', 650], ['d', 500], ['e', 500]]) { await p.waitForTimeout(t); await p.screenshot({ path: `shots/x${w}-${i}.png` }); }
}
async function screens() {
  const p = await open(); await patch(p, 0, { skin: 'lava', skins: ['granite', 'lava'] }); await p.waitForTimeout(300); await p.screenshot({ path: 'shots/05-lava.png' });
  await p.click('#skinsBtn'); await p.waitForTimeout(500); await p.screenshot({ path: 'shots/06-skins.png' }); await p.click('[data-a=close]'); await p.click('#setBtn'); await p.screenshot({ path: 'shots/08-settings.png' });
  const s = await open({ viewport: { width: 320, height: 568 } }); await s.screenshot({ path: 'shots/09-small.png' });
  const l = await open({ viewport: { width: 740, height: 360 } }); await l.screenshot({ path: 'shots/10-landscape.png' }); await l.click('#launchBtn'); await l.waitForTimeout(2500); await l.screenshot({ path: 'shots/11-landscape.png' });
}
// A few pages at a time, so they keep running at full speed
for (const group of [[firstRun, () => world(0), screens], [1, 2, 3].map((w) => () => world(w)), [4, 5, 6].map((w) => () => world(w)), [0, 1, 2, 3].map((w) => () => people(w)), [4, 5, 6].map((w) => () => people(w))]) await Promise.all(group.map((f) => f()));
console.log('errors:', [...new Set(errors)]); 
// Contact sheets, for a quick look at everything
import { readdirSync, readFileSync } from 'node:fs';
const all = readdirSync('shots').filter((f) => /^(0|w|x|1)/.test(f)).sort(), sheet = await b.newPage({ viewport: { width: 1500, height: 900 } });
for (let i = 0; i < all.length; i += 6) {
  await sheet.setContent(`<body style="margin:0;display:flex;gap:6px;background:#222">${all.slice(i, i + 6).map((f) => `<img style="height:540px;max-width:400px;object-fit:contain" src="data:image/png;base64,${readFileSync(`shots/${f}`, 'base64')}">`).join('')}`);
  await sheet.waitForTimeout(200); await sheet.screenshot({ path: `shots/sheet${i / 6}.png`, clip: { x: 0, y: 0, width: 1500, height: 540 } });
}
await b.close();
