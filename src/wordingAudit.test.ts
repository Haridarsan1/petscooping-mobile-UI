/* eslint-disable @typescript-eslint/no-require-imports */
const fs: any = require('fs');
const path: any = require('path');
import { ES } from './data/i18n';
import { ADVISOR_NOTE, GUIDANCE_FOOT, POISON_HELP, POISON_HELP_NOTE, SEASONAL, WHEN_TO_CALL, WHATS_NEXT } from './data/guidance';
import { DEMO_CERT, DEMO_VERIFICATION, LICENSE_NOTE, CRED_KIND_LABEL, recordsStore, resetRecords } from './data/petRecords';

/**
 * Wording rules for health, licensing and verification copy. No diagnosis or reassurance about symptoms, no dosing
 * advice, no jurisdiction-specific rules as fact, trainers hold voluntary certifications (never a license), vet
 * credentials are state veterinary licenses, every "Verified" sits with "Demo verification", every certificate says
 * "DEMO · not valid", and every identifier is obviously fake.
 */
function walk(dir: string): string[] {
  return (fs.readdirSync(dir, { withFileTypes: true }) as any[]).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(e.name) && !/\.test\.ts$/.test(e.name) ? [p] : [];
  });
}
const FILES = [...walk(path.resolve('app')), ...walk(path.resolve('src'))].filter((f) => !f.endsWith('data/i18n.ts'));
const read = (f: string) => fs.readFileSync(f, 'utf8') as string;
const lines = (re: RegExp, allow?: RegExp) => FILES.flatMap((f) => read(f).split('\n').map((l, i) => ({ f: path.relative(process.cwd(), f), n: i + 1, l })).filter((x) => re.test(x.l) && !(allow && allow.test(x.l))).map((x) => `${x.f}:${x.n} ${x.l.trim().slice(0, 100)}`));

