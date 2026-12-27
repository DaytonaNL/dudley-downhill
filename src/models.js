// Every model is built from simple shapes in code, so there are no image or model files to download.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { OBJECTS } from './data.js';

const col = new THREE.Color();
function part(geo, color, [x = 0, y = 0, z = 0] = [], [rx = 0, ry = 0, rz = 0] = [], [sx = 1, sy = 1, sz = 1] = [], flat = false) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.scale(sx, sy, sz);
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  g.translate(x, y, z);
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (flat) g.computeVertexNormals();
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  col.set(color);
  for (let i = 0; i < n; i++) c.set([col.r, col.g, col.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
const box = (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
const ball = (r, d = 2) => new THREE.IcosahedronGeometry(r, d);
const cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const dark = (c, f = 0.72) => new THREE.Color(c).multiplyScalar(f);

// One chunky cartoon person. up = arms in the air, used while tumbling and waving.
function human([a, b], up, extras = []) {
  const skin = 0xf0b48a, ink = 0x33265c, g = [
    part(new THREE.CapsuleGeometry(0.42, 0.55, 4, 12), a, [0, 1.05]), part(ball(0.44), skin, [0, 1.95]),
    ...[-0.2, 0.2].flatMap((x) => [part(cyl(0.15, 0.15, 0.6, 8), ink, [x, 0.35]), part(box(0.28, 0.18, 0.44, 0.08), b, [x, 0.09, 0.08]), part(ball(0.06, 1), ink, [x * 0.8, 2, 0.41])]),
    part(ball(0.09, 1), 0xe89a72, [0, 1.9, 0.45]),
  ];
  for (const s of [-1, 1]) g.push(part(new THREE.CapsuleGeometry(0.13, 0.5, 3, 8), a, [s * 0.58, up ? 1.75 : 1.1, 0], [0, 0, up ? -s * 0.5 : s * 0.3]), part(ball(0.15, 1), skin, [s * (up ? 0.76 : 0.7), up ? 2.15 : 0.74, 0]));
  return [...g, ...extras];
}
const PEOPLE = {
  hiker: (c, up) => human(c, up, [part(cyl(0.62, 0.66, 0.08, 14), c[1], [0, 2.22]), part(cyl(0.32, 0.4, 0.3, 12), c[1], [0, 2.38]), part(box(0.7, 0.8, 0.36), 0xe2574c, [0, 1.15, -0.5])]),
  tourist: (c, up) => human(c, up, [part(cyl(0.75, 0.75, 0.07, 14), 0xf5d35c, [0, 2.22]), part(cyl(0.34, 0.4, 0.26, 12), 0xf5d35c, [0, 2.36]), part(box(0.4, 0.28, 0.2, 0.05), 0x33265c, [0, 1.25, 0.48]), part(cyl(0.1, 0.1, 0.16, 10), 0x9be8ff, [0, 1.25, 0.6], [Math.PI / 2])]),
  skier: (c, up) => human(c, up, [part(ball(0.47), c[1], [0, 2.1, -0.03], [], [1, 0.8, 1]), part(ball(0.16, 1), 0xffffff, [0, 2.55]), part(cyl(0.46, 0.46, 0.2, 12), 0xffffff, [0, 1.58]), ...[-0.22, 0.22].map((x) => part(box(0.2, 0.06, 1.9, 0.03), 0x19c7c1, [x, 0.03, 0.1]))]),
  shopper: (c, up) => human(c, up, [part(ball(0.47), 0x5a3422, [0, 2.1, -0.08], [], [1, 0.85, 1]), part(ball(0.2, 1), 0x5a3422, [0, 2.55, -0.2]), ...[-1, 1].map((s) => part(box(0.34, 0.45, 0.22, 0.04), s < 0 ? c[1] : 0xff6fa0, [s * 0.8, up ? 2.45 : 0.45, 0]))]),
  raver: (c, up) => human(c, up, [part(cyl(0.45, 0.45, 0.34, 12), 0xff4fa0, [0, 2.32]), part(new THREE.TorusGeometry(0.5, 0.07, 6, 16, Math.PI), c[1], [0, 2.02]), ...[-1, 1].map((s) => part(cyl(0.2, 0.2, 0.16, 12), c[1], [s * 0.5, 2, 0], [0, 0, Math.PI / 2])), part(box(0.62, 0.16, 0.1, 0.04), c[1], [0, 2.02, 0.42])]),
  baker: (c, up) => human(c, up, [part(cyl(0.38, 0.36, 0.36, 12), 0xffffff, [0, 2.42]), part(ball(0.5, 2), 0xffffff, [0, 2.72], [], [1, 0.55, 1]), part(box(0.6, 0.8, 0.1, 0.05), c[1], [0, 0.98, 0.4]), part(box(0.34, 0.08, 0.08, 0.03), 0x5a3422, [0, 1.8, 0.45])]),
  explorer: (c, up) => human(c, up, [part(cyl(0.72, 0.74, 0.07, 14), c[1], [0, 2.22]), part(cyl(0.32, 0.4, 0.34, 12), c[1], [0, 2.4]), part(cyl(0.41, 0.41, 0.09, 12), 0xe2574c, [0, 2.3]), part(box(0.14, 1.1, 0.1, 0.03), c[1], [0, 1.15, 0.42], [0, 0, 0.7])]),
  // Businessman: messy brown hair, short beard, bright blue suit, loose dotted tie, brown shoes, papers and a pen
  tycoon: ([suit, navy], up) => {
    const skin = 0xf3b48c, ink = 0x2a1f3d, hair = 0x7a4526, beard = 0x5a3320, white = 0xffffff, lapel = dark(suit, 1.35), shade = dark(suit, 0.82);
    return [
      part(box(1.0, 1.1, 0.64, 0.14), suit, [0, 1.42]), part(box(1.08, 0.26, 0.7, 0.08), shade, [0, 0.95]), // jacket
      part(box(0.42, 0.95, 0.1, 0.03), white, [0, 1.48, 0.31]), part(box(0.36, 0.12, 0.1, 0.02), ink, [0, 0.98, 0.34]), part(box(0.13, 0.1, 0.06, 0.01), 0xd8dce6, [0, 0.98, 0.39]),
      part(box(0.17, 0.62, 0.08, 0.03), navy, [0.03, 1.4, 0.39], [0, 0, 0.08]), part(box(0.2, 0.15, 0.1, 0.03), navy, [0, 1.76, 0.39]), // loose tie with dots
      ...[[0, 1.62], [0.06, 1.5], [0, 1.39], [0.07, 1.27], [0.02, 1.16]].map(([x, y]) => part(ball(0.022, 0), white, [x + 0.01, y, 0.44])),
      ...[-1, 1].flatMap((s) => [
        part(box(0.17, 0.8, 0.1, 0.03), lapel, [s * 0.27, 1.5, 0.34], [0, 0, s * 0.24]), part(box(0.2, 0.14, 0.1, 0.02), white, [s * 0.15, 1.93, 0.34], [0, 0, -s * 0.5]),
        part(box(0.4, 0.82, 0.44, 0.08), suit, [s * 0.25, 0.55]), part(box(0.42, 0.12, 0.46, 0.05), shade, [s * 0.25, 0.24]), part(box(0.38, 0.2, 0.66, 0.08), 0x9a5230, [s * 0.26, 0.12, 0.1]), part(box(0.4, 0.06, 0.68, 0.02), beard, [s * 0.26, 0.03, 0.1]),
        ...(up ? [part(box(0.3, 0.85, 0.34, 0.1), suit, [s * 0.72, 2.0, 0], [0, 0, -s * 0.45]), part(ball(0.2), skin, [s * 0.95, 2.52, 0])]
          : [part(box(0.3, 0.66, 0.34, 0.1), suit, [s * 0.64, 1.5, 0.02], [0, 0, s * 0.12]), part(box(0.28, 0.28, 0.62, 0.09), suit, [s * 0.62, 1.2, 0.28], [0, -s * 0.35, 0]), part(box(0.25, 0.23, 0.1, 0.03), white, [s * 0.52, 1.2, 0.57], [0, -s * 0.35, 0]), part(ball(0.18), skin, [s * 0.47, 1.21, 0.68])]),
        part(ball(0.075, 1), ink, [s * 0.2, 2.42, 0.45], [], [1, 1.25, 0.6]), part(box(0.24, 0.07, 0.08, 0.02), beard, [s * 0.21, 2.61, 0.46], [0, 0, -s * 0.2]), part(ball(0.12, 1), skin, [s * 0.52, 2.36, 0]),
        part(box(0.12, 0.42, 0.5, 0.04), beard, [s * 0.46, 2.18, 0.12]),
      ]),
      part(cyl(0.2, 0.22, 0.3, 10), skin, [0, 1.98]), part(box(1.0, 1.0, 0.88, 0.26), skin, [0, 2.4]), part(ball(0.12, 1), dark(skin, 0.9), [0, 2.31, 0.5]),
      part(box(0.86, 0.3, 0.6, 0.12), beard, [0, 2.02, 0.2]), part(box(0.46, 0.09, 0.1, 0.03), beard, [0, 2.19, 0.45]), part(box(0.24, 0.06, 0.06, 0.02), 0xc4604a, [0, 2.11, 0.5]),
      // Messy waves
      part(box(0.96, 0.75, 0.3, 0.1), hair, [0, 2.6, -0.36]),
      ...[[-0.42, 2.85, 0.24, 0.24], [-0.14, 3.0, 0.32, 0.28], [0.2, 2.95, 0.34, 0.27], [0.45, 2.82, 0.2, 0.24], [-0.52, 2.72, -0.08, 0.23], [0.55, 2.7, -0.08, 0.24], [-0.22, 3.02, -0.04, 0.3], [0.2, 3.04, -0.02, 0.3], [-0.5, 2.45, -0.3, 0.2], [0.55, 2.42, -0.3, 0.22], [0, 2.95, -0.3, 0.3]]
        .map(([x, y, z, r], i) => part(ball(r, 1), i % 3 === 1 ? dark(hair, 1.25) : hair, [x, y, z], [i, i * 2, 0], [1.25, 0.8, 1], true)),
      ...[[-0.62, 2.95, 0.6], [0.66, 2.92, -0.6], [0.72, 2.56, -1], [-0.68, 2.6, 1]].map(([x, y, q]) => part(cone(0.09, 0.3, 5), hair, [x, y, -0.05], [0, 0, q])),
      ...(up ? [] : [part(box(0.62, 0.78, 0.04, 0.01), 0xe4e6ee, [-0.4, 1.38, 0.78], [-0.15, 0, 0.12]), part(box(0.62, 0.78, 0.04, 0.01), white, [-0.34, 1.34, 0.84], [-0.15, 0, 0.04]), part(cyl(0.035, 0.035, 0.5, 6), 0xd8dce6, [0.45, 1.36, 0.84], [0, 0, -0.5])]),
    ];
  },
};
const build = {
  sign([a, b]) { return [part(cyl(0.1, 0.12, 2, 6), b, [0, 1]), part(box(1.7, 0.75, 0.16), a, [0, 1.75, 0], [0, 0, 0.06]), part(cone(0.24, 0.5, 3), b, [0.45, 1.77, 0.12], [0, 0, -1.5], [1, 1, 0.3])]; },
  hay([a, b]) { return [part(cyl(0.85, 0.85, 1.7, 14), a, [0, 0.82, 0], [0, 0, Math.PI / 2]), ...[-0.45, 0.45].map((x) => part(cyl(0.88, 0.88, 0.12, 14), b, [x, 0.82, 0], [0, 0, Math.PI / 2]))]; },
  crate([a, b]) {
    const g = [part(box(1.6, 1.6, 1.6), a, [0, 0.8])];
    for (const y of [0.16, 1.44]) g.push(part(box(1.74, 0.26, 1.74, 0.06), b, [0, y]));
    for (const x of [-0.72, 0.72]) for (const z of [-0.72, 0.72]) g.push(part(box(0.28, 1.6, 0.28, 0.06), b, [x, 0.8, z]));
    return g;
  },
  fence([a, b]) {
    const g = [];
    for (let i = -2; i <= 2; i++) g.push(part(box(0.36, 1.4, 0.18, 0.06), a, [i * 0.68, 0.7]), part(cone(0.25, 0.3, 4), a, [i * 0.68, 1.5], [0, Math.PI / 4], [1, 1, 0.5]));
    for (const y of [0.45, 1.05]) g.push(part(box(3.3, 0.2, 0.14, 0.05), b, [0, y, -0.12]));
    return g;
  },
  sapling([a, b]) { return [part(cyl(0.16, 0.24, 1.5, 7), b, [0, 0.75]), part(ball(1.05), a, [0, 2.3]), part(ball(0.7), dark(a, 0.88), [0.5, 1.8, 0.35]), part(ball(0.65), dark(a, 1.15), [-0.35, 2.9, 0.2])]; },
  cairn([a, b]) { return [part(ball(1.2, 1), b, [0, 0.55], [0.3, 0.2], [1.1, 0.6, 1], true), part(ball(0.9, 1), a, [0.1, 1.3], [0, 1], [1, 0.6, 1], true), part(ball(0.6, 1), b, [-0.05, 1.9], [0.5, 2], [1, 0.62, 1], true), part(ball(0.34, 1), a, [0.05, 2.3], [], [1, 0.7, 1], true)]; },
  shed([a, b]) {
    return [part(box(3.6, 2.4, 3), a, [0, 1.2]), part(cyl(2.5, 2.5, 3.5, 3), dark(a, 0.62), [0, 2.75], [-Math.PI / 2, 0, 0], [0.98, 1, 0.62], true),
      part(box(1.3, 1.7, 0.14, 0.05), b, [0, 0.95, 1.5]), part(box(0.12, 2, 0.06, 0.02), a, [0, 0.95, 1.6], [0, 0, 0.62]), part(box(0.12, 2, 0.06, 0.02), a, [0, 0.95, 1.6], [0, 0, -0.62]),
      ...[-1.75, 1.75].map((x) => part(box(0.22, 2.4, 0.22, 0.05), b, [x, 1.2, 1.45]))];
  },
  pot([a, b]) { return [part(new THREE.LatheGeometry([[0.01, 0], [0.45, 0], [0.8, 0.6], [0.72, 1.1], [0.42, 1.35], [0.55, 1.65], [0.4, 1.6]].map((p) => new THREE.Vector2(...p)), 12), a), part(cyl(0.83, 0.83, 0.2, 12), b, [0, 0.68])]; },
  cactus([a, b]) {
    const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 9);
    return [part(cap(0.5, 2.2), a, [0, 1.6]), part(cap(0.28, 0.6), a, [0.8, 1.7], [0, 0, Math.PI / 2]), part(cap(0.28, 0.7), a, [1.1, 2.2]), part(cap(0.25, 0.5), a, [-0.75, 1.2], [0, 0, Math.PI / 2]), part(cap(0.25, 0.5), a, [-1.02, 1.6]), part(ball(0.28, 1), b, [0, 3.3]), part(ball(0.18, 1), b, [1.1, 2.9])];
  },
  hoodoo([a, b]) { return [part(cyl(0.9, 1.4, 1.5, 8), b, [0, 0.75], [], [], true), part(cyl(0.6, 0.85, 1.2, 8), a, [0, 2.1], [], [], true), part(cyl(0.75, 0.6, 0.6, 8), b, [0, 3], [], [], true), part(ball(1.15, 1), a, [0, 3.7], [0.2, 0.6], [1.15, 0.6, 1.1], true)]; },
  wagon([a, b]) {
    const g = [part(box(3, 0.8, 2), a, [0, 1.2]), part(cyl(1.15, 1.15, 2.9, 14, 1), b, [0, 1.85], [0, 0, Math.PI / 2], [1, 1, 0.95])];
    for (const x of [-1, 1]) for (const z of [-1.05, 1.05]) g.push(part(cyl(0.65, 0.65, 0.18, 12), dark(a, 0.6), [x, 0.65, z], [Math.PI / 2]), part(cyl(0.2, 0.2, 0.24, 8), b, [x, 0.65, z], [Math.PI / 2]));
    return g;
  },
  tower([a, b]) {
    const g = [part(cyl(1.7, 1.7, 2.4, 14), b, [0, 5]), part(cone(2, 1.3, 14), a, [0, 6.8]), part(cyl(1.76, 1.76, 0.2, 14), a, [0, 4.4]), part(cyl(1.76, 1.76, 0.2, 14), a, [0, 5.6]), part(box(3.6, 0.25, 3.6, 0.05), a, [0, 3.7])];
    for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) g.push(part(cyl(0.16, 0.2, 3.8, 6), a, [x, 1.9, z]));
    for (const r of [0.8, -0.8]) g.push(part(box(0.16, 3.6, 0.12, 0.03), dark(a, 0.8), [0, 1.9, 1.25], [0, 0, r]));
    return g;
  },
  sled([a, b]) { return [part(box(1.4, 0.18, 2.2, 0.06), b, [0, 0.7]), ...[-0.55, 0.55].flatMap((x) => [part(box(0.14, 0.14, 2.5, 0.05), a, [x, 0.12]), part(box(0.14, 0.6, 0.14, 0.04), a, [x, 0.4, 0.7]), part(box(0.14, 0.6, 0.14, 0.04), a, [x, 0.4, -0.7])]), part(box(1.0, 0.5, 0.8), a, [0, 1.02, -0.2])]; },
  snowman([a, b]) {
    const k = 0x3b3355;
    return [part(ball(0.95), a, [0, 0.8]), part(ball(0.66), a, [0, 1.85]), part(ball(0.48), a, [0, 2.6]), part(cone(0.12, 0.6, 6), b, [0, 2.6, 0.65], [Math.PI / 2]), part(cyl(0.5, 0.5, 0.18, 12), 0xe2574c, [0, 2.24]),
      ...[-0.17, 0.17].map((x) => part(ball(0.07, 1), k, [x, 2.75, 0.43])), part(cyl(0.55, 0.55, 0.08, 12), k, [0, 3]), part(cyl(0.34, 0.36, 0.5, 12), k, [0, 3.25])];
  },
  pine([a, b]) { const g = [part(cyl(0.22, 0.3, 1.2, 7), 0x7a5038, [0, 0.6])]; [[1.5, 1.6, 1.6], [1.2, 1.5, 2.6], [0.85, 1.4, 3.6]].forEach(([r, h, y]) => g.push(part(cone(r, h, 9), a, [0, y]), part(cone(r * 0.62, h * 0.62, 9), b, [0, y + h * 0.22]))); return g; },
  ice([a, b]) { return [part(ball(1.3, 0), a, [0, 1.1], [0.4, 0.3], [1, 1.1, 1], true), part(cone(0.7, 2.6, 5), b, [0.35, 1.7, 0.1], [0, 0, -0.15], [], true), part(cone(0.55, 1.9, 5), a, [-0.7, 1.2, 0.2], [0, 0, 0.3], [], true)]; },
  cabin([a, b]) {
    const g = [part(box(4.2, 2.6, 3.4, 0.05), dark(a, 0.8), [0, 1.3])];
    for (let i = 0; i < 5; i++) for (const z of [-1.7, 1.7]) g.push(part(cyl(0.29, 0.29, 4.8, 8), a, [0, 0.3 + i * 0.52, z], [0, 0, Math.PI / 2]));
    g.push(part(cyl(3, 3, 4.4, 3), b, [0, 3.2], [-Math.PI / 2, 0, 0], [0.98, 1, 0.62], true), part(box(1, 1.6, 0.2, 0.05), 0xe2574c, [0, 0.85, 1.98]), part(box(0.8, 0.7, 0.2, 0.05), 0xffe08a, [1.4, 1.5, 1.98]), part(box(0.7, 1.4, 0.7, 0.05), 0x8d8799, [-1.2, 4.2]));
    return g;
  },
  bumper([a, b]) {
    return [part(cyl(1.35, 1.6, 2.5, 14), a, [0, 1.25]), part(ball(1.35, 2), a, [0, 2.45], [], [1, 0.42, 1]), part(cyl(1.47, 1.5, 0.42, 14), b, [0, 1.85]), part(cyl(1.55, 1.58, 0.42, 14), b, [0, 0.95])];
  },
  slider([a, b]) {
    return [part(box(3.1, 0.5, 2.2, 0.12), 0x4a4560, [0, 0.5]), ...[-1, 1].flatMap((x) => [-0.8, 0.8].map((z) => part(cyl(0.34, 0.34, 0.24, 10), 0x2b2145, [x * 1.1, 0.34, z * 1.35], [Math.PI / 2]))),
      part(cyl(1.25, 1.35, 1.5, 14), a, [0, 1.4]), part(cyl(1.37, 1.38, 0.4, 14), b, [0, 1.4]), part(ball(1.25), a, [0, 2.1], [], [1, 0.4, 1]), ...[-1, 1].map((s) => part(cone(0.4, 0.6, 3), 0xffd23f, [s * 1.75, 0.6, 0.4], [0, 0, -s * Math.PI / 2], [1, 1, 0.5]))];
  },
  beehive([a, b]) { return [part(box(1.1, 0.2, 1.1, 0.05), b, [0, 0.1]), ...[[0.78, 0.45], [0.86, 0.85], [0.7, 1.22], [0.42, 1.55]].map(([r, y], i) => part(ball(r), i % 2 ? dark(a, 0.88) : a, [0, y], [], [1, 0.36, 1])), part(ball(0.18, 1), b, [0, 0.75, 0.78])]; },
  barrel([a, b]) { return [part(new THREE.LatheGeometry([[0.01, 0], [0.62, 0], [0.86, 0.8], [0.62, 1.6], [0.01, 1.6]].map((p) => new THREE.Vector2(...p)), 12), a), ...[0.35, 1.25].map((y) => part(cyl(0.79, 0.79, 0.14, 12), b, [0, y]))]; },
  scarecrow([a, b]) { return [part(cyl(0.09, 0.09, 2.2, 6), 0x8a5a35, [0, 1.1]), part(cyl(0.09, 0.09, 2.2, 6), 0x8a5a35, [0, 1.7], [0, 0, Math.PI / 2]), part(box(0.85, 0.95, 0.5), a, [0, 1.45]), part(box(1.9, 0.34, 0.4), a, [0, 1.7]), part(ball(0.4), 0xffe6b0, [0, 2.3]), part(cyl(0.68, 0.7, 0.08, 12), b, [0, 2.55]), part(cone(0.4, 0.6, 10), b, [0, 2.85]), ...[-0.14, 0.14].map((x) => part(ball(0.06, 1), 0x33265c, [x, 2.34, 0.37]))]; },
  windmill([a, b]) { return [part(cyl(1.05, 1.75, 4.6, 8), a, [0, 2.3], [], [], true), part(cone(1.35, 1.2, 8), b, [0, 5.2]), part(box(0.8, 1.3, 0.2, 0.05), b, [0, 0.75, 1.62]), part(ball(0.28, 1), 0x5a3422, [0, 4.5, 1.35]), ...[0, 1, 2, 3].map((i) => { const q = i * Math.PI / 2 + 0.5; return part(box(0.55, 2.3, 0.08, 0.02), 0xffffff, [Math.sin(q) * 1.35, 4.5 + Math.cos(q) * 1.35, 1.45], [0, 0, -q]); })]; },
  minecart([a, b]) { return [part(box(2.3, 1.1, 1.7, 0.15), a, [0, 1.15]), part(box(2.5, 0.18, 1.9, 0.05), dark(a), [0, 1.68]), ...[-0.7, 0.7].flatMap((x) => [-0.8, 0.8].map((z) => part(cyl(0.42, 0.42, 0.2, 12), 0x33265c, [x, 0.42, z], [Math.PI / 2]))), ...[[-0.6, 0], [0.1, 0.3], [0.65, -0.1], [0, -0.4]].map(([x, z]) => part(ball(0.45, 0), b, [x, 1.85, z], [x * 3, z * 4], [], true))]; },
  saloon([a, b]) { return [part(box(4.4, 3.2, 2.8, 0.05), a, [0, 1.6]), part(box(4.8, 1.8, 0.3, 0.05), dark(a, 1.15), [0, 4, 1.4]), part(box(3.4, 0.8, 0.1, 0.03), b, [0, 4, 1.6]), part(box(5, 0.2, 1.4, 0.04), b, [0, 2.8, 1.9]), ...[-2.2, 0, 2.2].map((x) => part(cyl(0.1, 0.1, 2.8, 6), b, [x, 1.4, 2.4])), ...[-0.35, 0.35].map((x) => part(box(0.62, 1.1, 0.12, 0.03), b, [x, 1.1, 1.45])), ...[-1.5, 1.5].map((x) => part(box(0.9, 0.9, 0.12, 0.03), 0xffe08a, [x, 1.6, 1.42]))]; },
  skirack([a, b]) { return [...[-0.95, 0.95].map((x) => part(cyl(0.09, 0.09, 1.7, 6), 0x7a5038, [x, 0.85])), part(box(2.2, 0.16, 0.2, 0.05), 0x7a5038, [0, 1.4]), ...[-0.7, -0.4, 0.15, 0.45, 0.75].map((x, i) => part(box(0.17, 2.2, 0.08, 0.03), i % 2 ? b : a, [x, 1.15, 0.18], [-0.12, 0, (i - 2) * 0.03]))]; },
  igloo([a, b]) { return [part(ball(2.3), a, [0, 0.3], [], [1, 1, 1]), ...[0.7, 1.4, 2].map((y) => part(cyl(Math.sqrt(5.3 - (y - 0.3) ** 2) + 0.02, Math.sqrt(5.3 - (y - 0.42) ** 2) + 0.03, 0.08, 20), b, [0, y])), part(cyl(1, 1, 1.4, 14), a, [0, 0.5, 2], [Math.PI / 2]), part(cyl(0.68, 0.68, 1.5, 14), 0x4a5a8a, [0, 0.45, 2.03], [Math.PI / 2])]; },
  mailbox([a, b]) { return [part(cyl(0.12, 0.16, 0.9, 8), 0x33265c, [0, 0.4]), part(box(1.15, 1.2, 0.95, 0.12), a, [0, 1.3]), part(box(0.8, 0.14, 0.06, 0.02), 0x33265c, [0, 1.6, 0.48]), part(box(0.7, 0.4, 0.06, 0.02), b, [0, 1.15, 0.48])]; },
  bike([a, b]) {
    const T = (x) => part(new THREE.TorusGeometry(0.55, 0.09, 6, 18), b, [x, 0.62]), rod = (x, y, l, r) => part(cyl(0.07, 0.07, l, 6), a, [x, y], [0, 0, r]);
    return [T(-0.8), T(0.8), rod(-0.42, 0.95, 1, 0.85), rod(0.1, 1.05, 1, -0.75), rod(-0.05, 1.32, 1.05, 1.5), rod(0.65, 1.1, 1.2, 0.28), part(box(0.5, 0.14, 0.26, 0.06), b, [-0.45, 1.6]), part(box(0.14, 0.1, 0.9, 0.04), b, [0.48, 1.72]), part(box(0.5, 0.4, 0.6, 0.06), 0xc98a4e, [0.85, 1.5])];
  },
  flowercart([a, b]) { return [part(box(2.3, 0.6, 1.4, 0.06), a, [0, 0.95]), ...[-0.8, 0.8].map((z) => part(cyl(0.55, 0.55, 0.14, 12), 0x8a5a35, [0.4, 0.55, z], [Math.PI / 2])), ...[...Array(11)].map((_, i) => part(ball(0.27, 1), [b, 0xffd84f, 0xffffff, 0xb98aff][i % 4], [-0.95 + (i % 6) * 0.38, 1.4 + (i % 2) * 0.18, i < 6 ? 0.35 : -0.3]))]; },
  lamppost([a, b]) { return [part(cyl(0.3, 0.42, 0.6, 8), a, [0, 0.3]), part(cyl(0.11, 0.15, 3.6, 8), a, [0, 2.2]), part(cyl(0.42, 0.26, 0.8, 6), b, [0, 4.3]), part(cone(0.52, 0.45, 6), a, [0, 4.9]), part(box(1.1, 0.1, 0.1, 0.03), a, [0, 3.6])]; },
  stall([a, b]) { return [part(box(3.4, 1.1, 1.7, 0.06), 0xb87440, [0, 0.6]), ...[-1.6, 1.6].map((x) => part(cyl(0.08, 0.08, 3, 6), 0x7a5038, [x, 1.5, 0.8])), ...[0, 1, 2, 3, 4, 5].map((i) => part(box(0.62, 0.14, 2.5, 0.03), i % 2 ? b : a, [-1.55 + i * 0.62, 3, 0.1], [0.22])), ...[...Array(8)].map((_, i) => part(ball(0.24, 1), [0xff7a2f, 0x8fdc5a, 0xffd23f][i % 3], [-1.3 + i * 0.37, 1.3, 0.35 - (i % 2) * 0.5]))]; },
  column([a, b]) { return [part(cyl(1.05, 1.1, 0.3, 14), dark(a), [0, 0.15]), part(cyl(0.95, 0.95, 2.9, 14), 0xfff3dc, [0, 1.7]), part(cyl(1.08, 1.08, 0.28, 14), a, [0, 3.2]), part(ball(1), a, [0, 3.3], [], [1, 0.6, 1]), part(ball(0.16, 1), b, [0, 4]), ...[[0, b], [1.5, 0xe2574c], [3, 0x3f7fe0], [4.6, 0xff6fa0]].map(([q, c]) => part(box(1, 1.6, 0.1, 0.03), c, [Math.sin(q) * 0.93, 1.75, Math.cos(q) * 0.93], [0, q]))]; },
  van([a, b]) { return [part(box(2.5, 1.9, 4, 0.25), a, [0, 1.65]), part(box(2.54, 0.45, 4.04, 0.1), b, [0, 1.25]), part(box(2.1, 0.75, 0.1, 0.04), 0x6fb8dc, [0, 2.1, 2]), ...[-0.85, 0.85].map((x) => part(ball(0.2, 1), 0xffe08a, [x, 1.1, 2])), ...[-1.15, 1.15].flatMap((x) => [-1.2, 1.2].map((z) => part(cyl(0.5, 0.5, 0.36, 12), 0x33265c, [x, 0.5, z], [0, 0, Math.PI / 2])))]; },
  kiosk([a, b]) { return [part(cyl(1.8, 1.8, 1.1, 8), a, [0, 0.55], [], [], true), part(cyl(1.6, 1.6, 1.5, 8), b, [0, 1.8], [], [], true), part(cone(2.4, 1.2, 8), a, [0, 3.1], [], [], true), part(ball(0.28, 1), 0xffd23f, [0, 3.9]), ...[...Array(8)].map((_, i) => part(cyl(0.09, 0.09, 1.6, 5), a, [Math.sin(i * 0.785 + 0.39) * 1.65, 1.8, Math.cos(i * 0.785 + 0.39) * 1.65]))]; },
  tram([a, b]) { return [part(box(2.9, 2.7, 5, 0.3), a, [0, 1.9]), part(box(2.96, 0.95, 4.4, 0.1), 0x8fd4ee, [0, 2.4]), part(box(2.3, 1, 0.12, 0.05), 0x8fd4ee, [0, 2.4, 2.5]), part(box(3, 0.4, 5.05, 0.1), b, [0, 0.75]), part(box(2.2, 0.25, 3.8, 0.08), b, [0, 3.35]), part(box(1.4, 0.36, 0.1, 0.03), b, [0, 3.05, 2.52]), ...[-0.9, 0.9].map((x) => part(ball(0.22, 1), 0xffffff, [x, 1.3, 2.48])), part(box(0.08, 0.9, 1.2, 0.02), b, [0, 3.8, 0], [0.5])]; },
  cone([a, b]) { return [part(box(1.3, 0.16, 1.3, 0.05), a, [0, 0.08]), part(cone(0.55, 1.6, 14), a, [0, 0.9]), part(cyl(0.27, 0.38, 0.32, 14), b, [0, 0.85])]; },
  bin([a, b]) { return [part(cyl(0.68, 0.55, 1.35, 12), a, [0, 0.68]), part(cyl(0.76, 0.76, 0.14, 12), b, [0, 1.38]), part(ball(0.7), b, [0, 1.42], [], [1, 0.45, 1]), part(box(0.5, 0.5, 0.1, 0.04), 0xffffff, [0, 0.75, 0.6])]; },
  scooter([a, b]) { return [part(box(1.5, 0.45, 0.5, 0.15), a, [-0.15, 0.75]), part(box(0.8, 0.22, 0.45, 0.08), b, [-0.45, 1.12]), part(box(0.2, 1.2, 0.55, 0.08), a, [0.72, 1.05], [0, 0, 0.25]), part(box(0.12, 0.1, 1.1, 0.04), b, [0.55, 1.75]), part(ball(0.17, 1), 0xffe08a, [0.82, 1.5]), ...[-0.75, 0.9].map((x) => part(cyl(0.38, 0.38, 0.22, 12), b, [x, 0.38], [Math.PI / 2]))]; },
  vending([a, b]) { return [part(box(1.9, 2.9, 1.4, 0.12), a, [0, 1.45]), part(box(1.15, 1.8, 0.1, 0.04), b, [-0.25, 1.75, 0.7]), ...[...Array(9)].map((_, i) => part(cyl(0.11, 0.11, 0.34, 7), [0xffd23f, 0xff4fa0, 0x3fd08a][(i * 2) % 3], [-0.6 + (i % 3) * 0.35, 1.2 + Math.floor(i / 3) * 0.55, 0.78])), part(box(1.2, 0.34, 0.1, 0.03), 0x2a1f4d, [-0.25, 0.5, 0.7]), part(box(0.3, 0.7, 0.1, 0.03), 0xffffff, [0.65, 1.7, 0.7])]; },
  neonsign([a, b]) { return [part(cyl(0.14, 0.18, 2.2, 7), a, [0, 1.1]), part(box(2.3, 1.9, 0.3, 0.12), a, [0, 3.1]), part(new THREE.TorusGeometry(0.62, 0.09, 6, 20), b, [0, 3.1, 0.2]), part(cone(0.3, 0.55, 3), 0xff4fa0, [0.04, 3.1, 0.22], [0, 0, -Math.PI / 2], [1, 1, 0.4]), ...[-0.85, 0.85].map((y) => part(box(2.1, 0.08, 0.1, 0.03), 0xffe04f, [0, 3.1 + y, 0.18]))]; },
  taxi([a, b]) { return [part(box(2.2, 0.85, 4, 0.25), a, [0, 0.95]), part(box(1.9, 0.8, 2, 0.25), a, [0, 1.65, -0.2]), part(box(1.95, 0.5, 1.6, 0.1), 0x6fb8dc, [0, 1.68, -0.2]), part(box(1.6, 0.5, 0.1, 0.05), 0x6fb8dc, [0, 1.65, 0.85]), part(box(0.8, 0.3, 0.35, 0.06), 0xffffff, [0, 2.2, -0.2]), ...[-3, -1, 1, 3].map((i) => part(box(0.26, 0.26, 4.03, 0.02), i % 4 === 1 ? b : 0xffffff, [i * 0.28, 0.72, 0])), ...[-1, 1].flatMap((x) => [-1.2, 1.2].map((z) => part(cyl(0.44, 0.44, 0.34, 12), b, [x, 0.44, z], [0, 0, Math.PI / 2])))]; },
  foodtruck([a, b]) { return [part(box(4.2, 2.5, 2.2, 0.2), a, [0, 1.75]), part(box(2.5, 1, 0.1, 0.03), 0xffe6a6, [-0.4, 2.1, 1.1]), ...[...Array(6)].map((_, i) => part(box(0.46, 0.1, 0.95, 0.02), i % 2 ? 0xffffff : b, [-1.55 + i * 0.46, 2.75, 1.5], [0.35])), part(box(0.7, 0.9, 0.1, 0.03), 0x6fb8dc, [1.55, 2.1, 1.1]), part(ball(0.55), 0xffd23f, [-0.6, 3.4], [], [1.5, 0.6, 1]), part(ball(0.55), 0xc4604a, [-0.6, 3.15], [], [1.6, 0.35, 1]), ...[-1.3, 1.3].flatMap((x) => [-1, 1].map((z) => part(cyl(0.48, 0.48, 0.3, 12), 0x2a1f4d, [x, 0.48, z], [Math.PI / 2])))]; },
  billboard([a, b]) { return [...[-1.4, 1.4].map((x) => part(cyl(0.15, 0.2, 3, 7), a, [x, 1.5])), part(box(4.5, 2.7, 0.35, 0.08), a, [0, 4.1]), part(box(4.1, 2.3, 0.1, 0.03), b, [0, 4.1, 0.18]), part(ball(0.75, 1), 0x958da6, [-0.8, 4, 0.25], [], [1, 1, 0.3], true), ...[-1.05, -0.6].map((x) => part(ball(0.12, 1), 0x2b2145, [x, 4.15, 0.48])), ...[0.6, 0, -0.6].map((y, i) => part(box(1.3 - i * 0.25, 0.26, 0.1, 0.03), i ? 0xff4f7b : a, [1, 4.1 + y, 0.25]))]; },
  lollipop([a, b]) { return [part(cyl(0.1, 0.1, 2, 7), 0xffffff, [0, 1]), part(cyl(0.95, 0.95, 0.36, 20), a, [0, 2.5], [Math.PI / 2]), part(new THREE.TorusGeometry(0.6, 0.1, 6, 20), b, [0, 2.5, 0.16]), part(new THREE.TorusGeometry(0.26, 0.1, 6, 14), b, [0, 2.5, 0.16])]; },
  gumdrop([a, b]) { return [part(ball(1), a, [0, 0.55], [], [1, 1.15, 1]), ...[...Array(12)].map((_, i) => part(ball(0.08, 0), b, [Math.sin(i * 2.4) * (0.55 + (i % 3) * 0.15), 0.85 + ((i * 7) % 6) * 0.13, Math.cos(i * 2.4) * (0.55 + (i % 3) * 0.15)]))]; },
  candycane([a, b]) { const g = []; for (let i = 0; i < 8; i++) g.push(part(cyl(0.24, 0.24, 0.31, 9), i % 2 ? b : a, [0, 0.15 + i * 0.3])); for (let i = 0; i < 7; i++) { const q = (i / 6) * Math.PI; g.push(part(ball(0.27, 1), i % 2 ? a : b, [0.5 - Math.cos(q) * 0.5, 2.5 + Math.sin(q) * 0.55])); } return g; },
  cupcake([a, b]) { return [part(cyl(1.15, 0.8, 1.1, 12), a, [0, 0.55], [], [], true), part(ball(1.25), b, [0, 1.25], [], [1, 0.5, 1]), part(ball(0.9), dark(b, 1.12), [0, 1.7], [], [1, 0.55, 1]), part(ball(0.5), b, [0, 2.1], [], [1, 0.7, 1]), part(ball(0.24, 1), 0xe8355a, [0, 2.5])]; },
  donut([a, b]) { return [part(new THREE.TorusGeometry(0.9, 0.5, 10, 22), a, [0, 1.42]), part(new THREE.TorusGeometry(0.9, 0.47, 10, 22), b, [0, 1.42, 0.12]), ...[...Array(12)].map((_, i) => part(box(0.08, 0.26, 0.08, 0.03), [0xffffff, 0xffe04f, 0x3df5e6][i % 3], [Math.sin(i * 0.52) * (0.8 + (i % 2) * 0.25), 1.42 + Math.cos(i * 0.52) * (0.8 + (i % 2) * 0.25), 0.57], [0, 0, i]))]; },
  gumball([a, b]) { return [part(cyl(0.6, 1, 1.4, 12), a, [0, 0.7]), part(ball(1.1), b, [0, 2.2]), part(cyl(0.65, 0.75, 0.3, 12), a, [0, 3.2]), part(ball(0.16, 1), 0xffd23f, [0, 3.45]), part(box(0.4, 0.4, 0.2, 0.05), 0xffd23f, [0, 0.85, 0.75]), ...[...Array(16)].map((_, i) => part(ball(0.23, 1), [0xff4f7b, 0xffd23f, 0x3fc9a8, 0x8a6bff][i % 4], [Math.sin(i * 2.4) * 0.95, 1.7 + (i % 5) * 0.2, Math.cos(i * 2.4) * 0.95]))]; },
  cake([a, b]) { return [part(cyl(2.1, 2.1, 1.3, 20), a, [0, 0.65]), part(cyl(2.16, 2.16, 0.3, 20), b, [0, 1.3]), part(cyl(1.35, 1.35, 1.1, 18), a, [0, 1.95]), part(cyl(1.41, 1.41, 0.28, 18), b, [0, 2.5]), ...[...Array(8)].map((_, i) => part(ball(0.22, 1), 0xe8355a, [Math.sin(i * 0.785) * 1.75, 1.55, Math.cos(i * 0.785) * 1.75])), ...[-0.6, 0, 0.6].flatMap((x, i) => [part(cyl(0.09, 0.09, 0.8, 7), [0x3fc9d8, 0xffd23f, 0x8a6bff][i], [x, 3, 0]), part(ball(0.13, 1), 0xff8a1f, [x, 3.5, 0], [], [0.8, 1.4, 0.8])])]; },
  gingerhouse([a, b]) { return [part(box(3.8, 2.4, 3.2, 0.1), a, [0, 1.2]), part(cyl(2.7, 2.7, 3.7, 3), dark(a, 0.8), [0, 2.85], [-Math.PI / 2, 0, 0], [0.98, 1, 0.66], true), part(box(1, 1.5, 0.14, 0.05), 0xe8355a, [0, 0.8, 1.62]), ...[-1.3, 1.3].map((x) => part(box(0.75, 0.75, 0.14, 0.05), 0xffe08a, [x, 1.4, 1.62])), ...[...Array(9)].map((_, i) => part(ball(0.24, 1), [0xff4f7b, 0x8fdc5a, 0xffd23f][i % 3], [-2 + i * 0.5, 4.55 - Math.abs(i - 4) * 0.58, 1.8])), part(box(4, 0.18, 0.12, 0.05), b, [0, 2.3, 1.65]), ...[-1.9, 1.9].map((x) => part(cyl(0.18, 0.18, 2.4, 8), b, [x, 1.2, 1.6]))]; },
  icecream([a, b]) { return [part(cone(1.25, 3, 12), a, [0, 1.5], [Math.PI]), ...[0.9, 1.7, 2.4].map((y) => part(cyl(y * 0.42 + 0.04, y * 0.42, 0.1, 12), dark(a), [0, y])), part(ball(1.45), b, [0, 3.35]), part(ball(1.1), 0xfff3dc, [0.2, 4.45]), part(ball(0.3, 1), 0xe8355a, [0.25, 5.5]), part(cyl(0.16, 0.16, 1.9, 7), 0x8a5a35, [-0.9, 4.7], [0, 0, 0.5]), part(cyl(1.3, 1.5, 0.3, 12), dark(a, 0.85), [0, 0.15])]; },
  brazier([a, b]) { return [part(cyl(0.3, 0.55, 1, 8), a, [0, 0.5]), part(cyl(0.95, 0.5, 0.6, 10), a, [0, 1.25], [], [], true), part(cone(0.62, 1.2, 7), b, [0, 2]), part(cone(0.36, 0.8, 7), 0xffe04f, [0.05, 1.95, 0.25]), part(cone(0.3, 0.7, 6), 0xff4f2f, [-0.4, 1.8])]; },
  totem([a, b]) { return [0, 1, 2].flatMap((i) => [part(box(1.3, 1.05, 1.1, 0.12), [a, b, 0xffc94f][i], [0, 0.55 + i * 1.08]), ...[-0.3, 0.3].map((x) => part(ball(0.15, 1), 0xffffff, [x, 0.75 + i * 1.08, 0.55])), ...[-0.3, 0.3].map((x) => part(ball(0.08, 1), 0x2b2145, [x, 0.75 + i * 1.08, 0.67])), part(box(0.6, 0.14, 0.1, 0.03), 0x2b2145, [0, 0.35 + i * 1.08, 0.56])]).concat(...[-1, 1].map((s) => part(box(0.9, 0.3, 0.2, 0.06), b, [s * 0.9, 2.85], [0, 0, s * 0.4]))); },
  obsidian([a, b]) { return [part(cone(0.8, 2.4, 5), a, [0, 1.2], [], [], true), part(cone(0.6, 1.7, 5), b, [0.7, 0.8, 0.2], [0, 0, -0.35], [], true), part(cone(0.5, 1.4, 5), a, [-0.65, 0.65, 0.3], [0, 1, 0.4], [], true)]; },
  crystal([a, b]) { return [[0, 0, 0, 3.4, 0.6, a], [0.7, 0.1, -0.4, 2.4, 0.45, b], [-0.7, 0.2, 0.4, 2.6, 0.45, b], [0.2, 0.7, 0.1, 1.7, 0.36, a]].flatMap(([x, z, q, h, r, c]) => [part(cyl(r, r * 0.8, h * 0.7, 6), c, [x + -q * h * 0.18 * 1, h * 0.35, z], [0, 0, q], [], true), part(cone(r, h * 0.3, 6), dark(c, 1.25), [x - q * h * 0.75, h * 0.8, z], [0, 0, q], [], true)]); },
  idol([a, b]) { return [part(box(1.9, 3.3, 1.6, 0.25), a, [0, 1.65]), part(box(2.05, 0.4, 0.6, 0.1), b, [0, 2.5, 0.65]), part(box(0.5, 1.2, 0.6, 0.12), a, [0, 1.9, 0.95]), ...[-0.5, 0.5].map((x) => part(box(0.5, 0.3, 0.1, 0.04), 0x3a2f45, [x, 2.15, 0.82])), part(box(1, 0.28, 0.2, 0.06), b, [0, 0.95, 0.8]), ...[-1, 1].map((s) => part(box(0.25, 1.1, 0.5, 0.08), b, [s * 1.05, 2]))]; },
  dragonegg([a, b]) { return [part(cyl(1.5, 1.25, 0.6, 9), 0x6b4a2f, [0, 0.3], [], [], true), part(ball(1.15), a, [0, 1.6], [], [1, 1.3, 1]), ...[...Array(14)].map((_, i) => { const y = -0.8 + (i / 13) * 1.7, r = Math.sqrt(Math.max(0, 1 - y * y)) * 1.13; return part(ball(0.2, 0), b, [Math.sin(i * 2.4) * r, 1.6 + y * 1.45, Math.cos(i * 2.4) * r], [], [], true); })]; },
  golem([a, b]) { return [part(ball(1.6, 1), a, [0, 2.6], [], [1.1, 0.95, 0.85], true), part(ball(0.85, 1), dark(a, 1.15), [0, 4.2, 0.2], [], [], true), ...[-0.3, 0.3].map((x) => part(ball(0.17, 1), b, [x, 4.3, 0.95])), ...[-1, 1].flatMap((s) => [part(ball(0.7, 1), dark(a, 0.9), [s * 1.8, 3], [], [], true), part(ball(0.75, 1), a, [s * 2, 1.6, 0.3], [], [], true), part(cyl(0.55, 0.7, 1.4, 7), dark(a, 0.85), [s * 0.75, 0.7], [], [], true)]), part(box(0.18, 1.4, 0.2, 0.04), b, [0.2, 2.6, 1.32], [0, 0, 0.5]), part(box(0.16, 1, 0.2, 0.04), b, [-0.35, 2.7, 1.32], [0, 0, -0.7])]; },
  gateway([a, b]) { return [...[-1.7, 1.7].flatMap((x) => [part(cyl(0.5, 0.6, 3.8, 10), a, [x, 1.9]), part(box(1.3, 0.3, 1.3, 0.05), b, [x, 0.15]), part(box(1.2, 0.3, 1.2, 0.05), b, [x, 3.8])]), part(box(5, 0.6, 1.3, 0.08), a, [0, 4.25]), part(box(5.4, 0.3, 1.5, 0.06), b, [0, 4.7]), part(ball(0.42, 1), 0xffc928, [0, 4.25, 0.6])]; },
  temple([a, b]) { return [...[[5, 0.6, 0.3], [4.4, 0.6, 0.9]].map(([w, h, y]) => part(box(w, h, w * 0.8, 0.05), a, [0, y])), ...[-1.6, -0.55, 0.55, 1.6].map((x) => part(cyl(0.28, 0.32, 2, 9), 0xfff0d8, [x, 2.2, 1.3])), part(box(3, 2, 2, 0.05), b, [0, 2.2, 0]), part(box(4.2, 0.45, 3.4, 0.06), a, [0, 3.4]), part(cone(2.7, 1.5, 4), b, [0, 4.4], [0, Math.PI / 4], [1, 1, 0.8], true), part(ball(0.28, 1), 0xffc928, [0, 5.2])]; },
  // Scenery beside the path, never touched by the rock
  house() { return [part(box(6, 13, 6, 0.1), 0xc4604a, [0, 1.5]), part(cyl(3.5, 3.5, 6.1, 3), 0x6a4a5a, [0, 9.2], [-Math.PI / 2, 0, 0], [0.99, 1, 0.75], true), ...[0, 1].flatMap((f) => [-1.6, 0, 1.6].map((x) => part(box(1, 1.5, 0.2, 0.04), f ? 0xffe6a6 : 0xbfe6f5, [x, 3 + f * 2.7, 3.02]))), part(box(6.3, 0.35, 6.3, 0.08), 0xfff3dc, [0, 7.8]), part(box(1.3, 2.2, 0.2, 0.05), 0x2f7f6a, [1.6, 0.9, 3.02])]; },
  planter() { return [part(box(1.8, 0.8, 0.9, 0.08), 0x9a8f9f, [0, 0.35]), ...[-0.55, 0, 0.55].map((x, i) => part(ball(0.5, 1), [0x4fae4a, 0xff6fa0, 0x62c25a][i], [x, 0.95]))]; },
  block() { const g = [part(box(9, 40, 9, 0.1), 0x3a3280, [0, 6])]; for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) if ((x * 7 + y * 5) % 4) g.push(part(box(1.2, 1.4, 0.2, 0.03), (x + y) % 3 ? 0xffe08a : 0x7de8ff, [-3 + x * 2, 5 + y * 2.6, 4.52]), part(box(0.2, 1.4, 1.2, 0.03), (x * y) % 2 ? 0xff9cd8 : 0xffe08a, [4.52, 5 + y * 2.6, -3 + x * 2]), part(box(0.2, 1.4, 1.2, 0.03), 0xffe08a, [-4.52, 5 + y * 2.6, -3 + x * 2])); g.push(part(box(9.2, 0.4, 9.2, 0.1), 0xff4fa0, [0, 26])); return g; },
  glowpost() { return [part(cyl(0.18, 0.24, 5, 7), 0x2a1f4d, [0, 2.2]), part(ball(0.85), 0x7dfff0, [0, 5.2]), part(cyl(0.55, 0.55, 0.2, 10), 0xff4fa0, [0, 4.4])]; },
  candytree() { return [part(cyl(0.35, 0.45, 4, 8), 0xffffff, [0, 2]), ...[0.8, 1.9, 3].map((y) => part(cyl(0.42, 0.44, 0.4, 8), 0xff5c9a, [0, y])), part(ball(2.3), 0xff9cc8, [0, 5.4]), part(ball(1.5), 0xffc3de, [1.2, 6.6, 0.4]), part(ball(1.4), 0xf57fb4, [-1.3, 4.9, 0.7])]; },
  gumbush() { return [part(ball(1), 0xb98aff, [0, 0.4], [], [1, 0.9, 1]), part(ball(0.7), 0x7fd6e8, [1, 0.3]), part(ball(0.6), 0xffd84f, [-0.9, 0.25, 0.3])]; },
  sprinkles() { return [...Array(6)].map((_, i) => part(new THREE.CapsuleGeometry(0.12, 0.5, 2, 6), [0xff5c9a, 0xffd23f, 0x3fc9d8][i % 3], [Math.sin(i * 2) * 0.9, 0.2, Math.cos(i * 2.6) * 0.9], [0, i, 1.4])); },
  deadtree() { const c = 0x4a3540; return [part(cyl(0.25, 0.55, 4.6, 7), c, [0, 2.2]), part(cyl(0.12, 0.22, 2.4, 6), c, [0.85, 4.2], [0, 0, -0.8]), part(cyl(0.12, 0.22, 2.1, 6), c, [-0.75, 3.6], [0, 0, 0.8]), part(cyl(0.08, 0.14, 1.4, 6), c, [0.1, 5, 0.3], [0.4, 0, 0.1])]; },
  lavarock() { return [part(ball(1.4, 1), 0x4a3844, [0, 0.4], [0.3], [1.2, 0.9, 1], true), part(ball(0.75, 1), 0xff7a1f, [0.5, 0.8, 0.5], [], [], true), part(ball(0.8, 1), 0x5a4552, [1.5, 0.2], [], [], true)]; },
  roundtree() { return [part(cyl(0.35, 0.5, 2.6, 7), 0x8a5a35, [0, 1.3]), part(ball(2.2), 0x4fae4a, [0, 4]), part(ball(1.5), 0x62c25a, [0.9, 5.2, 0.4]), part(ball(1.4), 0x449f45, [-1.1, 3.4, 0.6])]; },
  bush() { return [part(ball(1), 0x58b84e, [0, 0.5]), part(ball(0.75), 0x4aa845, [0.9, 0.35]), part(ball(0.6), 0x6dcb60, [-0.8, 0.3, 0.2])]; },
  flower() { const g = []; [[0, 0, 0xffffff], [0.8, 0.5, 0xffd84f], [-0.6, 0.7, 0xff8fb0], [0.3, -0.8, 0xffffff]].forEach(([x, z, c]) => g.push(part(ball(0.24, 1), c, [x, 0.35, z], [], [1, 0.7, 1]), part(cyl(0.05, 0.05, 0.4, 4), 0x3f9540, [x, 0.15, z]))); return g; },
  mesa() { return [part(cyl(4, 5.5, 4, 9), 0xcf6f43, [0, 1.8], [], [], true), part(cyl(3.6, 4, 1.4, 9), 0xf0a868, [0, 4.4], [], [], true), part(cyl(3.2, 3.6, 1.8, 9), 0xc9623c, [0, 6], [], [], true)]; },
  scrub() { return [part(ball(0.8, 1), 0x9aa84e, [0, 0.4], [], [1.2, 0.7, 1], true), part(ball(0.5, 1), 0x82953f, [0.8, 0.3], [], [], true)]; },
  pebble() { return [part(ball(0.7, 0), 0xb09aa0, [0, 0.25], [0.4], [1.2, 0.8, 1], true), part(ball(0.4, 0), 0x9c8790, [0.9, 0.15, 0.3], [], [], true)]; },
  snowtree() { const g = [part(cyl(0.35, 0.45, 1.8, 7), 0x7a5038, [0, 0.9])]; [[2.4, 2.4, 2.4], [1.9, 2.3, 4], [1.3, 2.1, 5.5]].forEach(([r, h, y]) => g.push(part(cone(r, h, 9), 0x2b7f86, [0, y]), part(cone(r * 0.72, h * 0.72, 9), 0xffffff, [0, y + h * 0.18]))); return g; },
  snowbush() { return [part(ball(1.1), 0xffffff, [0, 0.4], [], [1.3, 0.8, 1]), part(ball(0.7), 0xe8f1ff, [1, 0.25])]; },
};

