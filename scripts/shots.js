/**
 * Screenshot tool (web). Serves dist/ and saves PNGs of routes as a demo account.
 * Usage: node scripts/shots.js --account=maya --out=DIR [--w=390,320] [--themes=light,dark] [--wait=1500] [--full] route1 route2 ...
 *   a route may carry a click list after "@": "/@Feed" taps the control labelled "Feed" first.
 * Env: PUPPETEER_CHROME, PUPPETEER_PATH
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
let puppeteer;
try { puppeteer = require('puppeteer-core'); } catch { puppeteer = require(process.env.PUPPETEER_PATH || 'puppeteer-core'); }
const DIST = process.env.DIST || path.join(__dirname, '..', 'dist');
const CHROME = process.env.PUPPETEER_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const arg = (n, d) => ((process.argv.find((a) => a.startsWith(`--${n}=`)) || '').split('=').slice(1).join('=')) || d;
const routes = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const account = arg('account', 'maya');
const out = arg('out', path.join(process.cwd(), 'shots'));
const widths = arg('w', '390').split(',').map(Number);
const themes = arg('themes', 'light').split(',');
const wait = Number(arg('wait', 1500));
const types = { '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.ttf': 'font/ttf', '.jpg': 'image/jpeg', '.wav': 'audio/wav' };
const server = http.createServer((q, r) => {
  let f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
}).listen(0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const base = `http://localhost:${server.address().port}`;
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  for (const theme of themes) for (const w of widths) {
    const page = await browser.newPage();
    await page.setViewport({ width: w, height: w === 320 ? 568 : 844, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument((acct, th) => {
      try {
        localStorage.setItem('pawkeep.demo.session.v1', JSON.stringify({ accountId: acct, lastAccountId: acct }));
        localStorage.setItem('pawkeep.demo.settings.v1', JSON.stringify({ theme: th, motion: 'reduce' }));
      } catch {}
    }, account, theme);
    for (const spec of routes) {
      const [route, ...clicks] = spec.split('@');
      await page.goto(base + route, { waitUntil: 'networkidle0' }).catch(() => {});
      await sleep(wait);
      for (const label of clicks) {
        await page.evaluate((l) => {
          const els = [...document.querySelectorAll('[role=button],[role=link],[role=tab],button,a')];
          const el = els.find((e) => (e.getAttribute('aria-label') || e.innerText || '').trim().startsWith(l));
          if (el) el.click();
        }, label);
        await sleep(900);
      }
      const name = `${spec.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'home'}-${w}-${theme}.png`;
      await page.screenshot({ path: path.join(out, name), fullPage: process.argv.includes('--full') });
      console.log('saved', name);
    }
    await page.close();
  }
  await browser.close();
  server.close();
})();
