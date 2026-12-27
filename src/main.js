import './style.css';
import * as THREE from 'three';
import { OBJECTS, WORLDS, UPGRADES, SKINS, MAX_LEVEL } from './data.js';
import * as eco from './economy.js';
import { createRun, launch, step, useKimia, KIMIA_TIME, DT, QUICK_PULL } from './sim.js';
import { goalText, goalProgress, goalReward, swapGoal } from './goals.js';
import { readBackup, writeBackup } from './backup.js';
import { createView } from './view.js';
import { rockGeometry, makeFace, makeBow } from './models.js';
import { initAudio, setSound, setRoll, sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => { n = Math.floor(n); return n < 10000 ? String(n) : n < 1e6 ? `${(n / 1000).toFixed(n < 1e5 ? 1 : 0)}k` : `${(n / 1e6).toFixed(1)}M`; };
const store = (() => { try { localStorage.setItem('_t', '1'); localStorage.removeItem('_t'); return localStorage; } catch { return null; } })();
let save = store ? eco.load(store) : eco.newSave();
let saving = !!store; // false = this browser refuses to store anything
let mirror = false; // the second copy is only written once it has been read, so it can never be overwritten by an empty save
const keep = () => { saving = !!store && eco.persist(store, save); if (mirror) writeBackup(save).then((ok) => { saving ||= ok; }); };
keep(); // also banks coins from a run that was cut off by closing the page
navigator.storage?.persist?.().catch(() => {});

// Inside another site's frame (the shared Claude link), phone browsers can wipe saved data when they close.
const framed = (() => { try { return window.self !== window.top; } catch { return true; } })();
let backedUp = false;
// The game's own address. The shared Claude link points people there and takes their progress along.
const NEW_HOME = 'https://daytonanl.github.io/dudley-downhill/';

let view;
try { view = createView($('c')); } catch {
  $('menu').hidden = true; $('modal').hidden = false;
  $('card').innerHTML = '<h2>This browser cannot show 3D graphics</h2><p>Try opening the game in an up-to-date Chrome or Safari.</p>';
  throw new Error('WebGL unavailable');
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
view.setCalm(reduced.matches); reduced.addEventListener?.('change', () => view.setCalm(reduced.matches));

// ---------- State ----------
let mode = 'menu'; // menu | run | paused | result
let run, acc = 0, endT = 0, last = performance.now();
const aim = { pull: 0, x: 0, active: false };
const newSeed = () => save.runs * 31 + save.world * 7 + 1;
function prepare() {
  run = createRun({ world: save.world, levels: { ...save.levels }, seed: newSeed() });
  aim.pull = aim.x = 0; aim.active = false; acc = 0;
  view.setSkin(save.skin); view.setRun(run, save.best[save.world]);
}
function showMenu() { mode = 'menu'; $('menu').hidden = false; $('menu').classList.remove('aiming'); $('hud').hidden = $('kimia').hidden = true; $('modal').hidden = true; combo(0); prepare(); drawMenu(); hint(save.runs === 0 ? 'Pull the rock back and let go' : ''); }
function hint(t) { if (mode === 'menu' && innerWidth > innerHeight) t = ''; $('hint').hidden = !t; $('hint').textContent = t; $('hint').style.bottom = mode === 'menu' ? `${$('sheet').offsetHeight + 14}px` : '128px'; }

function start(pull, x) {
  if (mode !== 'menu') return;
  initAudio(); setSound(save.sound);
  mode = 'run'; launch(run, pull, x); steer(0); push = 0; aim.pull = 0;
  $('menu').hidden = true; $('hud').hidden = $('kimia').hidden = false; $('moved').hidden = true; pointers.clear(); told = save.goals.map((g) => goalProgress(g, null) >= g.n); meter();
  hint(save.runs < 2 ? 'Swipe left or right to steer' : save.runs < 4 ? 'Red ring: too tough to break yet' : '');
  if (save.runs < 4) setTimeout(() => mode === 'run' && hint(''), 4500);
}

// ---------- Menu ----------
const ICON = {
  launcher: '<path d="M5 4l4 7v9M19 4l-4 7v9M9 11h6"/><circle cx="12" cy="6" r="2.4"/>',
  rock: '<path d="M5 9l5-5 7 2 3 7-4 7H8l-5-5zM10 4l1 6-6 5M11 10l9 3M11 10l-3 10"/>',
  earnings: '<ellipse cx="12" cy="6.5" rx="7" ry="3"/><path d="M5 6.5v5c0 1.7 3 3 7 3s7-1.3 7-3v-5M5 11.500v5c0 1.700 3 3 7 3s7-1.300 7-3v-5"/>',
};
function drawMenu() {
  $('mCoins').textContent = fmt(save.coins); $('keepBtn').hidden = (saving && !framed) || backedUp || save.runs < 3;
  const w = WORLDS[save.world], b = save.best[save.world], next = save.world + 1 < WORLDS.length;
  $('wName').textContent = w.name; $('wBest').style.width = `${(b / w.length) * 100}%`;
  $('wInfo').textContent = save.finished[save.world] ? `Finished ${save.finished[save.world]}×` : b ? `Best ${b} of ${w.length} m` : `${w.length} m to the finish`;
  $('prevW').disabled = save.world === 0; $('nextW').disabled = !next || !eco.worldUnlocked(save, save.world + 1);
  $('goals').hidden = save.runs === 0; // the first screen stays simple
  $('goals').innerHTML = save.goals.map((g) => `<span class="goal"><span>${goalText(g)}</span><span>${g.n > 1 && goalProgress(g) ? `${goalProgress(g)}/${g.n} ` : ''}<i class="coin"></i>${fmt(goalReward(save))}</span></span>`).join('');
  $('moved').hidden = !NEW_HOME || !framed; if (NEW_HOME && framed) { $('moved').textContent = 'Play at the new address, progress included'; $('moved').href = `${NEW_HOME}#save=${eco.exportCode(save)}`; }
  $('ups').innerHTML = Object.keys(UPGRADES).map((k) => {
    const l = save.levels[k], p = eco.price(k, l), max = l >= MAX_LEVEL, [now, unit] = split(eco.effectText(k, l)), nx = max ? '' : split(eco.effectText(k, l + 1))[0];
    return `<button class="up${save.coins < p ? ' poor' : ''}" data-k="${k}" aria-label="${UPGRADES[k].name} level ${l}, ${max ? 'maximum' : `costs ${p} coins, ${now} to ${nx} ${unit}`}"><svg viewBox="0 0 24 24">${ICON[k]}</svg><h2>${UPGRADES[k].name}</h2><small>Level ${l + 1}</small><span class="fx"><span>${now}${max ? '' : ` → <em>${nx}</em>`}</span><span>${unit}</span></span><span class="price">${max ? 'Max' : `<i class="coin"></i>${fmt(p)}`}</span></button>`;
  }).join('');
}
const split = (t) => { const i = t.indexOf(' '); return [t.slice(0, i), t.slice(i + 1)]; };
$('ups').addEventListener('click', (e) => {
  const k = e.target.closest('.up')?.dataset.k; if (!k) return;
  initAudio(); setSound(save.sound);
  if (!eco.buyUpgrade(save, k)) return sfx.no();
  sfx.buy(); buzz(12); keep(); prepare(); drawMenu();
  const el = $('ups').querySelector(`[data-k=${k}]`); el.classList.add('bump'); el.focus({ preventScroll: true });
});
const goWorld = (d) => { const n = save.world + d; if (n < 0 || n >= WORLDS.length || !eco.worldUnlocked(save, n)) return; save.world = n; keep(); sfx.tap(); prepare(); drawMenu(); };
$('prevW').onclick = () => goWorld(-1); $('nextW').onclick = () => goWorld(1);
$('launchBtn').onclick = () => start(QUICK_PULL, 0);

// ---------- Touch, mouse and keyboard ----------
const pointers = new Map(), canvas = $('c');
let origin = null, tap = null;
const kimia = () => { if (mode === 'run' && useKimia(run)) hint(''); };
const steer = (v) => { if (run) run.steer = v; };
// Swipe steering: every swipe gives a push that fades out, so you keep swiping to keep turning.
// Swiping the other way takes over at once.
let push = 0;
const swipe = (dx) => { if (dx * push < 0) push = 0; push = Math.max(-1, Math.min(1, push + dx / Math.min(75, innerWidth * 0.18))); };
canvas.addEventListener('pointerdown', (e) => {
  initAudio(); setSound(save.sound); try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
  if (mode === 'menu') { origin = { id: e.pointerId, x: e.clientX, y: e.clientY }; aim.active = true; }
  else if (mode === 'run') { pointers.set(e.pointerId, e.clientX); tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; }
});
canvas.addEventListener('pointermove', (e) => {
  if (mode === 'menu' && origin?.id === e.pointerId) {
    const reach = Math.min(170, innerHeight * 0.2), dy = Math.max(0, e.clientY - origin.y), dx = origin.x - e.clientX;
    aim.pull = Math.min(1, Math.hypot(dy, dx * 0.4) / reach) * (dy > 4 ? 1 : 0); aim.x = Math.max(-1, Math.min(1, dx / 110));
    $('menu').classList.toggle('aiming', aim.pull > 0.05); if (aim.pull > 0.05) hint('');
  } else if (mode === 'run' && pointers.has(e.pointerId)) { swipe(e.clientX - pointers.get(e.pointerId)); pointers.set(e.pointerId, e.clientX); }
});
const up = (e) => {
  if (mode === 'menu' && origin?.id === e.pointerId) {
    const p = aim.pull, x = aim.x; origin = null; aim.active = false; $('menu').classList.remove('aiming');
    if (p > 0.18 && e.type === 'pointerup') start(p, x); else aim.pull = aim.x = 0;
  }
  // A short tap that is not a swipe sets off Kimia power
  if (mode === 'run' && tap?.id === e.pointerId && e.type === 'pointerup' && performance.now() - tap.t < 350 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 14) kimia();
  pointers.delete(e.pointerId);
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
document.addEventListener('contextmenu', (e) => { if (e.target.tagName !== 'TEXTAREA') e.preventDefault(); });
document.addEventListener('gesturestart', (e) => e.preventDefault());
const keys = new Set();
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'TEXTAREA') return;
  if (['ArrowLeft', 'ArrowRight', 'a', 'd'].includes(e.key)) { keys.add(e.key); }
  if (e.key === ' ' && e.target.tagName !== 'BUTTON' && !e.repeat) { if (mode === 'menu' && $('modal').hidden) start(QUICK_PULL, 0); else kimia(); }
  if (e.key === 'Escape') { if (mode === 'run') pause(); else if (mode === 'paused') resume(); else if (mode === 'menu') closeModal(); }
});
addEventListener('keyup', (e) => { keys.delete(e.key); });
const keySteer = () => (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0);
const buzz = (ms) => { if (save.buzz) navigator.vibrate?.(ms); };