const cache = {};
export function modelGeometry(name) {
  const who = name.replace('-up', '');
  return (cache[name] ||= mergeGeometries(PEOPLE[who] ? PEOPLE[who](OBJECTS[who].colors, who !== name) : build[name](OBJECTS[name]?.colors || [])));
}
export const coinGeometry = () => mergeGeometries([part(cyl(0.72, 0.72, 0.2, 18), 0xffc928, [], [Math.PI / 2]), part(cyl(0.5, 0.5, 0.26, 18), 0xffe680, [], [Math.PI / 2])]);

// Finish arch
export function finishArch() {
  const g = [];
  for (const x of [-13.4, 13.4]) g.push(part(cyl(0.7, 0.9, 11, 12), 0xff7a2f, [x, 5.5]), part(ball(1.1), 0xffd23f, [x, 11.4]));
  for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) g.push(part(new THREE.BoxGeometry(1.92, 1.1, 0.4), (i + j) % 2 ? 0xffffff : 0x3b2f63, [-12.5 + i * 1.92, 9 + j * 1.1]));
  return mergeGeometries(g);
}
export function bestFlag() {
  return mergeGeometries([part(cyl(0.12, 0.12, 4.4, 7), 0xffffff, [0, 2.2]), part(box(1.9, 1.2, 0.14, 0.05), 0xff4f7b, [0.95, 3.7])]);
}
export function slingPost(side) {
  return mergeGeometries([part(cyl(0.3, 0.42, 3.6, 9), 0x9a5f38, [0, 1.2]), part(cyl(0.24, 0.3, 1.6, 9), 0xb87440, [side * 0.25, 3.5], [0, 0, -side * 0.35]), part(ball(0.34, 1), 0xffd23f, [side * 0.52, 4.25]), part(cyl(0.45, 0.45, 0.3, 9), 0xff7a2f, [0, 2.8])]);
}