describe('wording audit', () => {
  it('does not diagnose, reassure about symptoms or give dosing advice', () => {
    const banned = /(this means|probably|nothing to worry|nothing to be worried|don[’']t worry|no need to worry|completely normal|is perfectly normal|totally normal|not serious|harmless|you should give|give (him|her|them) \d|dosage (of|is)|will cure|cures )/i;
    expect(lines(banned)).toEqual([]);
    const diag = /diagnos/i;
    const allowed = /(not a diagnosis|not for diagnosing|medical diagnosis|not a checklist for diagnosing|no diagnos|never.*diagnos|diagnosis\.|diagnosing|Behavior or medical|\/\*\*|^\s*\*|\/\/)/i;
    expect(lines(diag, allowed)).toEqual([]);
  });
  it('never calls a trainer licensed, and vet credentials are a state veterinary license', () => {
    expect(lines(/trainer[^'"`]{0,40}licensed|licensed[^'"`]{0,40}trainer|trainer[^'"`]{0,30}license\b(?!.*(not|never))/i, /not a government license|never|not a license/i)).toEqual([]);
    expect(CRED_KIND_LABEL['vet-license']).toBe('State veterinary license');
    expect(CRED_KIND_LABEL['trainer-cert']).toBe('Voluntary certification');
    resetRecords();
    for (const c of recordsStore.get().credentials) {
      if (c.kind === 'vet-license') expect(c.credential).toBe('State veterinary license');
      if (c.kind === 'trainer-cert') { expect(c.issuer).toMatch(/voluntary certification/); expect(c.credential).not.toMatch(/licen[cs]/i); }
    }
  });
  it('states license rules as varying by place, never as a specific city, county or state rule', () => {
    expect(LICENSE_NOTE).toBe('Rules vary by city or county; check yours.');
    expect(lines(/\b(in|under) (Texas|California|New York|Florida|Austin|Los Angeles|Chicago|Seattle|Denver|Travis County)\b[^.]{0,60}(law|requires?|required|must)/i)).toEqual([]);
    expect(lines(/required by law|the law (says|requires)|state law requires|county law/i)).toEqual([]);
  });
  it('every file that shows a Verified badge or label also shows Demo verification', () => {
    const offenders = FILES.filter((f) => /(label=["'{`]|text=["'{`]|['"`>])Verified( care team)?['"`<]|VerifiedBadge|CredBadge/.test(read(f)) && !/components\/admin\/kit|data\/staff\.ts|data\/petRecords\.ts|components\/health\/kit\.tsx|data\/i18n/.test(f.replace(/\\/g, '/')) && !/Demo verification|DemoVerified|DEMO_VERIFICATION/.test(read(f)) && !/CareTeamSheet/.test(f));
    expect(offenders.map((f) => path.relative(process.cwd(), f))).toEqual(expect.not.arrayContaining(['app/admin/verification.tsx']));
    // screens that render credential badges must carry the label, directly or through a component that does
    const needLabel = FILES.filter((f) => /<CredBadge|<VerifiedBadge/.test(read(f)) && !/Demo verification|DemoVerified|VerifiedBadge/.test(read(f)));
    expect(needLabel.map((f) => path.relative(process.cwd(), f))).toEqual([]);
    expect(DEMO_VERIFICATION).toBe('Demo verification');
  });
  it('certificates and documents are marked DEMO · not valid', () => {
    expect(DEMO_CERT).toBe('DEMO · not valid');
    resetRecords();
    for (const d of recordsStore.get().docs) expect(d.demo).toBe(true);
    expect(read(path.resolve('src/components/health/VaccinesTab.tsx'))).toContain('DEMO_CERT');
    expect(read(path.resolve('src/components/health/PetIdCard.tsx'))).toContain('DEMO · not valid');
    expect(read(path.resolve('app/pets/[id]/resume.tsx'))).toContain('DEMO_CERT');
  });
  it('microchip, license, lot, policy and credential numbers are obviously fake', () => {
    resetRecords();
    const s = recordsStore.get();
    for (const p of Object.values(s.profiles)) { expect(p.microchip).toMatch(/^DEMO-/); if (p.insurance) expect(p.insurance.policy).toMatch(/^DEMO-/); expect(p.insurance?.provider ?? 'Demo').toMatch(/Demo/); }
    for (const l of s.licenses) expect(l.number).toMatch(/^DEMO-/);
    for (const v of s.vaccines.filter((x) => x.givenOn)) expect(v.lot).toMatch(/^DEMO-/);
    for (const c of s.credentials) expect(c.number).toMatch(/^DEMO-/);
  });
  it('guidance offers the care team or a vet, is marked for advisor review, and has no intervals or doses', () => {
    expect(ADVISOR_NOTE).toBe('Reviewed by a vet advisor');
    expect(GUIDANCE_FOOT).toMatch(/care team|vet/i);
    for (const g of WHEN_TO_CALL) expect(g.action).toMatch(/Emergency help|Contact your vet|Message the care team/);
    for (const list of Object.values(WHATS_NEXT)) for (const it of list) expect(`${it.when} ${it.title} ${it.note}`).not.toMatch(/twice a year|every \d+|yearly|once a year|\bmg\b|\bml\b|tablet|dose/i);
    for (const t of SEASONAL) expect(`${t.title} ${t.body}`).not.toMatch(/\bmg\b|\bml\b|tablet|dosage/i);
  });
  it('holiday and Halloween tips state the general safety facts and point to poison help', () => {
    const tips = SEASONAL.filter((t) => t.poison);
    expect(tips.map((t) => t.title)).toEqual(['Halloween treats', 'Holiday foods']);
    for (const t of tips) {
      expect(t.body).toMatch(/Chocolate, xylitol \(in some sugar-free gum and candy\) and grapes or raisins can be dangerous for dogs/);
      expect(t.body).toContain('Contact your vet if you are unsure.');
    }
    expect(POISON_HELP.map((p) => p.name)).toEqual(['ASPCA Animal Poison Control Center', 'Pet Poison Helpline']);
    for (const p of POISON_HELP) expect(p.phone).toBe('[CHECK NUMBER]');
    expect(POISON_HELP_NOTE).toBe('Fees may apply.');
    // said once per tip card: in the body, not repeated in the poison-help note or the footer
    expect(POISON_HELP_NOTE).not.toMatch(/unsure/);
    expect(GUIDANCE_FOOT).not.toMatch(/unsure/);
    expect(SEASONAL.some((t) => t.tag === 'Holidays')).toBe(false);
  });
  it('the license card says many areas need a current rabies vaccine and sends people to their city rules', () => {
    expect(read(path.resolve('src/data/petRecords.ts'))).toContain('Many areas need a current rabies vaccine to renew. Check your city’s rules.');
  });
  it('Spanish copy does not reassure or diagnose either', () => {
    const banned = /(probablemente|esto significa|no te preocupes|completamente normal|nada de qué preocuparse|no es grave|diagnóstico de)/i;
    expect(Object.values(ES).filter((v) => banned.test(v))).toEqual([]);
    expect(ES['Demo verification']).toMatch(/demostración/i);
    expect(ES['Rules vary by city or county; check yours.']).toBeTruthy();
  });
});
