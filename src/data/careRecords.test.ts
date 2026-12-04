import { accountById } from './accounts';
import { can, guardRedirect } from './permissions';
import { patientsFor, isAssigned } from './vetPatients';
import { ADVISOR_NOTE, WHEN_TO_CALL, WHATS_NEXT, SEASONAL, seasonalTip, whatsNextFor } from './guidance';
import { LICENSE_NOTE, complianceReport, needsAttention, resetRecords, recordsStore, reviewCredential, staffVerification, rabiesCurrent, isVerifiedStaff } from './petRecords';
import { addClip, addClipComment, advanceMilestone, clipsOf, graduateMilestone, graduatedFor, milestonesOf, resetTraining, progressOf } from './trainingPlans';
import { applyStep, scenarioById, SCENARIOS } from './scenarios';
import { resetFeed, notifsFor } from './notifFeed';
import { resetTimeline } from './timeline';
import { PRESENTER_NOTES } from './presenterNotes';
import { TOUR_STEPS } from './tourSteps';
import { api } from './api';
import { signIn } from './session';
import { resetDemo } from './demoMode';
import { ADMIN_NAV } from './adminContent';

const A = (id: string) => accountById(id)!;
beforeEach(() => { resetRecords(); resetTraining(); resetFeed(); resetTimeline(); });

describe('permissions for records, charts, training and verification', () => {
  it('only the assigned vet role opens charts and only owners manage documents', () => {
    expect(can(A('vet-v03'), 'vet.chart')).toBe(true);
    for (const id of ['maya', 'alex', 'ruth', 'pro-a07', 'trainer-t01', 'coordinator', 'admin']) expect(can(A(id), 'vet.chart')).toBe(false);
    expect(can(A('maya'), 'documents.manage')).toBe(true);
    expect(can(A('alex'), 'documents.manage')).toBe(false);
    expect(can(A('alex'), 'health.view')).toBe(true);
    expect(can(A('trainer-t01'), 'training.plan')).toBe(true);
    expect(can(A('vet-v03'), 'training.plan')).toBe(false);
  });
  it('coordinator views verification, only the Ops admin approves', () => {
    expect(can(A('coordinator'), 'verification.view')).toBe(true);
    expect(can(A('coordinator'), 'verification.approve')).toBe(false);
    expect(can(A('admin'), 'verification.approve')).toBe(true);
    expect(can(A('vet-v03'), 'verification.view')).toBe(false);
    expect(ADMIN_NAV.some((n) => n.href === '/admin/verification' && n.perm === 'verification.view')).toBe(true);
  });
  it('route guard sends the wrong role home', () => {
    expect(guardRedirect(A('vet-v03'), '/pro/patients')).toBeNull();
    expect(guardRedirect(A('vet-v03'), '/pro/patient/bella')).toBeNull();
    expect(guardRedirect(A('trainer-t01'), '/pro/patients')).toBe('/pro');
    expect(guardRedirect(A('pro-a07'), '/pro/training')).toBe('/pro');
    expect(guardRedirect(A('trainer-t01'), '/pro/training/bella')).toBeNull();
    expect(guardRedirect(A('coordinator'), '/admin/verification')).toBeNull();
    expect(guardRedirect(A('maya'), '/admin/verification')).toBe('/');
  });
  it('a vet only has patients from their own visits', () => {
    const ids = patientsFor('vet-v03').map((p) => p.petId);
    expect(ids).toEqual(expect.arrayContaining(['bella', 'pepper']));
    expect(ids).not.toContain('milo');
    expect(isAssigned('vet-v03', 'milo')).toBe(false);
    expect(isAssigned('pro-a07', 'bella')).toBe(false);
  });
});

