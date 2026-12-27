// Finds a Chromium-based browser that is already on this computer.
import { chromium } from 'playwright-core';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
export function launchBrowser() {
  const dir = `${homedir()}/Library/Caches/ms-playwright`, args = ['--use-angle=metal', '--enable-gpu'];
  const found = existsSync(dir) ? readdirSync(dir).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse()
    .map((d) => `${dir}/${d}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`).find(existsSync) : null;
  return chromium.launch(found ? { executablePath: found, args } : { channel: 'chrome', args });
}