// ---------- During a run ----------
const pops = [...Array(10)].map(() => $('pops').appendChild(document.createElement('span'))); let popI = 0;
function pop(text, x, y, s, size = 22, color = '#ffe04f') {
  const p = view.project(x, y, s); if (!p.ok) return;
  const el = pops[popI = (popI + 1) % pops.length], px = Math.max(40, Math.min(innerWidth - 60, p.x)), py = Math.max(110, Math.min(innerHeight - 40, p.y));
  el.textContent = text; el.style.fontSize = `${size}px`; el.style.color = color;
  el.animate([{ transform: `translate(${px}px,${py}px) translate(-50%,-50%) scale(.5)`, opacity: 1 }, { transform: `translate(${px}px,${py - 26}px) translate(-50%,-50%) scale(1.15)`, opacity: 1, offset: 0.25 }, { transform: `translate(${px}px,${py - 70}px) translate(-50%,-50%) scale(1)`, opacity: 0 }], { duration: 750, easing: 'ease-out' });
}
let comboShown = 0;
function combo(n) { if (n === comboShown) return; comboShown = n; const el = $('combo'); el.style.opacity = n > 2 ? 1 : 0; if (n > 2) { el.textContent = `${n} in a row!`; if (!reduced.matches) el.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], 160); } }
// Kimia meter and goal messages
let told = [], meterShown = '';
function meter() {
  const v = Math.round((run.kimia > 0 ? run.kimia / KIMIA_TIME : run.meter) * 100), full = run.meter === 1, key = `${v}${full}`;
  if (key === meterShown) return; meterShown = key;
  const el = $('kimia'); el.style.setProperty('--m', `${v}%`); if (el.classList.contains('full') !== full) { el.classList.toggle('full', full); el.firstChild.innerHTML = full ? 'Tap!' : 'Kimia<br>power'; }
}
function checkGoals() {
  save.goals.forEach((g, i) => {
    if (told[i] || goalProgress(g, run) < g.n) return;
    told[i] = true; sfx.goal(); buzz([20, 40, 20]); const el = $('goalMsg'); el.textContent = `Goal done: ${goalText(g)}`;
    el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], 2200);
  });
}
let recordSaid = false;
function handle(e) {
  view.hit(e);
  if (e.t === 'launch') { sfx.launch(); buzz(25); recordSaid = false; }
  else if (e.t === 'full') { sfx.full(); if (!save.runs || save.runs < 12) hint('Tap anywhere for Kimia power'); }
  else if (e.t === 'kimia') { sfx.kimia(); buzz([40, 30, 80]); pop('Kimia power!', run.x, run.y + 4, run.s, 38, '#ffe04f'); }
  else if (e.t === 'smash') { const big = e.o.tough >= 1.9; const rich = e.o.type === 'tycoon', n = `+${Math.max(1, Math.round(e.coins))}`; if (!e.wave || Math.random() < 0.4) sfx.smash(OBJECTS[e.o.type].mat, big); if (rich) sfx.jackpot(); buzz(big || rich ? 30 : 12); if (!e.wave || rich) pop(rich ? `Jackpot! ${n}` : e.o.amp ? `Oops! ${n}` : n, e.o.x, e.o.y + e.o.h, e.o.s, big || rich ? 32 : 23); }
  else if (e.t === 'bonk') { sfx.bonk(e.hit); buzz(40); pop(e.o.tough === Infinity ? 'Bonk!' : 'Too tough!', e.o.x, e.o.y + e.o.h, e.o.s, 24, '#ffffff'); }
  else if (e.t === 'flee') { sfx.eek(); pop(e.o.type === 'tycoon' ? 'My papers!' : ['Eek!', 'Run!', 'Whoa!'][Math.floor(e.o.phase) % 3], e.o.x, e.o.y + 2.6, e.o.s, 20, '#ffffff'); }
  else if (e.t === 'coin') sfx.coin();
  else if (e.t === 'land') sfx.land(e.hit);
  else if (e.t === 'boost') { sfx.boost(); pop('Zoom!', run.x, run.y + 2, run.s, 28, '#7dfff6'); }
  else if (e.t === 'finish') { sfx.finish(); buzz([40, 50, 40, 50, 90]); }
}

