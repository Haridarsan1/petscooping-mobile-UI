/**
 * Word budget (web). Opens each customer route at 390x844 as a demo account and counts the visible words:
 *   first screen = text inside the first 844 px (and 390 px across, so off-screen carousel cards do not count), whole page = all rendered text. Tab bar and demo menu are not counted.
 * A word is any token that contains a letter, so numbers, dates and units like "3" or "4/5" are free.
 * Fails (exit 1) when a route's first screen has more than BUDGET words. Prints a table and can save/compare a baseline.
 *
 * Usage: npx expo export --platform web && node scripts/word-budget.js [--budget=40] [--save=file.json] [--compare=file.json]
 * Env: DIST (build folder), PUPPETEER_CHROME, PUPPETEER_PATH
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
let puppeteer;
try { puppeteer = require('puppeteer-core'); } catch { puppeteer = require(process.env.PUPPETEER_PATH || 'puppeteer-core'); }
const DIST = process.env.DIST || path.join(__dirname, '..', 'dist');
const CHROME = process.env.PUPPETEER_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const arg = (n, d) => ((process.argv.find((a) => a.startsWith(`--${n}=`)) || '').split('=').slice(1).join('=')) || d;
const BUDGET = Number(arg('budget', 40));
// Log lists are content, not a decision screen: every entry is a data line, so they are reported but never fail the budget.
const EXEMPT = new Set(['/care/history?pet=bella', '/care/history']);
const ROUTES = [
  ['maya', '/'], ['maya', '/care'], ['maya', '/care/lesson/sit'], ['maya', '/health'], ['maya', '/account'], ['maya', '/pets/bella'], ['sam', '/'], ['sam', '/account'],
  ['maya', '/passport'], ['maya', '/visits'], ['maya', '/visits/v_001'], ['maya', '/services'], ['maya', '/care/do/feed?pet=bella'],
  ['maya', '/care/do/walk?pet=bella'], ['maya', '/care/do/play?pet=bella'], ['maya', '/care/do/weight?pet=bella'],
  ['maya', '/care/do/water?pet=bella'], ['maya', '/care/do/potty?pet=bella'], ['maya', '/care/do/litter?pet=milo'], ['maya', '/care/do/brush?pet=bella'], ['maya', '/pets/bella/routine'], ['maya', '/care/history?pet=bella'], ['maya', '/care/share?pet=bella'],
  ['ruth', '/'], ['ruth', '/care/do/meds?pet=pepper'],
];
const types = { '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.ttf': 'font/ttf', '.jpg': 'image/jpeg', '.wav': 'audio/wav' };
const server = http.createServer((q, r) => {
  let f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
}).listen(0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const count = () => {
  const H = window.innerHeight;
  const W = window.innerWidth;
  let first = 0;
  let all = 0;
  const texts = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = (n.nodeValue || '').trim();
    if (!t) continue;
    const el = n.parentElement;
    if (!el || el.closest('[role=tablist], [aria-hidden=true], script, style, noscript')) continue;
    if (el.closest('[aria-label="Open demo menu"],[aria-label="Close demo menu"]')) continue;
    let hidden = false;
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) { hidden = true; break; }
    }
    if (hidden) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const words = t.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length;
    all += words;
    if (r.top < H && r.bottom > 0 && r.left < W && r.right > 0) { first += words; texts.push(`${words}:${t}`); }
  }
  return { first, all, texts };
};

(async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const rows = [];
  for (const [acct, route] of ROUTES) {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844 });
    await page.evaluateOnNewDocument((a) => {
      try {
        localStorage.setItem('pawkeep.demo.session.v1', JSON.stringify({ accountId: a, lastAccountId: a }));
        localStorage.setItem('pawkeep.demo.settings.v1', JSON.stringify({ motion: 'reduce' }));
      } catch {}
    }, acct);
    await page.goto(base + route, { waitUntil: 'networkidle0' }).catch(() => {});
    await sleep(1500);
    const c = await page.evaluate(count);
    rows.push({ acct, route, first: c.first, all: c.all });
    if (process.argv.includes('--dump')) console.log(`\n== ${acct} ${route} (${c.first})\n${c.texts.join('\n')}`);
    await page.close();
  }
  await browser.close();
  server.close();
  const cmp = arg('compare', '');
  const before = cmp && fs.existsSync(cmp) ? JSON.parse(fs.readFileSync(cmp, 'utf8')) : null;
  const key = (r) => `${r.acct} ${r.route}`;
  let failed = 0;
  console.log(`WORD BUDGET (first screen <= ${BUDGET})`);
  for (const r of rows) {
    const b = before && before.find((x) => key(x) === key(r));
    const exempt = EXEMPT.has(r.route);
    const over = r.first > BUDGET && !exempt;
    if (over) failed++;
    console.log(`${over ? 'OVER' : exempt && r.first > BUDGET ? 'log ' : 'ok  '}  ${key(r).padEnd(36)} first ${String(r.first).padStart(3)}${b ? ` (was ${b.first})` : ''}   page ${String(r.all).padStart(4)}${b ? ` (was ${b.all})` : ''}`);
  }
  const save = arg('save', '');
  if (save) fs.writeFileSync(save, JSON.stringify(rows, null, 2));
  console.log(`\n${failed} of ${rows.length} screens over budget`);
  process.exit(failed ? 1 : 0);
})();
