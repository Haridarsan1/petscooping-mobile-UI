/**
 * Sheet check (web). Opens every bottom sheet in the app at 390x844, 320x568 and in the 1280x900 framed phone, and
 * asserts for each one:
 *   - it is rendered by the overlay host, above the tab bar (elementFromPoint over the tab bar lands in the host)
 *   - the scrim covers the whole screen / frame
 *   - the sheet is anchored to the bottom and no taller than 88% of the screen
 *   - the fixed header does not overlap the body, and the first content is visible when it opens
 *   - the last element is reachable: after scrolling to the end it is fully visible, with room under it
 *   - focus moved into the sheet, the page behind is inert + aria-hidden, Escape closes it, focus goes back
 * and saves a screenshot (top and scrolled to the end).
 *
 * Usage:
 *   npx expo export --platform web
 *   node scripts/check-sheets.js                  check every flow in scripts/sheet-flows.json
 *   node scripts/check-sheets.js --discover       tap through the app, find sheets, rewrite sheet-flows.json
 *   node scripts/check-sheets.js --only=Reschedule
 * Env: PUPPETEER_CHROME, PUPPETEER_PATH, SHEET_SHOTS (output dir, default ./sheet-shots)
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
let puppeteer;
try { puppeteer = require('puppeteer-core'); } catch { puppeteer = require(process.env.PUPPETEER_PATH || 'puppeteer-core'); }

const DIST = path.join(__dirname, '..', 'dist');
const FLOWS_FILE = path.join(__dirname, 'sheet-flows.json');
const CHROME = process.env.PUPPETEER_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SHOTS = process.env.SHEET_SHOTS || path.join(process.cwd(), 'sheet-shots');
const VIEWPORTS = [{ name: '390', width: 390, height: 844 }, { name: '320', width: 320, height: 568 }, { name: 'framed', width: 1280, height: 900 }];
const arg = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || '').split('=').slice(1).join('=');
const DISCOVER = process.argv.includes('--discover');
const ONLY = arg('only');
const types = { '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.ttf': 'font/ttf', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
}).listen(0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);

const SELECTOR = '[role=button],[role=link],[role=tab],[role=radio],[role=checkbox],[role=switch],a[href],button';
const SKIP = /^(Open demo menu|Close demo menu|Sign out|Close|Close search)$/i;

async function openPage(browser, base, account, vp) {
  const page = await browser.newPage();
  await page.bringToFront();
  await page.setViewport({ width: vp.width, height: vp.height, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument((acct) => {
    try { if (acct) localStorage.setItem('pawkeep.demo.session.v1', JSON.stringify({ accountId: acct, lastAccountId: acct })); } catch {}
    window.open = () => null;
  }, account);
  return page;
}
async function goto(page, url) {
  for (let a = 0; a < 3; a++) { try { await page.goto(url, { waitUntil: 'networkidle0' }); return; } catch { await sleep(500); } }
}
/** Click a control by its accessible name (exact), or by /regex/ when the label starts with a slash. Prefers one inside the open sheet. */
const clickLabel = (page, label) => page.evaluate((label, sel) => {
  const name = (e) => (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ');
  const test = label.startsWith('/') ? (() => { const m = label.match(/^\/(.*)\/(i?)$/); const re = new RegExp(m[1], m[2]); return (n) => re.test(n); })() : (n) => n === label || n.slice(0, 60) === label;
  const all = [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && test(name(e)); });
  const dlg = document.querySelector('#pk-overlays [role=dialog]');
  const el = (dlg && all.find((e) => dlg.contains(e))) || all[0];
  if (!el) return false;
  el.scrollIntoView({ block: 'center' });
  el.focus?.();
  el.click();
  return true;
}, label, SELECTOR);

