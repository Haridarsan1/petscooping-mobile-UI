/* eslint-disable @typescript-eslint/no-require-imports */
import { healthHref, lessonsHref, oldLinkTarget } from './data/healthLinks';
import { needsAttention } from './data/petRecords';
import { DEMO_CARDS } from './data/demo';
import { NOTIFS } from './data/appContent';
const fs: any = require('fs');
const path: any = require('path');
const read = (p: string) => fs.readFileSync(path.resolve(p), 'utf8');
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e: any) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const sources = [...walk('app'), ...walk('src')].filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));

describe('no link points at the old hidden /health or /care tabs', () => {
  it('no source file links to /health or /care (only the redirect routes may mention them)', () => {
    const bad: string[] = [];
    for (const f of sources) {
      read(f).split('\n').forEach((l: string, i: number) => {
        if (/^\s*(import|\/\/|\*|\/\*)/.test(l)) return;
        if (/['"`]\/(health|care)(['"`?]|\$\{)/.test(l)) bad.push(`${f}:${i + 1}`);
      });
    }
    expect(bad).toEqual([]);
  });
  it('every notification, card and alert that names a health or lessons page uses the per-pet route', () => {
    const hrefs: string[] = [];
    for (const cards of Object.values(DEMO_CARDS)) for (const c of cards as any[]) if (c.href) hrefs.push(c.href);
    for (const n of NOTIFS as any[]) if (n.href) hrefs.push(n.href);
    for (const h of ['rivera', 'lee', 'carter'] as any[]) for (const it of needsAttention(h)) hrefs.push(it.href);
    expect(hrefs.length).toBeGreaterThan(5);
    for (const h of hrefs) expect(h).not.toMatch(/^\/(health|care)(\?|$)/);
    expect(hrefs.some((h) => /^\/pets\/[a-z]+\/records(\?tab=\w+)?$/.test(h))).toBe(true);
  });
});

describe('the health hub is /pets/[id]/records', () => {
  it('builds links with the pet and tab', () => {
    expect(healthHref('bella')).toBe('/pets/bella/records');
    expect(healthHref('bella', 'documents')).toBe('/pets/bella/records?tab=documents');
    expect(lessonsHref('milo')).toBe('/pets/milo/lessons');
  });
  it('the route renders the hub for that pet and reads ?tab=', () => {
    const r = read('app/pets/[id]/records.tsx');
    expect(r).toMatch(/useLocalSearchParams<\{ id: string; tab\?: string \}>/);
    expect(r).toMatch(/<HealthHubScreen petId=\{String\(id\)\} tab=/);
    const s = read('src/components/health/HealthHubScreen.tsx');
    for (const t of ['<VaccinesTab', '<DocumentsTab', '<MonitoringTab', '<MedsTab', '<OverviewTab']) expect(s).toContain(t);
    expect(s).toContain('isHealthTab(urlTab)');
    expect(s).toMatch(/<BackButton label="Back to Pets" fallback="\/pets"/);
  });
  it('the hidden tabs are gone', () => {
    expect(fs.existsSync('app/(tabs)/care.tsx')).toBe(false);
    expect(fs.existsSync('app/(tabs)/health.tsx')).toBe(false);
    expect(read('app/(tabs)/_layout.tsx')).not.toMatch(/name="(care|health)"/);
    expect(fs.existsSync('app/care.tsx') && fs.existsSync('app/health.tsx')).toBe(true);
  });
});

describe('old /care and /health links redirect', () => {
  it('keeps ?tab= and the named pet', () => {
    expect(oldLinkTarget('health', 'bella', { tab: 'vaccines' })).toBe('/pets/bella/records?tab=vaccines');
    expect(oldLinkTarget('health', 'milo', { pet: 'milo', tab: 'documents' })).toBe('/pets/milo/records?tab=documents');
    expect(oldLinkTarget('health', 'milo', { pet: 'milo' })).toBe('/pets/milo/records');
    expect(oldLinkTarget('health', 'bella', { tab: 'nonsense' })).toBe('/pets/bella/records');
    expect(oldLinkTarget('health', 'bella', {})).toBe('/pets');
    expect(oldLinkTarget('care', 'bella', {})).toBe('/pets');
    expect(oldLinkTarget('care', 'bella', { full: '1' })).toBe('/pets/bella/lessons');
    expect(oldLinkTarget('health', undefined, { tab: 'meds' })).toBe('/pets');
  });
});

describe('the learning path', () => {
  const s = read('src/components/care/LearningPathScreen.tsx');
  it('opens finished lessons for practice; locked, next and goal nodes stay untappable', () => {
    expect(s).toMatch(/l\.state !== 'now' && l\.state !== 'done'\) return null/);
  });
});