function pause() { if (mode !== 'run') return; mode = 'paused'; setRoll(0, false); steer(0); push = 0; pointers.clear(); keys.clear(); stash(); modal(`<h2>Paused</h2><button class="big" data-a="resume">Keep rolling</button>${toggles()}<button class="big alt" data-a="end">End run, keep coins</button>`); }
function resume() { $('modal').hidden = true; mode = 'run'; last = performance.now(); }
const stash = () => { save.pending = Math.floor(run.coins); keep(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('pagehide', () => { if (mode === 'run' || mode === 'paused') stash(); });
$('pauseBtn').onclick = pause;

function finishRun() {
  mode = 'result'; setRoll(0, false); hint(''); combo(0);
  const oldBest = save.best[run.world], res = eco.bankRun(save, run), first = !save.seenSummary; save.seenSummary = true; keep();
  $('hud').hidden = $('kimia').hidden = true;
  const w = WORLDS[run.world], unlocked = res.firstFinish && WORLDS[run.world + 1], pct = (v) => (v / w.length) * 100;
  const title = res.finished ? (res.firstFinish && !unlocked ? 'You conquered every slope!' : 'Finish!') : res.record && oldBest ? 'New best!' : 'Nice roll!';
  modal(`<h2>${title}</h2><div class="dist"><span id="rDist">${res.dist}</span> m</div><div class="track"><i style="width:${pct(res.dist)}%"></i></div>
    <p class="note">${res.finished ? `Finish bonus: ${fmt(w.finishBonus)} coins` : res.record && oldBest ? `${res.dist - oldBest} m farther than before` : `${w.length - res.dist} m to the finish`}</p>
    <div class="stats"><div><b>${res.smashed}</b><span>hits</span></div><div><b><i class="coin"></i><span id="rCoins" style="font-size:inherit">${fmt(res.coins)}</span></b><span>coins</span></div><div><b>${res.best} m</b><span>best</span></div></div>
    <div class="goallist">${res.goals.map((g) => `<span class="goal${g.done ? ' done' : ''}"><span>${g.text}</span><span>${g.done ? `<i class="coin"></i>+${fmt(g.reward)}` : `${g.have}/${g.n}`}</span></span>`).join('')}</div>
    ${unlocked ? `<div class="badge">New slope: ${unlocked.name}</div><button class="big" data-a="next">Go there</button><button class="big alt" data-a="menu">Stay here</button>` : '<button class="big" data-a="menu">Upgrade and go again</button>'}`);
  if (res.record && !res.finished && oldBest) sfx.record();
  if (first && !reduced.matches) { // only the very first summary counts up
    const t0 = performance.now(), tick = (t) => { const d = $('rDist'); if (!d || mode !== 'result') return; const k = Math.min(1, (t - t0) / 900), q = 1 - (1 - k) ** 3; d.textContent = Math.round(res.dist * q); $('rCoins').textContent = fmt(res.coins * q); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
}

// ---------- Dialogs ----------
function modal(html) { $('card').innerHTML = html; $('card').scrollTop = 0; $('modal').hidden = false; $('hint').hidden = true; }
function closeModal() { $('modal').hidden = true; if (mode === 'menu') { drawMenu(); hint(save.runs === 0 ? 'Pull the rock back and let go' : ''); } }
const toggles = () => ['sound', 'buzz'].filter((k) => k !== 'buzz' || navigator.vibrate).map((k) => `<div class="row"><span>${k === 'sound' ? 'Sound' : 'Vibration'}</span><button class="toggle" role="switch" aria-label="${k === 'sound' ? 'Sound' : 'Vibration'}" aria-checked="${save[k]}" data-t="${k}"></button></div>`).join('');
let thumbs;
function skinThumbs() {
  if (thumbs) return thumbs;
  const c = document.createElement('canvas'); c.width = c.height = 150;
  const r = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true }), s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20), l = new THREE.DirectionalLight(0xffffff, 2.4);
  cam.position.set(0, 0.3, 4.6); cam.lookAt(0, 0, 0); l.position.set(-2, 4, 4); s.add(new THREE.HemisphereLight(0xffffff, 0xb9a9d8, 1.8), l);
  const f = makeFace().group, bow = makeBow(), m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true })); s.add(m, f, bow);
  thumbs = {};
  for (const k of SKINS) { m.geometry.dispose(); m.geometry = rockGeometry(k.id); bow.visible = k.id === 'bubblegum'; r.render(s, cam); thumbs[k.id] = c.toDataURL(); }
  m.geometry.dispose(); r.dispose(); r.forceContextLoss(); return thumbs;
}
function skinsModal() {
  const t = skinThumbs();
  modal(`<h2>Rock skins</h2><p><i class="coin"></i><b>${fmt(save.coins)}</b></p><div class="skins">${SKINS.map((k) => { const own = save.skins.includes(k.id); return `<button data-skin="${k.id}" class="${save.skin === k.id ? 'on' : ''}${!own && save.coins < k.price ? ' poor' : ''}"><img src="${t[k.id]}" alt=""><span>${k.name}</span><small>${save.skin === k.id ? 'Wearing' : own ? 'Wear' : `<i class="coin"></i>${fmt(k.price)}`}</small></button>`; }).join('')}</div><p class="note">Just for looks. Skins do not change power.</p><button class="big alt" data-a="close">Done</button>`);
}
function goalsModal() {
  modal(`<h2>Goals</h2>${save.goals.map((g, i) => `<div class="goalrow"><span><b>${goalText(g)}</b><small>${g.n > 1 && goalProgress(g) ? `${goalProgress(g)} of ${g.n} so far, ` : ''}pays <i class="coin"></i>${fmt(goalReward(save))}</small></span><button data-swap="${i}" aria-label="Swap this goal: ${goalText(g)}">Swap</button></div>`).join('')}<p class="note">${save.goalsDone} goals finished</p><button class="big" data-a="close">Done</button>`);
}
$('goals').onclick = () => { initAudio(); sfx.tap(); goalsModal(); };
$('skinsBtn').onclick = () => { initAudio(); sfx.tap(); skinsModal(); };
function showCode() {
  modal(`<h2>Your progress code</h2>${!saving ? '<p class="note"><b>This browser is not saving your progress.</b> A private tab can cause this.</p>' : framed ? '<p class="note"><b>This link can forget your progress</b>, for example after an update or when the browser closes.</p>' : ''}<p class="note">Copy this somewhere safe. Paste it here on another phone to continue there.</p><textarea id="code" spellcheck="false" autocapitalize="off" aria-label="Progress code"></textarea><p class="note" id="codeMsg" role="status"></p><button class="big" data-a="copy">Copy code</button><button class="big alt" data-a="load">Load pasted code</button><button class="link" data-a="settings">Back</button>`);
  $('code').value = eco.exportCode(save);
}
const settings = () => modal(`<h2>Settings</h2>${toggles()}<p class="note">${save.runs} launches, ${save.smashed} things hit</p><button class="big alt" data-a="backup">Move or back up progress</button><button class="link" data-a="reset">Start over</button><button class="big" data-a="close">Done</button>`);
$('keepBtn').onclick = () => { initAudio(); sfx.tap(); showCode(); };
$('setBtn').onclick = () => { initAudio(); sfx.tap(); settings(); };
$('card').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const { a, t, skin, swap } = b.dataset;
  if (swap) { swapGoal(save, +swap); keep(); sfx.tap(); goalsModal(); return; }
  if (t) { save[t] = !save[t]; keep(); b.setAttribute('aria-checked', save[t]); if (t === 'sound') setSound(save.sound); sfx.tap(); return; }
  if (skin) { const owned = save.skins.includes(skin); if (!eco.buySkin(save, skin)) return sfx.no(); owned ? sfx.tap() : sfx.buy(); keep(); view.setSkin(skin); const y = $('card').scrollTop; skinsModal(); $('card').scrollTop = y; return; }
  if (a === 'resume') resume();
  else if (a === 'end') { $('modal').hidden = true; run.done = true; finishRun(); }
  else if (a === 'menu') { sfx.tap(); showMenu(); }
  else if (a === 'next') { save.world = Math.min(WORLDS.length - 1, run.world + 1); keep(); sfx.tap(); showMenu(); }
  else if (a === 'close') { sfx.tap(); closeModal(); }
  else if (a === 'backup') showCode();
  else if (a === 'copy') { backedUp = true; $('keepBtn').hidden = true; const c = $('code'); c.focus(); c.select(); const ok = () => ($('codeMsg').textContent = 'Copied'), no = () => ($('codeMsg').textContent = 'Select the code and copy it by hand'); if (navigator.clipboard?.writeText) navigator.clipboard.writeText(c.value).then(ok, no); else no(); }
  else if (a === 'load') { const s = eco.importCode($('code').value); if (!s) { $('codeMsg').textContent = 'That code does not work. Check that you pasted all of it.'; return; } save = s; keep(); setSound(save.sound); showMenu(); }
  else if (a === 'settings') settings();
  else if (a === 'reset') modal('<h2>Start over?</h2><p>This erases your coins, upgrades, skins and records on this phone.</p><button class="big" data-a="settings">Keep my progress</button><button class="big alt" data-a="wipe">Erase everything</button>');
  else if (a === 'wipe') { const { sound, buzz: bz } = save; save = Object.assign(eco.newSave(), { sound, buzz: bz }); keep(); showMenu(); }
});