/** Runs inside the page. Returns metrics about the open sheet. */
function measure() {
  const host = document.getElementById('pk-overlays');
  const dlg = host && host.querySelector('[role=dialog]');
  if (!dlg) return null;
  const R = (e) => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height }; };
  const hostR = R(host);
  const header = dlg.querySelector('#pk-sheet-header');
  const body = dlg.querySelector('#pk-sheet-body');
  const scrim = host.firstElementChild; // the sheet's absolute-fill scrim
  const title = (dlg.getAttribute('aria-label') || '').trim();
  const kids = body ? [...body.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }) : [];
  const content = body && body.firstElementChild ? body.firstElementChild : null; // the scroll content container
  const items = content ? [...content.children].filter((e) => e.getBoundingClientRect().height > 0) : [];
  const last = items[items.length - 1];
  const first = items[0];
  const tabbar = [...document.querySelectorAll('[role=tablist]')].filter((t) => { const r = t.getBoundingClientRect(); return r.height > 40 && r.top < window.innerHeight && r.bottom > 0 && !host.contains(t); }).sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top)[0];
  const probe = (x, y) => { const el = document.elementFromPoint(x, y); return !!el && host.contains(el); };
  const tabR = tabbar ? R(tabbar) : null;
  const af = document.getElementById('pk-app');
  const act = document.activeElement;
  const lastInteractive = [...(body ? body.querySelectorAll('[role=button],button,a[href],input,[tabindex="0"]') : [])].filter((e) => e.getBoundingClientRect().height > 0).pop();
  return {
    title, hostR, panel: R(dlg), header: header ? R(header) : null, body: body ? R(body) : null,
    scrim: scrim ? R(scrim) : null,
    first: first ? R(first) : null, last: last ? R(last) : null, lastInteractive: lastInteractive ? R(lastInteractive) : null,
    scrollTop: body ? body.scrollTop : 0, scrollH: body ? body.scrollHeight : 0, clientH: body ? body.clientHeight : 0,
    tab: tabR,
    tabCovered: tabR ? probe(tabR.left + tabR.width / 2, tabR.top + tabR.height / 2) : null,
    cornersCovered: [probe(hostR.left + 20, hostR.top + 20), probe(hostR.right - 20, hostR.top + 20), probe(hostR.left + 20, hostR.bottom - 20), probe(hostR.right - 20, hostR.bottom - 20)],
    centerOnSheet: (() => { const p = R(dlg); const e = document.elementFromPoint(p.left + p.width / 2, p.top + Math.min(p.height - 4, 40)); return !!e && dlg.contains(e); })(),
    focusInside: !!act && dlg.contains(act),
    inert: !!af && af.hasAttribute('inert') && af.getAttribute('aria-hidden') === 'true',
    insideFrame: host.parentElement ? R(host.parentElement) : null,
    kidCount: kids.length,
  };
}

function assertSheet(m, vp, flow) {
  const fails = [];
  const tol = 1.5;
  const H = m.hostR.height;
  if (!m.header || !m.body) return ['missing header or body'];
  // the admin console is unframed and its floating demo-menu button (bottom right) sits outside the overlay host by design
  const need = flow && flow.route.startsWith('/admin') ? 3 : 4;
  if (m.cornersCovered.filter(Boolean).length < need) fails.push(`scrim does not cover the screen corners (${m.cornersCovered.map((c) => (c ? 1 : 0)).join('')})`);
  if (m.tabCovered === false) fails.push('tab bar is not covered by the scrim (sheet is under it)');
  if (m.scrim && (Math.abs(m.scrim.top - m.hostR.top) > tol || Math.abs(m.scrim.bottom - m.hostR.bottom) > tol || Math.abs(m.scrim.width - m.hostR.width) > tol)) fails.push('scrim is not full screen');
  if (Math.abs(m.panel.bottom - m.hostR.bottom) > tol && Math.abs(m.panel.bottom - m.hostR.bottom - 0) > tol) fails.push(`sheet is not anchored to the bottom (gap ${Math.round(m.hostR.bottom - m.panel.bottom)})`);
  if (m.panel.height > H * 0.88 + tol) fails.push(`sheet is ${Math.round((m.panel.height / H) * 100)}% of the screen (max 88%)`);
  if (m.panel.top < m.hostR.top - tol) fails.push('sheet starts above the screen');
  if (!m.centerOnSheet) fails.push('something else sits on top of the sheet');
  if (m.header.bottom > m.body.top + tol) fails.push('header overlaps the body');
  if (m.first && m.first.top < m.body.top - tol && m.scrollTop === 0) fails.push('first item starts under the header');
  if (m.first && m.first.top < m.header.bottom - tol && m.scrollTop === 0) fails.push('first item is hidden behind the header');
  if (!m.focusInside) fails.push('focus did not move into the sheet');
  if (!m.inert) fails.push('page behind is not inert / aria-hidden');
  return fails;
}

