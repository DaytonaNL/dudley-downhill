// Puts the built game on the gh-pages branch, which GitHub Pages serves. Usage: npm run deploy
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
const remote = git(['remote', 'get-url', 'origin']), version = git(['rev-parse', '--short', 'HEAD']);
const who = ['user.name', 'user.email'].flatMap((k) => ['-c', `${k}=${git(['config', k])}`]);
// Pushing may need the sign-in helper that is set up for this folder only
let helper = []; try { helper = git(['config', '--local', '--get-all', 'credential.https://github.com.helper']).split('\n').flatMap((h) => ['-c', `credential.https://github.com.helper=${h}`]); } catch { /* none set */ }
const dir = mkdtempSync(join(tmpdir(), 'dudley-'));
try {
  cpSync('dist', dir, { recursive: true }); writeFileSync(join(dir, '.nojekyll'), '');
  git(['init', '-q', '-b', 'gh-pages'], dir); git(['add', '-A'], dir); git([...who, 'commit', '-qm', `Publish ${version}`], dir);
  git([...helper, '-c', 'http.postBuffer=52428800', 'push', '-qf', remote, 'gh-pages'], dir); // this branch only ever holds the built game
  console.log(`Published ${version}`);
} finally { rmSync(dir, { recursive: true, force: true }); }
