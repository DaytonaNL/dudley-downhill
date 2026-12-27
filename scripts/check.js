// Browser checks on the built game: touch steering, saving, offline play and frame rate. Usage: npm run check (with "npm run preview" running)
import assert from 'node:assert/strict';
import { devices } from 'playwright-core';
import { launchBrowser } from './browser.js';
const url = process.argv[2] || 'http://localhost:4173/', b = await launchBrowser();
const ctx = () => b.newContext({ ...devices['Pixel 7'], defaultBrowserType: undefined });
const touch = async (p) => { const c = await p.context().newCDPSession(p); return (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); };
async function play() {
  const c = await ctx(), p = await c.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(url + '#debug'); await p.waitForTimeout(1200); const t = await touch(p);
  await t('touchStart', 200, 350); for (let y = 360; y <= 520; y += 20) await t('touchMove', 200, y); await t('touchEnd');
  assert.equal(await p.evaluate(() => __game.mode), 'run', 'pull and release launches');
  await p.waitForTimeout(1200); const st = () => p.evaluate(() => __game.run.steer), swipe = async (d) => { await t('touchStart', 200, 600); for (let i = 1; i <= 4; i++) await t('touchMove', 200 + d * i * 25, 600); await t('touchEnd'); await p.waitForTimeout(40); };
  await swipe(1); assert.ok((await st()) > 0.5, 'swipe right'); await swipe(-1); assert.ok((await st()) < -0.5, 'swipe left takes over at once');
  const x0 = await p.evaluate(() => __game.run.x); await swipe(-1); await p.waitForTimeout(300); assert.ok((await p.evaluate(() => __game.run.x)) < x0 - 0.5, 'the rock moves left');
  await p.click('#pauseBtn'); const d = await p.evaluate(() => __game.run.s); await p.waitForTimeout(400); assert.equal(await p.evaluate(() => __game.run.s), d, 'pause freezes the run');
  await p.click('[data-a=end]'); await p.waitForTimeout(100); const coins = await p.evaluate(() => __game.save.coins); assert.ok(coins > 0);
  await p.click('[data-a=menu]'); await p.reload(); await p.waitForTimeout(800); assert.equal(await p.evaluate(() => __game.save.coins), coins, 'progress survives a reload');
  await p.click('#launchBtn'); await p.waitForTimeout(2500); await p.reload(); await p.waitForTimeout(800); assert.ok((await p.evaluate(() => __game.save.coins)) > coins, 'closing mid-run keeps the coins');
  await p.evaluate(() => { const s = __game.save; s.coins = 500; __game.save = s; }); await p.click('[data-k=launcher]'); assert.equal(await p.evaluate(() => __game.save.levels.launcher), 1);
  assert.deepEqual(errs, []); console.log('ok touch, pause, save, upgrade');
}
async function kimiaAndSaving() {
  const c = await ctx(), p = await c.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#debug'); await p.waitForTimeout(1000); const t = await touch(p);
  await p.click('#launchBtn'); await p.waitForTimeout(500); await p.evaluate(() => { __game.run.meter = 1; });
  await t('touchStart', 200, 600); for (let i = 1; i <= 4; i++) await t('touchMove', 200 + i * 20, 600); await t('touchEnd'); await p.waitForTimeout(60); assert.equal(await p.evaluate(() => __game.run.stats.kimia), 0, 'a swipe does not set off Kimia power');
  await t('touchStart', 200, 600); await t('touchEnd'); await p.waitForTimeout(60); assert.equal(await p.evaluate(() => __game.run.stats.kimia), 1, 'a tap does');
  await p.click('#pauseBtn'); await p.click('[data-a=end]'); await p.click('[data-a=menu]'); await p.waitForTimeout(300);
  const state = () => p.evaluate(() => [__game.save.runs, __game.save.coins]), was = await state(); assert.equal(was[0], 1);
  await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1000); assert.deepEqual(await state(), was, 'the second copy brings the progress back');
  assert.ok(await p.evaluate(() => localStorage.length > 0), 'and the first copy is written again');
  await p.evaluate(() => { localStorage.setItem('dudley-downhill-save', '{broken'); }); await p.reload(); await p.waitForTimeout(1000); assert.deepEqual(await state(), was, 'a damaged save is repaired');
  await p.click('#setBtn'); await p.click('[data-a=backup]'); const code = await p.inputValue('#code'), d = await ctx(), q = await d.newPage(); await q.goto(`${url}#save=${code}`); await q.waitForTimeout(1000);
  assert.equal(await q.evaluate(() => JSON.parse(localStorage.getItem('dudley-downhill-save')).runs), 1, 'the link carries progress to a new address'); assert.equal(new URL(q.url()).hash, '');
  await p.click('[data-a=settings]'); await p.click('[data-a=reset]'); await p.click('[data-a=wipe]'); await p.waitForTimeout(300); await p.reload(); await p.waitForTimeout(1000); assert.deepEqual(await state(), [0, 0], 'start over really erases both copies');
  assert.deepEqual(errs, []); console.log('ok Kimia power, second copy, progress link, start over');
}
async function offline() {
  const c = await ctx(), p = await c.newPage(); await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(800);
  await c.setOffline(true); await p.reload(); await p.waitForTimeout(1200); await p.click('#launchBtn'); await p.waitForTimeout(800); assert.ok(await p.isVisible('#hud')); console.log('ok plays offline after one visit');
}
await Promise.all([play(), offline(), kimiaAndSaving()]);
const c = await ctx(), p = await c.newPage(); await p.goto(url + '#debug'); await (await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
await p.waitForTimeout(800); await p.evaluate(() => { const s = __game.save; s.world = 4; s.finished = [1, 1, 1, 1, 0, 0, 0]; s.levels = { launcher: 45, rock: 45, earnings: 1 }; __game.save = s; __game.start(1, 0); });
console.log('fps with a 4x slower processor:', await p.evaluate(() => new Promise((r) => { let n = 0; const t0 = performance.now(), f = (t) => { n++; t - t0 > 5000 ? r(Math.round(n / (t - t0) * 1000)) : requestAnimationFrame(f); }; requestAnimationFrame(f); })));
await b.close();