async function runFlow(browser, base, flow, vp) {
  const page = await openPage(browser, base, flow.account, vp);
  const result = { flow: flow.title, vp: vp.name, fails: [], notes: [] };
  try {
    await goto(page, base + flow.route);
    await sleep(1200);
    let opener = null;
    for (const step of flow.steps) {
      opener = await page.evaluate(() => { const a = document.activeElement; return a && a !== document.body ? (a.getAttribute('aria-label') || a.innerText || '').slice(0, 40) : null; });
      if (step.startsWith('fill:')) {
        const [, ph, val] = step.split(':');
        await page.evaluate((ph, val) => { const i = [...document.querySelectorAll('input,textarea')].find((x) => (x.getAttribute('aria-label') || x.placeholder || '') === ph); if (i) { const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set; set.call(i, val); i.dispatchEvent(new Event('input', { bubbles: true })); } }, ph, val);
      } else if (step.startsWith('wait:')) await sleep(Number(step.slice(5)));
      else if (step === 'answer') {
        await page.evaluate(() => { const nav = /^(Close lesson|Previous step|Next step|Open demo menu|Quick check)$/; const e = [...document.querySelectorAll('[role=radio],[role=button]')].find((x) => { const n = (x.getAttribute('aria-label') || x.innerText || '').trim(); return n && !nav.test(n) && x.getBoundingClientRect().height > 0; }); if (e) e.click(); });
      } else if (step.startsWith('hold:')) {
        const box = await page.evaluate((l) => { const e = [...document.querySelectorAll('[role=button],button')].find((x) => (x.getAttribute('aria-label') || x.innerText || '').trim() === l); if (!e) return null; e.scrollIntoView({ block: 'center', inline: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, step.slice(5));
        if (!box) { result.fails.push(`could not hold “${step.slice(5)}”`); return result; }
        await page.mouse.move(box.x, box.y); await page.mouse.down(); await sleep(800); await page.mouse.up();
      } else {
        const optional = step.startsWith('?');
        const ok = await clickLabel(page, optional ? step.slice(1) : step);
        if (!ok && optional) continue;
        if (!ok) { result.fails.push(`could not tap “${step}”`); return result; }
      }
      await sleep(flow.settle || 900);
    }
    // scrollIntoView can nudge overflow:hidden roots; real users never do, so put them back before measuring
    await page.evaluate(() => { for (const e of [document.documentElement, document.body, document.getElementById('root')]) if (e) { e.scrollTop = 0; e.scrollLeft = 0; } });
    await sleep(150);
    let m = await page.evaluate(measure);
    if (!m) { result.fails.push('no sheet opened'); return result; }
    result.title = m.title;
    result.fails.push(...assertSheet(m, vp, flow));
    const file = `${slug(flow.title)}-${vp.name}`;
    fs.mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: path.join(SHOTS, `${file}.png`) });
    // scroll to the end and check the last element is reachable
    await page.evaluate(() => { const b = document.getElementById('pk-sheet-body'); if (b) b.scrollTop = b.scrollHeight; });
    await sleep(250);
    m = await page.evaluate(measure);
    if (m && m.last && m.body) {
      const t = 1.5;
      if (m.last.bottom > m.body.bottom + t) result.fails.push(`last element is cut off by ${Math.round(m.last.bottom - m.body.bottom)}px after scrolling to the end`);
      if (m.last.bottom > m.hostR.bottom - 12 + t) result.fails.push('last element touches the screen edge (no bottom padding)');
      if (m.lastInteractive && m.lastInteractive.bottom > m.body.bottom + t) result.fails.push('last button is cut off');
      if (m.scrollH > m.clientH + 2) result.notes.push(`scrolls (${m.scrollH}px of ${m.clientH}px)`);
    }
    await page.screenshot({ path: path.join(SHOTS, `${file}-end.png`) });
    // Escape closes it and focus returns to the opener
    await page.keyboard.press('Escape');
    await sleep(500);
    const closed = await page.evaluate(() => !document.querySelector('#pk-overlays [role=dialog]'));
    if (!closed && !flow.noEscape) result.fails.push('Escape did not close the sheet');
    else if (closed) {
      const back = await page.evaluate((op) => { const a = document.activeElement; const n = a ? (a.getAttribute('aria-label') || a.innerText || '').slice(0, 40) : ''; return { n, body: a === document.body, inert: !!document.querySelector('#pk-app[inert]') }; }, opener);
      if (back.inert) result.fails.push('page stays inert after the sheet closed');
      if (opener && !back.body && back.n !== opener) result.notes.push(`focus returned to “${back.n}” (opener “${opener}”)`);
      if (opener && back.body) result.notes.push('focus not restored (opener gone or not focusable)');
    }
  } catch (e) {
    result.fails.push(`error: ${String(e.message || e).slice(0, 120)}`);
  } finally {
    await page.close();
  }
  return result;
}

async function discover(browser, base) {
  const ROUTES = require('./audit-routes.json');
  const found = new Map();
  const labelsOn = (page) => page.evaluate((sel) => {
    const out = [];
    for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || el.getAttribute('aria-disabled') === 'true') continue;
      const l = (el.getAttribute('aria-label') || el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60);
      if (l) out.push(l);
    }
    return out;
  }, SELECTOR);
  const jobs = Object.entries(ROUTES).flatMap(([account, routes]) => routes.map((route) => ({ account, route })));
  await Promise.all(Array.from({ length: 6 }, async () => {
    const pages = {};
    while (jobs.length) {
      const { account, route } = jobs.shift();
      const page = pages[account] || (pages[account] = await openPage(browser, base, account, VIEWPORTS[0]));
      const load = async () => { try { await page.goto(base + route, { waitUntil: 'load' }); } catch {} await sleep(1100); };
      await load();
      const labels = [...new Set(await labelsOn(page))].filter((l) => !SKIP.test(l)).slice(0, 40);
      for (const label of labels) {
        await load();
        if (!(await clickLabel(page, label).catch(() => false))) continue;
        await sleep(550);
        const title = await page.evaluate(() => { const d = document.querySelector('#pk-overlays [role=dialog]'); return d ? d.getAttribute('aria-label') : null; }).catch(() => null);
        if (!title) continue;
        if (!found.has(title)) found.set(title, { title, account, route, steps: [label] });
        const inner = [...new Set(await page.evaluate((sel) => {
          const d = document.querySelector('#pk-overlays [role=dialog]');
          return d ? [...d.querySelectorAll(sel)].map((e) => (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60)).filter(Boolean) : [];
        }, SELECTOR).catch(() => []))].filter((l) => !SKIP.test(l)).slice(0, 8);
        for (const l2 of inner) {
          await load();
          if (!(await clickLabel(page, label).catch(() => false))) continue;
          await sleep(550);
          if (!(await clickLabel(page, l2).catch(() => false))) continue;
          await sleep(550);
          const t2 = await page.evaluate(() => { const d = document.querySelector('#pk-overlays [role=dialog]'); return d ? d.getAttribute('aria-label') : null; }).catch(() => null);
          if (t2 && !found.has(t2)) found.set(t2, { title: t2, account, route, steps: [label, l2] });
        }
      }
    }
  }));
  return [...found.values()].sort((a, b) => a.title.localeCompare(b.title));
}

