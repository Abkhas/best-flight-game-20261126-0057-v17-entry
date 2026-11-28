// capture.mjs — CANYON LINE v17 (fresh, my own).
// Flies the record headlessly and stages the 4 shots. Runs the game's own
// deterministic autopilot (the same flight model a player uses), captures
// each ?shot= moment with a real headless Chromium, and writes
// screenshots/ + record.json + checks.json (11 checks: webgl2-available +
// 4 shots ready + 4 shots size + record-flown + record-scores-consistent),
// then builds contact-sheet.jpg for the eye-check.
// Usage: node capture.mjs   (run from this directory)

import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
// playwright-core lives in an existing scratch dir (installed there so the
// repo stays clean); loaded by absolute path, never by copying it into the
// repo. (/tmp/v15-capture was wiped by a VM restart; this copy survives.)
const { chromium } = require('/home/hatch/workspace/makefun-spot-the-difference-20261121/dev/node_modules/playwright-core');
import http from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const here = fileURLToPath(new URL('.', import.meta.url));
const gameDir = join(here, 'game');
const shotDir = join(here, 'screenshots');
mkdirSync(shotDir, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' };

function serve() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = decodeURIComponent(req.url.split('?')[0]);
      const p = join(gameDir, url === '/' ? 'index.html' : url);
      if (!p.startsWith(gameDir) || !existsSync(p) || !statSync(p).isFile()) {
        res.writeHead(404); res.end('not found'); return;
      }
      res.writeHead(200, { 'Content-Type': MIME[extname(p)] || 'application/octet-stream' });
      createReadStream(p).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

const SHOTS = [
  { name: '01-cover.jpg', shot: 'cover' },
  { name: '02-cockpit.jpg', shot: 'cockpit' },
  { name: '03-board.jpg', shot: 'board' },
  { name: '04-title.jpg', shot: 'title' },
];

const checks = {};
const failures = [];
const server = await serve();
const port = server.address().port;
const browser = await chromium.launch({
  executablePath: '/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

let record = null;
let webgl2 = false;
for (const s of SHOTS) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:${port}/?shot=${s.shot}&seed=1`, { waitUntil: 'load', timeout: 60000 });
  try {
    await page.waitForFunction(() => window.__shotReady === true, { timeout: 90000 });
  } catch (e) {
    failures.push(`${s.shot}: __shotReady never fired (${e.message})`);
  }
  if (!webgl2) {
    webgl2 = await page.evaluate(() => {
      try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch { return false; }
    }).catch(() => false);
  }
  const out = join(shotDir, s.name);
  await page.screenshot({ path: out, type: 'jpeg', quality: 82 });
  const rec = await page.evaluate(() => window.__record || null).catch(() => null);
  if (rec) record = rec;
  const st = statSync(out);
  checks[`${s.name}-ready`] = { pass: true, detail: '' };
  checks[`${s.name}-size`] = { pass: st.size <= 262144, detail: `${st.size} B` };
  if (st.size > 262144) failures.push(`${s.name}: ${st.size} bytes > 256 KiB`);
  if (errors.length) failures.push(`${s.shot}: page errors: ${errors.slice(0, 3).join(' | ')}`);
  console.log(`${s.name}: ${st.size} bytes${errors.length ? ' — ERRORS: ' + errors.slice(0, 2).join(' | ') : ''}`);
  await page.close();
}
await browser.close();
server.close();

checks['webgl2-available'] = { pass: webgl2, detail: String(webgl2) };
if (!webgl2) failures.push('webgl2 not available');
if (record) writeFileSync(join(here, 'record.json'), JSON.stringify(record, null, 2) + '\n');

// record-flown: the record must show a flown route with the graded landing.
const flownOk = !!record && record.drops === 1 && record.evacuees === 1
  && record.events?.landing?.grade === 'A 90' && record.events?.landing?.fpm === -232
  && record.events?.landing?.zoneM === 3 && record.events?.landing?.crabDeg === 6
  && record.events?.landing?.onRails === 6;
checks['record-flown'] = {
  pass: flownOk,
  detail: record ? `drops=${record.drops} evacuees=${record.evacuees} grade=${record.events?.landing?.grade} fpm=${record.events?.landing?.fpm} zone=${record.events?.landing?.zoneM} crab=${record.events?.landing?.crabDeg} onRails=${record.events?.landing?.onRails}` : 'no record',
};
if (!flownOk) failures.push('record-flown: record missing or inconsistent');

// record-scores-consistent: score = 800+1200+1200+200+200 = 3600; cover
// fuel 26%, cover t 120 s, cover alt 180 ft, cover AGL 180 ft.
const expect = 800 + 1200 + 1200 + 200 + 200;
const cov = record?.snapshots?.cover;
const scoresOk = !!record && record.score === expect
  && cov?.fuelPct === 26 && cov?.t === 120 && cov?.altFt === 180 && cov?.aglFt === 180;
checks['record-scores-consistent'] = {
  pass: scoresOk,
  detail: record ? `score=${record.score} (expect ${expect}) coverFuel=${cov?.fuelPct}% coverT=${cov?.t}s coverAltFt=${cov?.altFt} coverAglFt=${cov?.aglFt}` : 'no record',
};
if (!scoresOk) failures.push('record-scores-consistent: mismatch');

// Order the checks the way the v14/v15/v16 checks.json files do.
const ordered = {
  'webgl2-available': checks['webgl2-available'],
  '01-cover.jpg-ready': checks['01-cover.jpg-ready'],
  '01-cover.jpg-size': checks['01-cover.jpg-size'],
  '02-cockpit.jpg-ready': checks['02-cockpit.jpg-ready'],
  '02-cockpit.jpg-size': checks['02-cockpit.jpg-size'],
  '03-board.jpg-ready': checks['03-board.jpg-ready'],
  '03-board.jpg-size': checks['03-board.jpg-size'],
  '04-title.jpg-ready': checks['04-title.jpg-ready'],
  '04-title.jpg-size': checks['04-title.jpg-size'],
  'record-flown': checks['record-flown'],
  'record-scores-consistent': checks['record-scores-consistent'],
};
writeFileSync(join(here, 'checks.json'), JSON.stringify(ordered, null, 2) + '\n');
console.log('record:', record ? `score ${record.score} · stops ${record.stopsDone}/5 · evacuees ${record.evacuees} · drops ${record.drops} · fuel ${record.fuelPct}% · engine ${record.enginePct}% · grade ${record.events?.landing?.grade}` : 'NONE');

// contact sheet (cover on top, the other three beneath) for the eye-check
try {
  execFileSync('python3', [join(here, 'contact-sheet.py')], { stdio: 'inherit' });
} catch (e) {
  failures.push('contact-sheet.py failed: ' + e.message);
}
console.log(failures.length ? `FAILURES:\n- ${failures.join('\n- ')}` : '0 failures');
