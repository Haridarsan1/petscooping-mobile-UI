/**
 * Dead-button audit (web). Signs in as each demo account, opens each route that role may use, taps every
 * visible control once (reloading between taps) and reports controls that did nothing: no navigation, no
 * text change, no sheet/toast, no window.open.
 *
 * Usage: npx expo export --platform web && node scripts/audit-buttons.js [--cap 40]
 * Needs puppeteer-core and Chrome: PUPPETEER_CHROME=/path/to/chrome (defaults to the macOS path).
 * Limits: a control that only changes something invisible (or only plays an animation) can look "dead",
 * and one whose text changes for another reason can look alive. Treat the list as a to-fix queue.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
let puppeteer;
try { puppeteer = require('puppeteer-core'); } catch { puppeteer = require(process.env.PUPPETEER_PATH || 'puppeteer-core'); }

const DIST = path.join(__dirname, '..', 'dist');
const CHROME = process.env.PUPPETEER_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CAP = Number((process.argv.find((a) => a.startsWith('--cap=')) || '--cap=40').split('=')[1]);
const WIDTH = Number(process.env.AUDIT_WIDTH || 390);
const types = { '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.ttf': 'font/ttf', '.jpg': 'image/jpeg' };
const server = http.createServer((q, r) => {
  let f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
}).listen(0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CUSTOMER = ['/', '/services', '/services/yard', '/services/groom', '/plan', '/plan/manage', '/checkout', '/care', '/care/lesson/sit', '/care/body-language', '/health', '/notifications', '/chat', '/passport', '/account', '/pets/bella', '/pets/new', '/pets/bella/edit', '/pets/bella/routine', '/care/history?pet=bella', '/care/share?pet=bella', '/care/do/feed?pet=bella', '/care/do/water?pet=bella', '/care/do/walk?pet=bella', '/care/do/potty?pet=bella', '/care/do/play?pet=bella', '/care/do/weight?pet=bella', '/care/do/brush?pet=bella', '/care/do/litter?pet=milo', '/care/do/treat?pet=bella', '/visits', '/visits/v_001', '/profile', '/wellness', '/pets/pepper/farewell', '/services/quiz', '/care/training', '/pets/bella/resume'];
const ROUTES = {
  maya: CUSTOMER,
  sam: ['/', '/care', '/health', '/visits', '/account', '/pets/juno', '/pets/juno/routine', '/notifications', '/chat'],
  alex: ['/', '/care/do/feed?pet=bella', '/care/history?pet=bella', '/plan', '/services/yard', '/profile', '/visits'],
  ruth: ['/', '/care/do/meds?pet=pepper', '/care/share?pet=pepper', '/care', '/care/lesson/gentle-play', '/health', '/account', '/wellness', '/pets/pepper/farewell', '/visits'],
  'pro-a07': ['/pro', '/pro/schedule', '/pro/issues', '/pro/me', '/pro/visit/s2'],
  'trainer-t01': ['/pro', '/pro/me', '/pro/session/ts2', '/pro/training', '/pro/training/bella'],
  'vet-v03': ['/pro', '/pro/me', '/pro/vet/vv1', '/pro/patients', '/pro/patient/bella'],
  coordinator: ['/admin/inbox', '/admin/customers', '/admin/customers/rivera', '/admin/schedule', '/admin/staff', '/admin/areas', '/admin/pricing', '/admin/reports', '/admin/farewell', '/admin/verification'],
  admin: ['/admin', '/admin/inbox', '/admin/customers', '/admin/customers/lee', '/admin/schedule', '/admin/staff', '/admin/staff/pro-a07', '/admin/areas', '/admin/pricing', '/admin/reports', '/admin/farewell', '/admin/lessons', '/admin/verification'],
};

const SELECTOR = '[role=button],[role=link],[role=tab],[role=radio],[role=checkbox],[role=switch],a[href],button';
const collect = (sel) => {
  const out = [];
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0 || el.getAttribute('aria-disabled') === 'true' || el.hasAttribute('disabled')) continue;
    const label = (el.getAttribute('aria-label') || el.innerText || '').trim().slice(0, 60);
    if (/^(Open demo menu|Close demo menu|Switch account|Sign out)$/i.test(label)) continue; // global chrome, covered separately
    out.push(label || '(no label)');
  }
  return out;
};

async function auditAccount(browser, base, account) {
  const dead = [];
  const page = await browser.newPage();
  await page.setViewport({ width: WIDTH, height: 800 });
  await page.evaluateOnNewDocument((acct) => {
    try { localStorage.setItem('pawkeep.demo.session.v1', JSON.stringify({ accountId: acct, lastAccountId: acct })); } catch {}
    window.__opened = 0;
    window.open = () => { window.__opened++; return null; };
  }, account);
  let checked = 0;
  for (const route of ROUTES[account]) {
    for (let a = 0; a < 3; a++) { try { await page.goto(base + route, { waitUntil: 'networkidle0' }); break; } catch (e) { await sleep(500); } }
    await sleep(900);
    const labels = [...new Set(await page.evaluate(collect, SELECTOR))].slice(0, CAP);
    const snap = () => page.evaluate(() => ({ url: location.pathname, html: document.body.innerHTML, opened: window.__opened }));
    const tryTap = async (label) => {
      for (let a = 0; a < 3; a++) { try { await page.goto(base + route, { waitUntil: 'networkidle0' }); break; } catch (e) { await sleep(500); } }
      await sleep(1300);
      const before = await snap();
      const hit = await page.evaluate((label, sel) => {
        const els = [...document.querySelectorAll(sel)];
        const name = (e) => (e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 60) || '(no label)';
        const el = els.find((e) => name(e) === label && e.getBoundingClientRect().width > 0);
        if (!el) return false;
        el.scrollIntoView({ block: 'center' });
        el.click();
        return true;
      }, label, SELECTOR);
      if (!hit) return null;
      await sleep(900);
      const after = await snap();
      return after.url !== before.url || after.html !== before.html || after.opened !== before.opened;
    };
    for (const label of labels) {
      // a click that reloads or leaves the page detaches the frame: that counts as a visible change
      const safeTap = (l) => tryTap(l).catch(() => true);
      let changed = await safeTap(label);
      if (changed === null) continue;
      if (!changed) changed = await safeTap(label); // retry once before calling it dead
      checked++;
      if (changed === false) dead.push({ account, route, label });
    }
  }
  await page.close();
  return { account, checked, dead };
}

(async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const results = await Promise.all(Object.keys(ROUTES).map((a) => auditAccount(browser, base, a)));
  let total = 0;
  let deadCount = 0;
  for (const r of results) {
    total += r.checked;
    deadCount += r.dead.length;
    console.log(`${r.account}: ${r.checked} controls tapped, ${r.dead.length} did nothing`);
    for (const d of r.dead) console.log(`  DEAD  ${d.route}  “${d.label}”`);
  }
  console.log(`\nDEAD-BUTTON AUDIT: ${total} controls tapped, ${deadCount} did nothing.`);
  await browser.close();
  server.close();
})();
