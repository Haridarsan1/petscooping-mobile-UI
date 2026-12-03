import { eligiblePros, resetBooking } from './booking';
import { CHECK_ORDER, applicationOf, approveApplication, checksFor, currentStep, emptyApplication, goLive, isProVerified, readyToSubmit, REMINDER_DAYS, remindersFor, reminderText, resetPros, stepDone, submitApplication, updateApplication } from './pros';
import { recordsStore, resetRecords, reviewCredential, verificationQueue } from './petRecords';
import { resetSchedule } from './schedule';
import { staffById } from './staff';
import { TODAY_ISO, addIsoDays } from './today';

const ID = 'pro-n01';
beforeEach(() => { resetSchedule(); resetBooking(); resetPros(); resetRecords(); });
const future = () => addIsoDays(TODAY_ISO, 200);
const fillGroomer = () => updateApplication(ID, { kind: 'groomer', zip: '78704', experience: '5 years mobile grooming', idDone: true, consent: true, certs: ['grooming-cert-demo.pdf'], insuranceFile: 'insurance-demo.pdf', insuranceExpires: future(), skillsSlot: 'Mon 10:00 AM', payoutLast4: '4242' });

describe('the eight steps', () => {
  it('starts at step 1 and moves on as each step is completed', () => {
    updateApplication(ID, {});
    const a = () => applicationOf(ID)!;
    expect(currentStep(a())).toBe(1);
    updateApplication(ID, { kind: 'groomer', experience: 'Five years' });
    expect(stepDone(a(), 1)).toBe(true);
    expect(currentStep(a())).toBe(2);
    updateApplication(ID, { idDone: true, consent: true });
    expect(currentStep(a())).toBe(4);
  });
  it('vets need a license number; groomers and trainers need a certificate', () => {
    const base = { ...emptyApplication(ID), kind: 'vet' as const };
    expect(stepDone(base, 4)).toBe(false);
    expect(stepDone({ ...base, licenseNo: 'ab' }, 4)).toBe(false);
    expect(stepDone({ ...base, licenseNo: 'TX-12345' }, 4)).toBe(true);
    const g = { ...emptyApplication(ID), kind: 'groomer' as const };
    expect(stepDone(g, 4)).toBe(false);
    expect(stepDone({ ...g, certs: ['cert-demo.pdf'] }, 4)).toBe(true);
  });
  it('insurance needs a file and an expiry date in the future', () => {
    const a = { ...emptyApplication(ID), insuranceFile: 'ins.pdf' };
    expect(stepDone({ ...a, insuranceExpires: '2020-01-01' }, 5)).toBe(false);
    expect(stepDone({ ...a, insuranceExpires: 'soon' }, 5)).toBe(false);
    expect(stepDone({ ...a, insuranceExpires: future() }, 5)).toBe(true);
  });
  it('payout setup takes the last four digits only', () => {
    expect(stepDone({ ...emptyApplication(ID), payoutLast4: '12' }, 7)).toBe(false);
    expect(stepDone({ ...emptyApplication(ID), payoutLast4: '123456' }, 7)).toBe(false);
    expect(stepDone({ ...emptyApplication(ID), payoutLast4: '1234' }, 7)).toBe(true);
  });
});

