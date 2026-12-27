// Packs the built game into one HTML file: dist-single/index.html. Handy for hosts that take a single page.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
let html = readFileSync('dist/index.html', 'utf8');
const read = (p) => readFileSync(`dist/${p.replace('./', '')}`, 'utf8');
let js = '';
html = html.replace(/<!--pwa-->[\s\S]*?<!--\/pwa-->\n?/, '')
  .replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/, (_, f) => `<style>${read(f)}</style>`)
  .replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>\n?/, (_, f) => { js = read(f).replace(/<\/script/gi, '<\\/script'); return ''; })
  .replace('</body>', () => `<script type="module">${js}</script>\n</body>`);
if (!js || /(src|href)="\.\//.test(html)) throw new Error('Something was not packed into the page');
mkdirSync('dist-single', { recursive: true }); writeFileSync('dist-single/index.html', html);
console.log(`dist-single/index.html, ${(html.length / 1024).toFixed(0)} KB`);