// ---------- The star of the show ----------
const hash = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), L = (a, b, t) => a + (b - a) * t;
  const c = (a, b, d) => hash(i + a, j + b, k + d);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)));
const SKIN = {
  granite: (p, n, m) => (m > 0.72 ? mix(0x6f6883, 0x7d7691, n) : mix(0x958da6, 0xc6c0d2, n)),
  mossy: (p, n, m) => (p.y + n * 0.9 > 0.55 ? mix(0x4f9e3f, 0x86cf57, m) : mix(0x857c8f, 0xaea6b6, n)),
  bubblegum: (p, n, m) => (m > 0.68 ? mix(0xffe3f0, 0xffffff, n) : mix(0xff8fc0, 0xffb8d8, n)),
  melon: (p, n) => (Math.sin(Math.atan2(p.z, p.x) * 7 + n * 1.6) > 0.05 ? mix(0x2f9d4c, 0x3db35a, n) : mix(0xa6e06a, 0xc4ef85, n)),
  cookie: (p, n, m) => (m > 0.66 ? new THREE.Color(0x5a3422) : mix(0xd99b55, 0xf0bf78, n)),
  lava: (p, n) => (Math.abs(n - 0.5) < 0.075 ? new THREE.Color(0xffd23f).multiplyScalar(1.6) : Math.abs(n - 0.5) < 0.13 ? new THREE.Color(0xff5a1f).multiplyScalar(1.4) : mix(0x3a2836, 0x5a3b48, n)),
  glacier: (p, n, m) => (m > 0.68 ? new THREE.Color(0xffffff) : mix(0x58bdf0, 0xb5edff, n)),
  galaxy: (p, n, m) => (hash(p.x * 9, p.y * 9, p.z * 9) > 0.955 ? new THREE.Color(0xffffff).multiplyScalar(1.5) : n > 0.55 ? mix(0x8a3ff0, 0xff5fc4, (n - 0.55) * 4) : mix(0x2a1f78, 0x4a36c0, m)),
  gold: (p, n, m) => (m > 0.7 ? mix(0xfff0a0, 0xffffff, n) : mix(0xf0a818, 0xffd84f, n)),
};
export function rockGeometry(skin) {
  const g = new THREE.IcosahedronGeometry(1, 9), pos = g.attributes.position, c = new Float32Array(pos.count * 3), v = new THREE.Vector3(), mid = new THREE.Vector3();
  const round = skin === 'melon' ? 0.02 : 0.13;
  for (let i = 0; i < pos.count; i += 3) {
    mid.set(0, 0, 0);
    for (let j = 0; j < 3; j++) mid.add(v.fromBufferAttribute(pos, i + j));
    mid.normalize();
    const n = noise(mid.x * 2.3 + 5, mid.y * 2.3 + 5, mid.z * 2.3 + 5), m = noise(mid.x * 4.5 + 9, mid.y * 4.5 + 9, mid.z * 4.5 + 9), k = SKIN[skin](mid, n, m);
    for (let j = 0; j < 3; j++) c.set([k.r, k.g, k.b], (i + j) * 3);
  }
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const face = Math.max(0, v.z - 0.55) * 1.6; // keep the face area smooth
    const d = 1 + (noise(v.x * 1.7 + 3, v.y * 1.7 + 3, v.z * 1.7 + 3) - 0.5) * 2 * round * (1 - Math.min(1, face));
    pos.setXYZ(i, v.x * d, v.y * d, v.z * d);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  return g;
}
// Bow and rosy cheeks for the Bubblegum skin
export function makeBow() {
  const c = 0xf0367f, m = new THREE.Mesh(mergeGeometries([
    ...[-1, 1].map((s) => part(cone(0.3, 0.5, 12), c, [0.32 + s * 0.27, 1.06, 0.3], [0, 0, s * 1.57 - s * 0.25], [1, 1, 0.55])), part(ball(0.15), 0xffd23f, [0.32, 1.06, 0.33]),
    ...[-1, 1].map((s) => part(ball(0.13), 0xff5c9a, [s * 0.52, -0.06, 0.84], [], [1, 0.7, 0.4]))]), new THREE.MeshLambertMaterial({ vertexColors: true }));
  m.castShadow = true; return m;
}
export function makeFace() {
  const f = new THREE.Group(), white = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x555555 }), ink = new THREE.MeshBasicMaterial({ color: 0x2b2145 });
  const eyes = [];
  for (const x of [-0.3, 0.3]) {
    const e = new THREE.Group();
    e.position.set(x, 0.2, 0.9);
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 10), white); w.scale.set(0.9, 1.1, 0.55);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), ink); p.position.set(-x * 0.1, 0, 0.1); p.scale.z = 0.5;
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff })); s.position.set(-x * 0.1 + 0.04, 0.05, 0.16);
    e.add(w, p, s); f.add(e); eyes.push(e);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 6, 14, Math.PI), ink);
  smile.position.set(0, -0.12, 0.99); smile.rotation.z = Math.PI; f.add(smile);
  const ouch = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), ink); ouch.position.set(0, -0.2, 0.97); ouch.scale.set(1, 1.2, 0.3); ouch.visible = false; f.add(ouch);
  return { group: f, eyes, smile, ouch };
}