describe('submission and approval', () => {
  it('cannot be submitted until steps 1 to 7 are done', () => {
    updateApplication(ID, { kind: 'groomer', experience: 'x' });
    expect(readyToSubmit(applicationOf(ID)!)).toBe(false);
    expect(submitApplication(ID)).toBe(false);
  });
  it('puts two items in the admin verification queue, not verified yet', () => {
    fillGroomer();
    expect(submitApplication(ID)).toBe(true);
    expect(submitApplication(ID)).toBe(false); // only once
    const mine = verificationQueue().filter((q) => q.staffId === ID);
    expect(mine.map((q) => q.kind).sort()).toEqual(['background', 'trainer-cert']);
    expect(mine.every((q) => q.display === 'pending')).toBe(true);
    expect(isProVerified(ID)).toBe(false);
    expect(checksFor(ID).map((c) => c.id)).toEqual(CHECK_ORDER);
    expect(checksFor(ID).every((c) => c.state === 'pending')).toBe(true);
  });
  it('approving each item in the existing queue turns the Verified badge on', () => {
    fillGroomer();
    submitApplication(ID);
    const ids = verificationQueue().filter((q) => q.staffId === ID).map((q) => q.id);
    reviewCredential(ids[0], 'approve', 'Operations admin');
    expect(isProVerified(ID)).toBe(false); // one item still waiting
    reviewCredential(ids[1], 'approve', 'Operations admin');
    expect(isProVerified(ID)).toBe(true);
    expect(checksFor(ID).every((c) => c.state === 'passed' && !!c.on)).toBe(true);
  });
  it('a rejected item keeps the badge off', () => {
    fillGroomer();
    submitApplication(ID);
    approveApplication(ID, 'Operations admin');
    const id = verificationQueue().find((q) => q.staffId === ID)!.id;
    reviewCredential(id, 'reject', 'Operations admin', 'Certificate unreadable');
    expect(isProVerified(ID)).toBe(false);
  });
  it('a vet application stores the license number as a demo value', () => {
    updateApplication(ID, { kind: 'vet', experience: '8 years', idDone: true, consent: true, licenseNo: 'tx-4455', insuranceFile: 'i.pdf', insuranceExpires: future(), skillsSlot: 'Tue 2:00 PM', payoutLast4: '0000' });
    expect(submitApplication(ID)).toBe(true);
    const lic = recordsStore.get().credentials.find((c) => c.staffId === ID && c.kind === 'vet-license')!;
    expect(lic.number).toBe('DEMO-TX-4455');
    expect(lic.credential).toBe('State veterinary license');
  });
});

describe('go live', () => {
  it('is blocked until verified, then the Pro appears in Book for their service and ZIP', () => {
    fillGroomer();
    submitApplication(ID);
    expect(goLive(ID)).toBe(false);
    expect(eligiblePros('groom', '78704').map((p) => p.id)).not.toContain(ID);
    approveApplication(ID, 'Operations admin');
    expect(goLive(ID)).toBe(true);
    expect(staffById(ID)?.services).toEqual(['groom']);
    expect(eligiblePros('groom', '78704').map((p) => p.id)).toContain(ID);
    resetPros();
    expect(staffById(ID)?.services).toEqual([]); // reset puts the applicant back
  });
});

describe('expiry reminders (30 days)', () => {
  it('lists credentials and insurance that expire within 30 days, soonest first', () => {
    const all = remindersFor();
    expect(all.length).toBeGreaterThan(0);
    for (const r of all) expect(r.days).toBeLessThanOrEqual(REMINDER_DAYS);
    expect([...all].sort((a, b) => a.days - b.days)).toEqual(all);
    expect(all.some((r) => r.label === 'Liability insurance' && r.staffId === 'pro-b02')).toBe(true);
  });
  it('shows a Pro only their own', () => {
    for (const r of remindersFor('pro-b02')) expect(r.staffId).toBe('pro-b02');
    expect(remindersFor('vet-v03')).toEqual([]);
  });
  it('a credential 31 days out is not yet a reminder; 30 days is', () => {
    const set = (days: number) => recordsStore.set((s) => ({ credentials: s.credentials.map((c) => (c.id === 'c-v03-lic' ? { ...c, expiresOn: addIsoDays(TODAY_ISO, days) } : c)) }));
    set(31);
    expect(remindersFor('vet-v03')).toEqual([]);
    set(30);
    expect(remindersFor('vet-v03').map((r) => reminderText(r))).toEqual(['State veterinary license expires in 30 days']);
  });
});