describe('trainer plans', () => {
  it('graduating needs every step, then stamps the owner passport and notifies once', async () => {
    const m = milestonesOf('bella').find((x) => x.id === 'tm-bella-sit')!;
    expect(graduateMilestone(m.id)).toBe(false);
    advanceMilestone(m.id);
    expect(progressOf(milestonesOf('bella').find((x) => x.id === m.id)!)).toBe(1);
    expect(graduateMilestone(m.id)).toBe(true);
    expect(graduateMilestone(m.id)).toBe(false);
    expect(graduatedFor('bella')).toHaveLength(1);
    expect(notifsFor('rivera').filter((n) => n.id === 'n-grad-tm-bella-sit')).toHaveLength(1);
    signIn('maya');
    const passport = await api.getPassport();
    expect(passport.stamps.some((s) => s.id === 'grad-tm-bella-sit' && s.earned)).toBe(true);
  });
  it('clip feedback is timestamped and validated', () => {
    const clip = addClip('bella', 'Mat practice')!;
    expect(addClip('bella', ' ')).toBeNull();
    expect(addClipComment(clip.id, 'soon', 'Nice')).toBe(false);
    expect(addClipComment(clip.id, '0:20', '')).toBe(false);
    expect(addClipComment(clip.id, '0:20', 'Good settle')).toBe(true);
    expect(addClipComment(clip.id, '0:05', 'Great start')).toBe(true);
    expect(clipsOf('bella').find((c) => c.id === clip.id)!.comments.map((c) => c.at)).toEqual(['0:05', '0:20']);
  });
});

describe('guidance content is general, hedged and offers a next step', () => {
  it('every block names a way to reach people and never claims a jurisdiction', () => {
    expect(ADVISOR_NOTE).toBe('Reviewed by a vet advisor');
    expect(WHEN_TO_CALL.map((g) => g.action)).toEqual(['Emergency help', 'Contact your vet', 'Message the care team']);
    expect(LICENSE_NOTE).toMatch(/vary by city or county/i);
    for (const list of Object.values(WHATS_NEXT)) for (const it of list) expect(`${it.title} ${it.note}`).not.toMatch(/\b(diagnos|prescrib|you must|required by law)\b/i);
    expect(whatsNextFor('bella').length).toBeGreaterThan(2);
    expect(whatsNextFor('nobody')).toEqual([]);
  });
  it('seasonal tips rotate by month and wrap', () => {
    expect(SEASONAL).toHaveLength(12);
    expect(seasonalTip(0).title).not.toBe(seasonalTip(1).title);
    expect(seasonalTip(12)).toEqual(seasonalTip(0));
    expect(seasonalTip(10).title).toMatch(/Holiday|food/i);
  });
});

describe('Vaccine day scenario and demo plumbing', () => {
  it('the vet step clears Bella’s rabies, licence block, attention items and ops compliance', () => {
    const sc = scenarioById('vaccine-day')!;
    expect(SCENARIOS.some((s) => s.id === 'vaccine-day')).toBe(true);
    sc.start?.();
    expect(needsAttention('rivera').some((i) => i.kind === 'rabies-license')).toBe(true);
    expect(complianceReport().some((r) => r.petId === 'bella')).toBe(true);
    applyStep('vaccine-day', 1);
    expect(rabiesCurrent('bella')).toBe(true);
    expect(needsAttention('rivera').some((i) => i.petId === 'bella' && i.kind === 'rabies-license')).toBe(false);
    expect(complianceReport().some((r) => r.petId === 'bella')).toBe(false);
    expect(sc.steps.map((s) => s.account)).toEqual(['maya', 'vet-v03', 'maya', 'maya', 'admin']);
  });
  it('tour has the Pet ID and vet-vaccine stops and presenter notes cover the new screens', () => {
    expect(TOUR_STEPS.map((s) => s.id)).toEqual(expect.arrayContaining(['petid', 'vet-vaccine']));
    for (const r of ['/pets/[id]/records', '/pets/[id]/resume', '/care/training', '/pro/patients', '/pro/patient/[id]', '/pro/training', '/pro/training/[id]', '/admin/verification']) expect(PRESENTER_NOTES[r]).toBeTruthy();
  });
  it('resetDemo restores records, credentials and training', () => {
    reviewCredential('c-v05-lic', 'approve', 'Ops');
    expect(staffVerification('vet-v05')).toBe('verified');
    advanceMilestone('tm-bella-leash');
    resetDemo();
    expect(staffVerification('vet-v05')).toBe('pending');
    expect(milestonesOf('bella').find((m) => m.id === 'tm-bella-leash')!.done).toBe(2);
    expect(recordsStore.get().seq).toBe(1);
  });
});