// ---------- Main loop ----------
let slowT = 0, frames = 0, gameT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000, dt = Math.min(0.05, Math.max(0, raw)); last = now; if (document.hidden) return;
  if (mode === 'run') {
    push *= Math.exp(-dt * 1.7); if (Math.abs(push) < 0.06) push = 0;
    steer(keySteer() || push); acc += dt;
    while (acc >= DT) { acc -= DT; step(run); }
    for (const e of run.events) handle(e); run.events.length = 0;
    setRoll(Math.hypot(run.vx, run.vs), run.grounded && !run.done);
    $('hDist').textContent = `${Math.floor(run.distance)} m`; $('hCoins').textContent = fmt(run.coins); combo(run.combo); meter(); checkGoals();
    const b = save.best[run.world]; if (!recordSaid && b > 60 && run.distance > b && !run.done) { recordSaid = true; sfx.record(); pop('New best!', run.x, run.y + 3, run.s, 32, '#ffffff'); }
    if (run.finished) { run.s += run.vs * dt; run.x += run.vx * dt; run.vx *= 1 - 2 * dt; run.y = run.T.height(run.x, run.s) + run.r; run.grounded = true; } // roll on through the arch
    if (run.done) { endT += dt; if (endT > (run.finished ? 1.5 : 0.45)) { endT = 0; finishRun(); } } else endT = 0;
  }
  if (mode !== 'paused') gameT += dt;
  view.frame(mode === 'paused' ? 0 : dt, gameT, aim, mode === 'menu' && aim.pull < 0.05 ? 1 : 0);
  // Slow phone? Quietly lower the picture quality.
  if (raw < 0.25) { slowT += raw; if (++frames === 90) { if (slowT / 90 > 0.024) view.lowerQuality(); frames = 0; slowT = 0; } }
}
addEventListener('resize', () => { view.resize(); if (mode === 'menu') hint($('hint').hidden ? '' : $('hint').textContent); });
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (mode === 'run' || mode === 'paused') stash(); location.reload(); });
view.resize(); showMenu(); requestAnimationFrame(frame);
// On the Claude link, an update reloads open pages: carry the progress over, unless the stored save is already as far.
const hot = window.claude?.hot;
hot?.snapshot?.(() => { if (mode === 'run' || mode === 'paused') stash(); return { code: eco.exportCode(save) }; });
hot?.ready?.((d) => { const s = d?.code && eco.importCode(d.code); if (s && s.runs > save.runs && mode === 'menu') { save = s; keep(); showMenu(); } });
// Progress is kept twice on this device. If the first copy is gone or behind, use the second.
readBackup().then((b) => {
  const s = b && eco.cleanSave(b); mirror = true;
  if (s && s.runs > save.runs && mode === 'menu') { save = s; setSound(save.sound); showMenu(); }
  keep();
});
// Arriving from the old link: #save=CODE carries the progress over, unless this device is already further
const carried = /^#save=(.+)$/.exec(location.hash);
if (carried) { const s = eco.importCode(decodeURIComponent(carried[1])); history.replaceState(null, '', location.pathname); if (s && s.runs > save.runs) { save = s; keep(); showMenu(); } }
if (location.hash === '#debug') window.__game = { get run() { return run; }, get save() { return save; }, set save(s) { save = s; showMenu(); }, get mode() { return mode; }, view, start };
if ('serviceWorker' in navigator && import.meta.env.PROD && document.querySelector('link[rel=manifest]')) navigator.serviceWorker.register('./sw.js').catch(() => {});