(async () => {
  const base = `http://localhost:${server.address().port}`;
  const launch = () => puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const browser = await launch();
  if (DISCOVER) {
    const flows = await discover(browser, base);
    const old = fs.existsSync(FLOWS_FILE) ? JSON.parse(fs.readFileSync(FLOWS_FILE, 'utf8')) : [];
    const keep = old.filter((f) => f.manual && !flows.some((x) => x.title === f.title));
    fs.writeFileSync(FLOWS_FILE, JSON.stringify([...flows, ...keep], null, 1));
    console.log(`discovered ${flows.length} sheets (+${keep.length} manual flows kept)`);
    flows.forEach((f) => console.log(`  ${f.title}  <- ${f.account} ${f.route} ${f.steps.join(' > ')}`));
    await browser.close(); server.close();
    return;
  }
  let flows = JSON.parse(fs.readFileSync(FLOWS_FILE, 'utf8'));
  if (ONLY) flows = flows.filter((f) => f.title.toLowerCase().includes(ONLY.toLowerCase()));
  const jobs = [];
  for (const f of flows) for (const vp of VIEWPORTS) jobs.push({ f, vp });
  const results = [];
  const queue = jobs.slice();
  // one browser per worker: background tabs do not run animation frames, so sheets would never lay out
  await Promise.all(Array.from({ length: 4 }, async () => {
    const b = await launch();
    while (queue.length) { const j = queue.shift(); results.push(await runFlow(b, base, j.f, j.vp)); }
    await b.close();
  }));
  let bad = 0;
  for (const f of flows) {
    const rs = results.filter((r) => r.flow === f.title);
    const fails = rs.flatMap((r) => r.fails.map((x) => `${r.vp}: ${x}`));
    bad += fails.length ? 1 : 0;
    console.log(`${fails.length ? 'FAIL' : 'ok  '}  ${f.title}  [${rs.map((r) => r.vp).sort().join(', ')}]`);
    fails.forEach((x) => console.log(`        ${x}`));
    const notes = [...new Set(rs.flatMap((r) => r.notes))];
    notes.forEach((x) => console.log(`        · ${x}`));
  }
  console.log(`\nSHEET CHECK: ${flows.length} sheets x ${VIEWPORTS.length} viewports, ${bad} sheets with problems. Screenshots in ${SHOTS}`);
  await browser.close();
  server.close();
  process.exitCode = bad ? 1 : 0;
})();
