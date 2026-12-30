// Smoke test for the web build: menu -> new game -> a few turns -> saves persist.
// Usage: node web/test/smoke.mjs <dist dir> <dir with MOO1 *.LBX> [screenshot dir]
// Needs Google Chrome installed (driven by playwright-core).
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const [dist, gameDir, shots] = process.argv.slice(2);
if (!dist || !gameDir) {
  console.error('usage: smoke.mjs <dist dir> <LBX dir> [screenshot dir]');
  process.exit(2);
}
const lbx = fs.readdirSync(gameDir).filter((f) => /\.lbx$/i.test(f))
  .map((f) => path.join(gameDir, f));
if (!lbx.length) {
  console.error(`no *.LBX files in ${gameDir}`);
  process.exit(2);
}
if (shots) fs.mkdirSync(shots, { recursive: true });

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.wasm': 'application/wasm' };
const server = http.createServer((req, res) => {
  const name = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const root = path.resolve(dist);
  const file = path.join(root, name === '/' ? 'index.html' : name);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}/`;

const errors = [];
let shot = 0;
const browser = await chromium.launch({ channel: 'chrome', headless: true,
  args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 800 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (/RuntimeError|Aborted|exception/i.test(m.text())) errors.push(m.text());
  });
  const snap = async (name) => {
    if (shots) await page.screenshot({ path: path.join(shots, `${String(++shot).padStart(2, '0')}-${name}.png`) });
  };
  const step = (name) => console.log(`  ${name}`);

  // tap the audio output to tell music from silence
  await page.addInitScript(() => {
    window.__audio = { peak: 0, loud: 0 };
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (dest, ...rest) {
      if (dest instanceof AudioDestinationNode && !this.__tapped) {
        this.__tapped = true;
        const an = this.context.createAnalyser();
        connect.call(this, an);
        const buf = new Float32Array(an.fftSize);
        setInterval(() => {
          an.getFloatTimeDomainData(buf);
          let p = 0;
          for (const v of buf) p = Math.max(p, Math.abs(v));
          window.__audio.peak = Math.max(window.__audio.peak, p);
          if (p > 0.01) window.__audio.loud++;
        }, 50);
      }
      return connect.call(this, dest, ...rest);
    };
  });

  step('load page, import LBX files');
  await page.goto(url);
  await page.waitForSelector('#home:not([inert])');
  await page.locator('#drop input').first().setInputFiles(lbx);
  await page.waitForSelector('#play:enabled', { timeout: 30000 });

  step('start game, skip intro');
  await page.click('#play');
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#canvas');
    return canvas.width && canvas.height && canvas.clientWidth && canvas.clientHeight;
  }, null, { timeout: 10000 });
  await page.waitForTimeout(4000);
  for (let i = 0; i < 2; i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(2000);
  }
  await snap('menu');

  step('main menu music is playing');
  await page.evaluate(() => { window.__audio = { peak: 0, loud: 0 }; });
  await page.waitForTimeout(3000);
  const audio = await page.evaluate(() => window.__audio);
  if (audio.loud < 20) errors.push(`no music in the main menu: ${JSON.stringify(audio)}`);

  // clicks are in the game's 320x200 coordinates
  const box = await page.locator('#canvas').boundingBox();
  const click = async (name, x, y, wait = 2500) => {
    await page.mouse.move(box.x + x * box.width / 320, box.y + y * box.height / 200);
    await page.waitForTimeout(150);
    await page.mouse.down();
    await page.waitForTimeout(80);
    await page.mouse.up();
    await page.waitForTimeout(wait);
    await snap(name);
  };
  const key = async (name, k, wait = 2500) => {
    await page.keyboard.press(k);
    await page.waitForTimeout(wait);
    await snap(name);
  };

  step('new game');
  await click('game', 160, 130);
  await click('new-game', 111, 164);
  await click('galaxy-ok', 194, 159);
  await click('race', 31, 26);
  await click('banner', 31, 26);
  await key('name', 'Enter');
  await key('home', 'Enter');
  await key('starmap', 'Enter', 8000);

  step('play turns');
  await click('dismiss-help', 100, 100, 1500);
  for (let i = 0; i < 6; i++) await click(`turn-${i}`, 286, 188, 4000);

  step('check saves persist across reload');
  await page.keyboard.press('Shift+Tab');
  page.on('dialog', dialog => dialog.accept());
  await Promise.all([page.waitForEvent('load'), page.click('#exit')]);
  await page.waitForSelector('#play:enabled', {timeout:30000});
  await page.click('#saves summary');
  await page.getByText(/1oom_save8\.bin/i).first().waitFor({timeout:15000});
} finally {
  await browser.close();
  server.close();
}

if (errors.length) {
  console.error('FAIL\n' + errors.map((e) => '  ' + e).join('\n'));
  process.exit(1);
}
console.log('PASS' + (shots ? ` (screenshots in ${shots})` : ''));
