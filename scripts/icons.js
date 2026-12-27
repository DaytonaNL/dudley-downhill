// Draws the app icons from the real rock model. Run while "npm run dev" is on: node scripts/icons.js http://localhost:5173/
import { launchBrowser } from './browser.js';
const b = await launchBrowser(), p = await b.newPage({ viewport: { width: 512, height: 512 } });
await p.goto(process.argv[2] || 'http://localhost:5173/'); await p.waitForTimeout(1500);
await p.evaluate(async () => {
  const { rockGeometry, makeFace } = await import('/src/models.js'), T = await import('/node_modules/.vite/deps/three.js');
  document.body.innerHTML = '<div style="position:fixed;inset:0;background:linear-gradient(#4fb6f2,#cdeeff 62%,#6abb41 62%,#7ccb4b)"></div><canvas id="k" style="position:fixed;inset:0"></canvas>';
  const r = new T.WebGLRenderer({ canvas: document.getElementById('k'), alpha: true, antialias: true }); r.setSize(512, 512);
  const s = new T.Scene(), c = new T.PerspectiveCamera(30, 1, 0.1, 20), l = new T.DirectionalLight(0xffffff, 2.4); c.position.set(0, 0.3, 5.2); c.lookAt(0, 0, 0); l.position.set(-2, 4, 4);
  const g = new T.Group(); g.add(new T.Mesh(rockGeometry('granite'), new T.MeshLambertMaterial({ vertexColors: true })), makeFace().group); g.rotation.z = -0.15;
  s.add(new T.HemisphereLight(0xffffff, 0xb9a9d8, 1.8), l, g); r.render(s, c);
});
for (const n of [512, 192, 180]) {
  const img = (await p.screenshot()).toString('base64'), q = await b.newPage({ viewport: { width: n, height: n } });
  await q.setContent(`<body style="margin:0"><img width="${n}" height="${n}" style="display:block" src="data:image/png;base64,${img}">`); await q.screenshot({ path: `public/icon-${n}.png` });
}
await b.close();
