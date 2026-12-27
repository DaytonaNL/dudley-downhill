// Draws the simulation with three.js. Reads the run, never changes it.
import * as THREE from 'three';
import { OBJECTS } from './data.js';
import { HALF, impactOf, trajectory, rng } from './sim.js';
import { modelGeometry, coinGeometry, finishArch, bestFlag, slingPost, rockGeometry, makeFace, makeBow } from './models.js';
import kimiaPic from './scenery/kimia.webp';
import cowPic from './scenery/cow.webp';
import horsePic from './scenery/horse.webp';
import monaPic from './scenery/mona.webp';
import towerPic from './scenery/tower.webp';
import theatrePic from './scenery/theatre.webp';
import flatsPic from './scenery/flats.webp';
import skylinePic from './scenery/skyline.webp';
import glassPic from './scenery/glass.webp';
import bridgePic from './scenery/bridge.webp';
import stadiumPic from './scenery/stadium.webp';
const PICS = { kimia: kimiaPic, cow: cowPic, horse: horsePic, mona: monaPic, tower: towerPic, theatre: theatrePic, flats: flatsPic, skyline: skylinePic, glass: glassPic, bridge: bridgePic, stadium: stadiumPic };

const AHEAD = 270, BEHIND = 24, CHUNK = 40, ROWS = 16;
const COLS = [-95, -70, -52, -40, -32, -26, -21, -17, -14.5, -12.8, -12, -10, -8, -6, -4.5, -3, -1.5, 0, 1.5, 3, 4.5, 6, 8, 10, 12, 12.8, 14.5, 17, 21, 26, 32, 40, 52, 70, 95];
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export function createView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let ratio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65, 1, 0.3, 1200);
  scene.fog = new THREE.Fog(0xffffff, 110, AHEAD - 12);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.7), sun = new THREE.DirectionalLight(0xffffff, 2.3);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.06;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 34, bottom: -26, near: 1, far: 120 });
  scene.add(hemi, sun, sun.target);

  const solid = new THREE.MeshLambertMaterial({ vertexColors: true });
  const groundMat = new THREE.MeshLambertMaterial({ vertexColors: true });

  // Sky, hills and clouds travel with the camera
  const back = new THREE.Group(); scene.add(back);
  const skyGeo = new THREE.SphereGeometry(900, 24, 24), sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -2; skyGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(skyGeo.attributes.position.count * 3), 3)); back.add(sky);
  const hillMats = [0, 1].map(() => new THREE.MeshBasicMaterial({ fog: false })), hR = rng(5);
  for (let i = 0; i < 26; i++) {
    const far = i % 2, a = (i / 26 - 0.5) * 3.6, d = far ? 620 : 520, m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), hillMats[far]);
    m.position.set(Math.sin(a) * d, -105, -Math.cos(a) * d); m.scale.set(60 + hR() * 50, (far ? 105 : 72) + hR() * 45, 40); back.add(m);
  }
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, opacity: 0.9 }), clouds = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    for (let j = 0; j < 4; j++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), cloudMat); b.position.set((j - 1.5) * 15, (j % 2) * 5, 0); b.scale.set(15 + hR() * 6, 8 + hR() * 5, 8); g.add(b); }
    g.position.set((hR() - 0.5) * 800, 75 + hR() * 130, -480); back.add(g); clouds.push(g);
  }

  // Instanced props: only what is near the rock gets drawn
  const inst = {};
  const pool = (name, geo, mat, cap, shadow = true) => {
    const m = new THREE.InstancedMesh(geo, mat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.castShadow = shadow; m.count = 0; scene.add(m); inst[name] = m; return m;
  };
  // Models are only built for the slope you are on
  const FLAT = ['flower', 'pebble', 'sprinkles'];
  const need = (t, cap, shadow = true) => inst[t] || pool(t, modelGeometry(t), solid, cap, shadow);
  const needWorld = (v) => {
    for (const t of new Set([...v.easy, ...v.mid, ...v.big, 'bumper', 'slider', v.person, 'tycoon'])) need(t, 48);
    for (const t of [v.person, 'tycoon']) need(`${t}-up`, 12);
    for (const t of v.decor) need(t, 90, !FLAT.includes(t));
  };
  pool('coin', coinGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x6b4300 }), 130);
  pool('paper', new THREE.BoxGeometry(0.75, 0.03, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x555555 }), 24);
  pool('ring', new THREE.RingGeometry(0.86, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff2f4f, transparent: true, opacity: 0.85, depthWrite: false }), 50, false);
  pool('wave', new THREE.RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }), 4, false);
  pool('dot', new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 20, false);
  const add = (name, x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => {
    const m = inst[name]; if (m.count >= m.instanceMatrix.count) return;
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)); m.setMatrixAt(m.count++, M);
  };

  // Particles
  const mkParts = (geo, cap, shadow, mat = new THREE.MeshLambertMaterial({ color: 0xffffff })) => {
    const m = pool(`p${cap}`, geo, mat, cap, shadow);
    m.setColorAt(0, C.set(0xffffff)); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    return { m, list: [], cap };
  };
  const debris = mkParts(new THREE.BoxGeometry(1, 0.6, 0.5), 150, true), dust = mkParts(new THREE.IcosahedronGeometry(1, 2), 90, false, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.42, depthWrite: false }));
  const emit = (p, o) => { if (p.list.length >= p.cap) p.list.shift(); p.list.push(o); };
  const rnd = (a) => (Math.random() - 0.5) * 2 * a;

  // Rock
  const rock = new THREE.Group(), squash = new THREE.Group(), spin = new THREE.Group(), face = makeFace();
  const body = new THREE.Mesh(rockGeometry('granite'), new THREE.MeshLambertMaterial({ vertexColors: true })); body.castShadow = true;
  const bow = makeBow(); bow.visible = false; spin.add(body, face.group, bow);
  let tumblers = [], flying = [], waves = [], glow = 0; squash.add(spin); rock.add(squash); scene.add(rock);
  let skin = 'granite', wob = 0, wobV = 0, ouchT = 0, blink = 2;

  // Slingshot
  const sling = new THREE.Group(), posts = [-1, 1].map((s) => { const m = new THREE.Mesh(slingPost(s), solid); m.castShadow = true; sling.add(m); return m; });
  const bandMat = new THREE.MeshLambertMaterial({ color: 0xff4f5e }), bands = [0, 1].map(() => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1, 7), bandMat); b.castShadow = true; scene.add(b); return b; });
  scene.add(sling);
  let bandT = 9;

  // Picture scenery: upright cut-outs that turn a little towards the camera
  const scenery = new THREE.Group(), picGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), picMats = {}, loader = new THREE.TextureLoader(); scene.add(scenery);
  const picMat = (name) => {
    if (picMats[name]) return picMats[name];
    const map = loader.load(PICS[name]); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    return (picMats[name] = new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.35 }));
  };

  const statics = new THREE.Group(); scene.add(statics);
  const arch = new THREE.Mesh(finishArch(), solid); arch.castShadow = true; scene.add(arch);
  const flags = [-1, 1].map(() => { const f = new THREE.Mesh(bestFlag(), solid); scene.add(f); return f; });
  const chevron = (bg, fg) => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, 64, 64); x.strokeStyle = fg; x.lineWidth = 12; x.lineJoin = 'round'; x.beginPath(); x.moveTo(8, 46); x.lineTo(32, 20); x.lineTo(56, 46); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  };
  const flake = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill(); return new THREE.CanvasTexture(c); })();
  const boostTex = chevron('#19c7c1', '#ffffff'), rampTex = chevron('#ff7a2f', '#fff3dc');
  const boostMat = new THREE.MeshBasicMaterial({ map: boostTex }), rampMat = new THREE.MeshLambertMaterial({ map: rampTex, side: THREE.DoubleSide }), mudMat = new THREE.MeshLambertMaterial({ color: 0x8a5e3b });

  const chunks = new Map(), free = [];
  let dustCol = 0xffffff, run, w, T, decor = [], snow = null, fall = 5, best = 0;

  function chunkMesh(i) {
    const m = free.pop() || new THREE.Mesh(new THREE.BufferGeometry(), groundMat), g = m.geometry, nc = COLS.length, n = nc * (ROWS + 1);
    if (!g.attributes.position) {
      for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const idx = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < nc - 1; c++) { const a = r * nc + c, b = a + nc; idx.push(a, a + 1, b, b, a + 1, b + 1); }
      g.setIndex(idx); m.receiveShadow = true; m.frustumCulled = false;
    }
    const pos = g.attributes.position, nor = g.attributes.normal, cl = g.attributes.color, G1 = C.clone().set(w.ground), G2 = C.clone().set(w.ground2), P1 = C.clone().set(w.path), P2 = C.clone().set(w.path2), k = new THREE.Color();
    for (let r = 0; r <= ROWS; r++) {
      const s = i * CHUNK + (r / ROWS) * CHUNK, c0 = T.center(s), band = Math.floor(s / 10) & 1;
      for (let c = 0; c < nc; c++) {
        const v = r * nc + c, d = COLS[c], edge = Math.abs(d) > 9 && Math.abs(d) < 13 ? Math.sin(s * 0.55 + d) * 0.35 + Math.sin(s * 0.23) * 0.4 : 0, x = c0 + d + edge, y = T.height(x, s), e = 0.6;
        pos.setXYZ(v, x, y, -s);
        P.set(-(T.height(x + e, s) - T.height(x - e, s)) / (2 * e), 1, (T.height(x, s + e) - T.height(x, s - e)) / (2 * e)).normalize();
        nor.setXYZ(v, P.x, P.y, P.z);
        if (Math.abs(d) <= 12) k.copy(band ? P1 : P2); else k.copy(band ? G1 : G2).multiplyScalar(1 - Math.min(0.14, (Math.abs(d) - 12) * 0.003));
        cl.setXYZ(v, k.r, k.g, k.b);
      }
    }
    pos.needsUpdate = nor.needsUpdate = cl.needsUpdate = true;
    scene.add(m); return m;
  }

  // Lays a flat shape over the bumpy ground
  function drape(cx, cs, rx, rs, mat, round) {
    const g = round ? new THREE.RingGeometry(0.001, 1, 26, 5) : new THREE.PlaneGeometry(2, 2, 4, 8), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getY(i), p.getX(i)), q = round ? 1 + 0.09 * Math.sin(a * 3 + cs) + 0.06 * Math.sin(a * 5) : 1, x = cx + p.getX(i) * rx * q, s = cs + p.getY(i) * rs * q;
      p.setXYZ(i, x, T.height(x, s) + 0.09, -s);
    }
    if (!round) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * 3); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = round; statics.add(m);
  }
  function rampMesh(q) {
    const y = (x, s) => T.height(x, s), a = q.x - q.half, b = q.x + q.half, s0 = q.s0, s1 = q.s0 + q.len, v = [], uv = [];
    const quad = (p, u) => { for (const i of [0, 1, 2, 0, 2, 3]) { v.push(...p[i]); uv.push(...u[i]); } };
    const n = 4;
    for (let i = 0; i < n; i++) {
      const u0 = i / n, u1 = (i + 1) / n, sa = s0 + u0 * q.len, sb = s0 + u1 * q.len, ha = u0 * q.h + 0.05, hb = u1 * q.h + 0.05;
      quad([[a, y(a, sa) + ha, -sa], [b, y(b, sa) + ha, -sa], [b, y(b, sb) + hb, -sb], [a, y(a, sb) + hb, -sb]], [[0, u0 * 2], [2, u0 * 2], [2, u1 * 2], [0, u1 * 2]]);
      for (const x of [a, b]) quad([[x, y(x, sa) - 0.3, -sa], [x, y(x, sb) - 0.3, -sb], [x, y(x, sb) + hb, -sb], [x, y(x, sa) + ha, -sa]], [[0.02, 0.02], [0.05, 0.02], [0.05, 0.05], [0.02, 0.05]]);
    }
    quad([[a, y(a, s1) - 0.3, -s1], [b, y(b, s1) - 0.3, -s1], [b, y(b, s1) + q.h, -s1], [a, y(a, s1) + q.h, -s1]], [[0.02, 0.02], [0.05, 0.02], [0.05, 0.05], [0.02, 0.05]]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, rampMat); m.castShadow = true; m.receiveShadow = true; statics.add(m);
  }

  const cam = { x: 0, y: 8, z: 12, lx: 0, ly: 0, lz: -8, shake: 0, off: 0, fov: 65 };
  let W = 1, H = 1, calm = false;

  const api = {
    renderer,
    setCalm(v) { calm = v; },
    setSkin(id) { if (id === skin) return; skin = id; body.geometry.dispose(); body.geometry = rockGeometry(id); bow.visible = id === 'bubblegum'; },
    resize() {
      W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
      renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); camera.aspect = W / H;
    },
    lowerQuality() {
      if (ratio > 1) { ratio = Math.max(1, ratio - 0.35); api.resize(); return true; }
      if (renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; sun.castShadow = false; scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); return true; }
      return false;
    },
    setRun(r, bestDist) {
      const changed = !run || run.world !== r.world;
      run = r; w = r.w; T = r.T; best = bestDist;
      statics.children.forEach((m) => m.geometry.dispose()); statics.clear();
      mudMat.color.set(w.patch); mudMat.emissive.set(w.lava ? 0xb03000 : 0); dustCol = C.set(w.path).lerp(new THREE.Color(0xffffff), 0.6).getHex();
      for (const q of r.patches) drape(q.x, q.s, q.rx, q.rs, q.kind === 'mud' ? mudMat : boostMat, q.kind === 'mud');
      for (const q of r.ramps) rampMesh(q);
      debris.list.length = dust.list.length = 0; tumblers = []; flying = []; waves = []; glow = 0;
      spin.quaternion.identity(); wob = wobV = ouchT = 0; bandT = 9; cam.snap = true;
      if (!changed) return;
      needWorld(w);
      for (const m of chunks.values()) { scene.remove(m); free.push(m); } chunks.clear();
      scene.fog.color.set(w.fog); sun.color.set(w.sun); hemi.color.set(w.sky[1]); hemi.groundColor.set(w.ground);
      const p = skyGeo.attributes.position, c = skyGeo.attributes.color, a = new THREE.Color(w.fog), b = new THREE.Color(w.sky[0]), k = new THREE.Color();
      for (let i = 0; i < p.count; i++) { k.copy(a).lerp(b, THREE.MathUtils.smoothstep(p.getY(i) / 900, -0.04, 0.5)); c.setXYZ(i, k.r, k.g, k.b); }
      c.needsUpdate = true; hillMats.forEach((m, i) => m.color.set(w.hill[i]).lerp(a, i ? 0.45 : 0.15));
      scenery.clear();
      for (const q of T.landmarks) {
        const m = new THREE.Mesh(picGeo, picMat(q.name)); m.position.set(q.x, T.height(q.x, q.s) - 0.4, -q.s); m.scale.set(q.width, q.h, 1); m.userData = q; scenery.add(m);
      }
      cloudMat.color.set(w.night ? 0x9c8ad8 : 0xffffff);
      for (const k in picMats) picMats[k].color.set(w.night && k !== 'skyline' ? 0xc4b4f0 : 0xffffff);
      decor = []; const R = rng(w.seed + 77);
      for (let s = -40; s < w.length + 300; s += 3.4) {
        const side = R() < 0.5 ? -1 : 1, t = R(), type = w.decor[t < 0.34 ? 0 : t < 0.6 ? 1 : 2], min = ['mesa', 'block'].includes(type) ? 34 : type === 'house' ? 26 : type === w.decor[0] ? 21 : 14.5, d = side * (min + R() * R() * 44), x = T.center(s) + d;
        const k = 0.75 + R() * 0.6, r = ['house', 'block'].includes(type) ? -side * 0.5 : R() * 6;
        if (T.landmarks.some((q) => q.side === side && s > q.s - 50 && s < q.s + 12 && Math.abs(d) > 17 && Math.abs(d) < 26 + q.width)) continue; // keep the view of the scenery clear
        decor.push({ type, x, s, y: T.height(x, s) - 0.15, k, r });
      }
      if (snow) { scene.remove(snow); snow.geometry.dispose(); snow = null; }
      if (w.weather) {
        fall = w.weather.fall;
        const g = new THREE.BufferGeometry(), a2 = new Float32Array(260 * 3); for (let i = 0; i < a2.length; i++) a2[i] = Math.random();
        g.setAttribute('position', new THREE.BufferAttribute(a2.map((v, i) => (v - 0.5) * [50, 30, 60][i % 3]), 3));
        snow = new THREE.Points(g, new THREE.PointsMaterial({ color: w.weather.color, size: w.weather.size, map: flake, transparent: true, opacity: 0.9, depthWrite: false, fog: false })); snow.frustumCulled = false; scene.add(snow);
      }
    },
    // Screen position of a point in the world, for floating labels
    project(x, y, s) { P.set(x, y, -s).project(camera); return { x: (P.x * 0.5 + 0.5) * W, y: (-P.y * 0.5 + 0.5) * H, ok: P.z < 1 }; },
    hit(e) {
      if (e.t === 'smash' && OBJECTS[e.o.type].person) {
        // Tossed ahead to the side of the path, so you see them land, get up and wave
        const o = e.o, side = Math.sign(o.x - run.x) || 1, rich = o.type === 'tycoon';
        tumblers.push({ type: o.type, x: o.x, y: o.y + 0.5, s: o.s, vx: side * (5 + Math.random() * 3), vy: 12, vs: e.speed * 1.35 + 5, rx: 0, up: 0 }); if (tumblers.length > 10) tumblers.shift();
        for (let i = 0; i < (rich ? 26 : 9); i++) emit(debris, { x: o.x + rnd(0.6), y: o.y + 1.5, s: o.s, vx: rnd(8), vy: 5 + Math.random() * 7, vs: e.speed * (0.8 + Math.random() * 0.5), rx: rnd(3), ry: rnd(3), sx: rnd(9), k: 0.26, life: 1.1, max: 1.1, c: [0xffd23f, 0xffffff, 0xff8fc0][i % 3], light: true });
        // His papers fly everywhere, together with a burst of coins
        if (rich) for (let i = 0; i < 34; i++) flying.push({ x: o.x + rnd(0.8), y: o.y + 1.5, s: o.s, vx: rnd(8), vy: 7 + Math.random() * 8, vs: e.speed * (0.95 + Math.random() * 0.5), life: 1.5 + Math.random() * 0.7, r: rnd(3), paper: i % 2 === 1 });
        wobV += 4;
      } else if (e.t === 'smash') {
        const o = e.o, c = OBJECTS[o.type].colors, n = Math.min(16, 5 + Math.round(o.r * 4)), sp = e.speed;
        for (let i = 0; i < n; i++) emit(debris, { x: o.x + rnd(o.r * 0.6), y: o.y + Math.random() * o.h * 0.8 + 0.3, s: o.s + rnd(0.5), vx: rnd(8), vy: 4 + Math.random() * 8, vs: sp * (0.5 + Math.random() * 0.7), rx: rnd(3), ry: rnd(3), sx: rnd(9), k: (0.28 + Math.random() * 0.42) * Math.min(1.5, 0.7 + o.r * 0.3), life: 1.1, max: 1.1, c: c[i % 2] });
        for (let i = 0; i < 4; i++) emit(dust, { x: o.x + rnd(o.r), y: o.y + 0.8 + Math.random(), s: o.s, vx: rnd(3), vy: 1.5, vs: sp * 0.4, k: 0.5 + o.r * 0.3, life: 0.45, max: 0.45, c: 0xffffff });
        wobV += 3 + Math.min(5, o.tough); if (o.tough >= 1.9) cam.shake = Math.min(1, 0.2 + o.r * 0.17);
      } else if (e.t === 'kimia') {
        waves.push(0, -0.12); glow = 1; wobV += 14; cam.shake = 0.9;
        for (let i = 0; i < 44; i++) { const a = (i / 44) * 6.283, v = 13 + Math.random() * 9; emit(debris, { x: run.x, y: run.y, s: run.s, vx: Math.cos(a) * v, vy: 4 + Math.random() * 8, vs: run.vs + Math.sin(a) * v, rx: rnd(3), ry: rnd(3), sx: rnd(9), k: 0.4, life: 1.2, max: 1.2, c: i % 3 ? 0xffc928 : 0xfff0c0, light: true }); }
      } else if (e.t === 'bonk') {
        wobV += 9; ouchT = 0.6; if (e.hit > 7) cam.shake = 0.5;
        for (let i = 0; i < 5; i++) emit(dust, { x: run.x + rnd(0.5), y: run.y + rnd(0.6), s: run.s + run.r, vx: rnd(6), vy: 2 + Math.random() * 3, vs: 2, k: 0.4, life: 0.4, max: 0.4, c: 0xffe680 });
      } else if (e.t === 'land') {
        wobV += e.hit * 0.8; if (e.hit > 10) cam.shake = Math.min(0.7, e.hit * 0.035);
        for (let i = 0; i < Math.min(12, e.hit); i++) emit(dust, { x: run.x + rnd(run.r), y: run.y - run.r * 0.8, s: run.s + rnd(1), vx: rnd(7), vy: 1 + Math.random() * 2, vs: run.vs * 0.5, k: 0.6, life: 0.5, max: 0.5, c: w.path });
      } else if (e.t === 'launch') bandT = 0;
      else if (e.t === 'finish') {
        for (let i = 0; i < 110; i++) emit(debris, { x: T.center(w.length) + rnd(13), y: run.y + 6 + Math.random() * 7, s: w.length + 12 + rnd(8), vx: rnd(5), vy: 5 + Math.random() * 7, vs: run.vs + rnd(5), rx: rnd(3), ry: rnd(3), sx: rnd(12), k: 0.35, life: 2.6, max: 2.6, c: [0xff4f7b, 0xffd23f, 0x19c7c1, 0xffffff, 0x8a6bff][i % 5], light: true });
      }
    },
    // aim: {pull, x, active} while on the launcher, menu: 0..1 how much the menu covers the screen bottom
    frame(dt, time, aim, menu) {
      if (!run) return;
      const r = run.r, live = run.launched, s = run.s, sp = Math.hypot(run.vx, run.vs);
      // Rock
      bandT += dt;
      const pull = live ? 0 : aim.pull * 3.2, px = live ? run.x : -aim.x * pull * 0.45, ps = live ? s : -pull, idle = live ? 0 : Math.sin(time * 2.2) * 0.06 * (1 - aim.pull);
      const ry = live ? run.y : run.y - aim.pull * 0.7 + idle;
      const hot = run.kimia > 0; glow = hot ? 1 : Math.max(0, glow - dt * 2.5);
      body.material.emissive.setRGB(0.75 * glow, 0.42 * glow, 0.02 * glow);
      if (hot && live) for (let i = 0; i < 2; i++) emit(dust, { x: run.x + rnd(r), y: run.y + rnd(r), s: s - r * 0.5, vx: rnd(3), vy: 1 + Math.random() * 3, vs: sp * 0.35, k: 0.5, life: 0.5, max: 0.5, c: i ? 0xffc928 : 0xffe680 });
      rock.position.set(px, ry, -ps); rock.scale.setScalar(r * (1 + glow * 0.12));
      if (live && (!run.done || run.finished) && sp > 0.2) { P.set(-run.vs, 0, -run.vx).normalize(); Q.setFromAxisAngle(P, (sp * dt) / r); spin.quaternion.premultiply(Q); }
      if (!live) spin.rotation.set(Math.sin(time * 1.6) * 0.05 - aim.pull * 0.12, Math.sin(time * 0.9) * 0.22 * (1 - aim.pull) + aim.x * 0.4, Math.sin(time * 1.3) * 0.07);
      wobV += (-wob * 260 - wobV * 9) * dt; wob += wobV * dt; const q = Math.max(-0.17, Math.min(0.17, wob));
      squash.scale.set(1 + q * 0.6, 1 - q, 1 + q * 0.6);
      if ((blink -= dt) < 0) blink = 1.6 + Math.random() * 3; if ((ouchT -= dt) < 0) ouchT = 0;
      const airborne = live && !run.grounded, ey = ouchT ? 0.35 : blink < 0.11 ? 0.12 : airborne ? 1.25 : 1;
      face.eyes.forEach((e) => { e.scale.y = damp(e.scale.y, ey, 30, dt); }); face.ouch.visible = !!ouchT || airborne || aim.pull > 0.6; face.smile.visible = !face.ouch.visible;
      if (live && run.grounded && sp > 9 && Math.random() < sp * dt * 1.1) { const side = Math.random() < 0.5 ? -1 : 1, k = 0.14 + Math.random() * 0.16 * r; emit(dust, { x: run.x + side * r * (0.35 + Math.random() * 0.4), y: run.y - r * 0.9, s: s - r * 0.3, vx: side * (1.5 + Math.random() * 3.5), vy: 1.5 + Math.random() * 3, vs: sp * 0.45, k, life: 0.38, max: 0.38, c: run.mud ? w.patch : dustCol }); };

      // Terrain chunks
      const ci = Math.floor((s - BEHIND) / CHUNK), ce = Math.floor((s + AHEAD) / CHUNK);
      for (const [k, m] of chunks) if (k < ci || k > ce) { scene.remove(m); free.push(m); chunks.delete(k); }
      for (let i = ci; i <= ce; i++) if (!chunks.has(i)) chunks.set(i, chunkMesh(i));

      // Props
      for (const k in inst) inst[k].count = 0;
      for (const o of run.objs) {
        if (o.s < s - BEHIND) continue; if (o.s > s + AHEAD) break; if (o.broken) continue;
        if (o.amp) { // strolling: face the walking direction, with a little bob in the step
          if (o.flee) { // running away, arms in the air
            const gone = s > o.s + 1; add(`${o.type}-up`, o.x, o.y + (gone ? 0 : Math.abs(Math.sin(run.time * 15)) * 0.3), -o.s, gone ? 0 : Math.PI - o.flee * 0.7, 1.15, 1.15, 1.15, 0, gone ? 0 : Math.sin(run.time * 15) * 0.16); continue;
          }
          const c = Math.cos(run.time * o.speed + o.phase), st = live ? Math.sin(run.time * 11 + o.phase) : 0;
          add(o.type, o.x, o.y + Math.abs(st) * 0.12, -o.s, c * 1.1, 1.15, 1.15, 1.15, 0, st * 0.08); continue;
        }
        o.wob = Math.max(0, o.wob - dt * 1.8); const near = o.wob ? Math.sin(time * 38) * o.wob * 0.16 : 0;
        const grow = Math.min(1, (s + AHEAD - o.s) / 25);
        add(o.type, o.x, o.y - 0.12, -o.s, o.rot, grow, grow * (1 - Math.abs(near)), grow, 0, near);
        // Red ring = the rock is not strong enough (at this speed) to break it
        const imp = live ? impactOf(run) : run.power * 1.1;
        if (o.tough > imp && o.s < s + 130 && o.s > s - 4) {
          const gx = (T.height(o.x + 1, o.s) - T.height(o.x - 1, o.s)) / 2, gs = (T.height(o.x, o.s + 1) - T.height(o.x, o.s - 1)) / 2, k = o.r + 0.75;
          add('ring', o.x, o.y + 0.16, -o.s, 0, k, 1, k, Math.atan(gs), Math.atan(gx));
        }
      }
      for (const c of run.coinsList) { if (c.s < s - BEHIND) continue; if (c.s > s + 170) break; if (!c.got) add('coin', c.x, c.y + Math.sin(time * 3 + c.s) * 0.12, -c.s, time * 3 + c.s * 0.3); }
      waves = waves.map((a) => a + dt * 1.7).filter((a) => a < 1);
      for (const a of waves) if (a > 0) add('wave', run.x, T.height(run.x, s) + 0.5, -s, 0, 2 + a * 22, 1, 2 + a * 22, Math.atan(w.slope));
      for (const m of scenery.children) { const q = m.userData; m.visible = q.s > s - 6 && q.s < s + AHEAD; if (m.visible) m.rotation.y = Math.max(-0.8, Math.min(0.8, Math.atan2(cam.x - q.x, cam.z + q.s) * 0.55)); }
      for (const a of tumblers) {
        if (!a.up) {
          a.vy -= 22 * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.s += a.vs * dt; a.rx += 9 * dt;
          const h = T.height(a.x, a.s); if (a.y < h && a.vy < 0) { a.y = h; if (a.vy < -7) { a.vy *= -0.35; a.vs *= 0.35; a.vx *= 0.35; } else a.up = 0.001; }
          add(`${a.type}-up`, a.x, a.y + 1.1 * (1 - Math.cos(a.rx)), -a.s, 0, 1.15, 1.15, 1.15, -a.rx);
        } else { a.up += dt; add(`${a.type}-up`, a.x, a.y + Math.abs(Math.sin(a.up * 7)) * 0.35, -a.s, 0, 1.15, 1.15 * Math.min(1, 0.4 + a.up * 4), 1.15, 0, Math.sin(a.up * 10) * 0.2); }
      }
      flying = flying.filter((a) => (a.life -= dt) > 0);
      for (const a of flying) { a.vy -= (a.paper ? 11 : 20) * dt; if (a.paper) { a.vy = Math.max(a.vy, -3); a.x += Math.sin(time * 6 + a.r) * 3 * dt; } a.x += a.vx * dt; a.s += a.vs * dt; a.y = Math.max(a.y + a.vy * dt, T.height(a.x, a.s) + 0.6); const k = Math.min(1, a.life * 3); if (a.paper) add('paper', a.x, a.y, -a.s, a.r, k, k, k, time * 5 + a.r, Math.sin(time * 4 + a.r)); else add('coin', a.x, a.y, -a.s, time * 8 + a.r, k * 0.8); }
      for (const d of decor) { if (d.s < s - BEHIND) continue; if (d.s > s + AHEAD) break; add(d.type, d.x, d.y, -d.s, d.r, d.k); }
      if (!live && aim.pull > 0.02) trajectory(run, aim.pull, aim.x, 16).forEach((p, i) => add('dot', p.x, p.y, -p.s, 0, 1.5 - i * 0.05));

      for (const p of [debris, dust]) {
        const isD = p === debris;
        p.list = p.list.filter((a) => (a.life -= dt) > 0);
        p.list.forEach((a, i) => {
          a.vy -= (isD ? (a.light ? 9 : 24) : -1) * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.s += a.vs * dt;
          if (isD) { const h = T.height(a.x, a.s) + 0.15; if (a.y < h) { a.y = h; a.vy = Math.abs(a.vy) * 0.4; a.vs *= 0.6; a.vx *= 0.6; } a.rx += a.sx * dt; }
          const f = a.life / a.max, k = a.k * (isD ? Math.min(1, f * 3) : Math.sin(Math.PI * Math.min(1, 0.25 + (1 - f) * 0.75)));
          M.compose(P.set(a.x, a.y, -a.s), Q.setFromEuler(E.set(a.rx || 0, a.ry || 0, 0)), S.setScalar(Math.max(0.001, k))); p.m.setMatrixAt(i, M); p.m.setColorAt(i, C.set(a.c));
        });
        p.m.count = p.list.length; p.m.instanceColor.needsUpdate = true;
      }
      for (const k in inst) { inst[k].visible = inst[k].count > 0; inst[k].instanceMatrix.needsUpdate = true; }
      boostTex.offset.y = -time * 1.6;

      // Slingshot and bands
      const px0 = r + 1.1, y0 = T.height(0, 0); posts.forEach((m, i) => m.position.set((i ? 1 : -1) * px0, y0 - 0.3, 0));
      sling.visible = s < 40;
      bands.forEach((b, i) => {
        b.visible = sling.visible; const sd = i ? 1 : -1, ax = sd * (px0 + 0.5), ay = y0 + 3.9, az = 0;
        const snap = Math.exp(-bandT * 7) * Math.sin(bandT * 40), tx = live ? 0 : px + sd * r * 0.55, ty = live ? ay - 0.5 + snap * 0.6 : ry, tz = live ? -snap * 2.4 : -ps + r * 0.8;
        P.set(tx - ax, ty - ay, tz - az); const l = P.length(); b.position.set((ax + tx) / 2, (ay + ty) / 2, (az + tz) / 2); b.scale.set(1, l, 1); b.quaternion.setFromUnitVectors(UP, P.normalize());
      });
      arch.visible = w.length < s + AHEAD; if (arch.visible) arch.position.set(T.center(w.length), T.profile(w.length) - 0.4, -w.length);
      flags.forEach((f, i) => { f.visible = best > 60 && best < w.length - 5 && best < s + AHEAD; if (f.visible) { const x = T.center(best) + (i ? 12.6 : -12.6); f.position.set(x, T.height(x, best) - 0.1, -best); f.rotation.y = Math.sin(time * 3) * 0.2; } });

      // Camera
      const wide = W > H, dist = (wide ? 8.5 : 10) + r * 2.6, up = 4 + r * 1.6, look = 10;
      const lat = live ? run.x * 0.86 + T.center(s) * 0.14 : 0, tx = lat, tz = -s + dist, gy = T.height(tx, s - dist), ty = Math.max(run.y + up, gy + 2.2);
      const lx = live ? run.x * 0.8 + T.center(s + 26) * 0.2 : 0, ly = run.y - 1.2, lz = -s - look, k = cam.snap ? 1e3 : 7;
      cam.x = damp(cam.x, tx, k, dt); cam.y = damp(cam.y, ty, cam.snap ? 1e3 : 5, dt); cam.z = damp(cam.z, tz, cam.snap ? 1e3 : 16, dt);
      cam.lx = damp(cam.lx, lx, k, dt); cam.ly = damp(cam.ly, ly, k, dt); cam.lz = damp(cam.lz, lz, cam.snap ? 1e3 : 16, dt); cam.snap = false;
      cam.shake = Math.max(0, cam.shake - dt * 2.4); const sh = calm ? 0 : cam.shake * cam.shake * 0.9;
      camera.position.set(cam.x + Math.sin(time * 71) * sh, cam.y + Math.sin(time * 87) * sh, cam.z);
      camera.lookAt(cam.lx, cam.ly, cam.lz);
      cam.fov = damp(cam.fov, (wide ? 50 : 66) + (calm ? 0 : Math.min(12, sp * 0.22)), 3, dt); camera.fov = cam.fov;
      cam.off = damp(cam.off, menu, 9, dt);
      camera.setViewOffset(W, H, 0, H * ((wide ? 0.3 : 0.27) * cam.off - (wide ? 0.04 : 0.08)), W, H); // slides the rock up when the menu is open
      camera.updateProjectionMatrix();
      back.position.set(camera.position.x, camera.position.y - 8, camera.position.z);
      clouds.forEach((c, i) => { c.position.x += dt * (1 + (i % 3)); if (c.position.x > 460) c.position.x = -460; });
      sun.position.set(run.x - 22, run.y + 48, -s + 14); sun.target.position.set(run.x, run.y, -s - 10);
      if (snow) { snow.position.set(cam.x, cam.y - 3, cam.z - 36); const p = snow.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * fall; if (y < -15) y += 30; if (y > 15) y -= 30; p.setY(i, y); let z = p.getZ(i) + dt * sp * 0.6; if (z > 30) z -= 60; p.setZ(i, z); } p.needsUpdate = true; }
      renderer.render(scene, camera);
    },
  };
  return api;
}
