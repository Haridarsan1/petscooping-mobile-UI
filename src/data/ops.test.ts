import { shiftText, shiftV } from './today';
import { api } from './api';
import { setFarewell } from './appState';
import { CASE_STEPS, caseFor, openCase, progress, setStep } from './caseStore';
import { addCareNote, notesFor } from './careNotes';
import { addToCoverage, availabilityLabel, coverageCity, isCovered, waitlistRows } from './coverage';
import { resetDemo } from './demoMode';
import { DIRECTORY } from './households';
import { completeStop, notifsFor, setStorm } from './moments';
import { currentPrices, draftChanges, draftStore, saveDraft } from './pricingDraft';
import { dashboardKpis, reportFigures } from './reports';
import { sendRequest } from './requests';
import { proRoute } from './routes';
import { TODAY, conflictFor, customerVisits, dispatchToday, getVisit, reassign, routeFor, startRoute, upcomingVisits, visitsOnDay } from './schedule';
import { signIn } from './session';
import { STAFF, canPerform, inviteStaff, staffStore } from './staff';
import { eventsFor } from './timeline';
import { DEFAULT_PLAN_TOTAL, quotePlan, DEFAULT_PLAN } from '../pricing';

beforeEach(() => resetDemo());

describe('schedule is the single source for every role', () => {
  it('Pro A-07 route today is four scooping stops and Groomer G-02 has the groom, in time order', () => {
    expect(proRoute('pro-a07').map((s) => s.id)).toEqual(['s1', 's2', 's4', 's5']);
    expect(proRoute('groomer-g02').map((s) => s.id)).toEqual(['s3']);
    expect(dispatchToday().length).toBe(visitsOnDay([...(require('./schedule').scheduleStore.get().visits)], TODAY).length);
  });
  it('every visit belongs to a known household, Pro and a service that Pro can perform', () => {
    const keys = DIRECTORY.map((d) => d.key);
    for (const v of require('./schedule').scheduleStore.get().visits) {
      expect(keys).toContain(v.household);
      expect(STAFF.some((s) => s.id === v.proId)).toBe(true);
      expect(canPerform(v.proId, v.service)).toBe(true);
    }
  });
  it('reassigning moves the visit between Pro routes and sends the customer ONE notification', () => {
    expect(routeFor('pro-a07').some((v) => v.id === 's2')).toBe(true);
    const before = notifsFor('rivera').length;
    expect(reassign('u1', { proId: 'pro-c11' })).toEqual({ ok: true });
    expect(routeFor('pro-c11', shiftV({ m: 11, d: 30 })).some((v) => v.id === 'u1')).toBe(true);
    expect(routeFor('pro-a07', shiftV({ m: 11, d: 30 })).some((v) => v.id === 'u1')).toBe(false);
    expect(notifsFor('rivera').length).toBe(before + 1);
    expect(notifsFor('rivera')[0].body).toContain('Pro A-07 to Pro C-11');
    reassign('u1', { proId: 'pro-c11' }); // no change: no second notification
    expect(notifsFor('rivera').length).toBe(before + 1);
  });
  it('moving a visit to another day changes what the customer sees and notifies once', async () => {
    reassign('u1', { date: shiftV({ m: 12, d: 2 }) });
    signIn('maya');
    const up = await api.getUpcomingVisits();
    expect(up.find((v) => v.id === 'v1')!.when).toContain(shiftText('Wed, Dec 2'));
    expect(notifsFor('rivera')[0].title).toBe('Your visit time changed');
    expect(eventsFor('rivera')[0].text).toContain(shiftText('moved from Mon, Nov 30 to Wed, Dec 2'));
  });
  it('blocks a reassignment when the Pro cannot perform the service (conflict)', () => {
    const r = reassign('u1', { proId: 'pro-b02' }); // B-02 does not do yard care
    expect(r.ok).toBe(false);
    expect(r.conflict).toContain('Pro B-02 can’t perform yard waste removal');
    expect(getVisit('u1')!.proId).toBe('pro-a07');
    expect(conflictFor(getVisit('s3')!, 'groomer-g02')).toBeNull();
    expect(conflictFor(getVisit('s3')!, 'pro-b02')).toContain('can’t perform grooming');
  });
  it('a reassigned visit shows up on the new Pro’s route for the Pro app', async () => {
    reassign('lp1', { proId: 'pro-a07' });
    signIn('pro-a07');
    const route = await api.getRoute();
    expect(route.stops.some((s) => s.id === 'lp1')).toBe(true);
    expect(route.stops.length).toBe(5);
  });
  it('start route marks today’s remaining visits "soon"', () => {
    const started = startRoute('pro-a07');
    expect(started.map((v) => v.id)).toEqual(['s1', 's2', 's4', 's5']);
    expect(getVisit('s3')!.status).toBe('scheduled');
    expect(startRoute('groomer-g02').map((v) => v.id)).toEqual(['s3']);
    expect(getVisit('s3')!.status).toBe('soon');
    expect(getVisit('s1')!.status).toBe('soon');
  });
  it('customers see today, upcoming and past visits from the same schedule', () => {
    const v = customerVisits('rivera');
    expect(v.today.map((x) => x.id)).toEqual(['s2', 'vv1', 'ts2']);
    expect(v.upcoming.map((x) => x.upcomingId)).toEqual(['v1', 'v2', 'v3', 'v4', 'v5']);
    expect(v.past.length).toBe(4);
    expect(upcomingVisits('lee').map((x) => x.id)).toEqual(['l1', 'l2', 'l3']);
  });
  it('storm mode edits the schedule, restores on off, and spares farewell households', () => {
    setFarewell('pepper', true);
    setStorm(true);
    expect(getVisit('u1')!.note).toBe('moved for storm');
    expect(getVisit('l1')!.note).toBeUndefined();
    setStorm(false);
    expect(getVisit('u1')!.date).toEqual(shiftV({ m: 11, d: 30 }));
    expect(getVisit('u1')!.note).toBeUndefined();
  });
});

describe('coverage, pricing draft, farewell case, notes, requests, reports', () => {
  it('adds a waitlist ZIP to coverage and the welcome check follows', async () => {
    expect(isCovered('78745')).toBe(false);
    expect((await api.checkCoverage('78745')).covered).toBe(false);
    expect(waitlistRows().map((r) => r.zip)).toContain('78745');
    expect(addToCoverage('78745')).toBe(true);
    expect(addToCoverage('78745')).toBe(false);
    expect(coverageCity('78745')).toBe('Austin, TX');
    expect((await api.checkCoverage('78745')).covered).toBe(true);
    expect(availabilityLabel('78745')).toBe('Available in 78745 · demo');
    expect(waitlistRows().map((r) => r.zip)).not.toContain('78745');
    expect(addToCoverage('00000')).toBe(false);
  });
  it('a price draft never changes what customers are charged', () => {
    const p = { ...currentPrices(), yard1: 99, groom: 80 };
    const d = saveDraft('Jan 15', p)!;
    expect(d.version).toBe(1);
    expect(draftChanges(d).map((c) => c.key)).toEqual(['yard1', 'groom']);
    expect(draftStore.get().draft).not.toBeNull();
    expect(quotePlan(DEFAULT_PLAN).total).toBe(DEFAULT_PLAN_TOTAL);
    expect(currentPrices().yard1).toBe(79);
  });
  it('ticking farewell steps updates the case and the timeline', () => {
    expect(progress(caseFor('pepper')!)).toBe(1);
    setStep('case-pepper', 'visit', true);
    expect(caseFor('pepper')!.done.visit).toBe(true);
    expect(progress(caseFor('pepper')!)).toBe(2);
    expect(eventsFor('lee')[0].text).toContain('independent vet');
    setStep('case-pepper', 'visit', false);
    expect(progress(caseFor('pepper')!)).toBe(1);
    expect(CASE_STEPS).toHaveLength(6);
    expect(openCase('rivera', 'milo', 'Milo').done.assigned).toBe(true);
  });
  it('internal notes stay per household and are logged', () => {
    expect(addCareNote('lee', '  ', 'Care Coordinator')).toBeNull();
    addCareNote('lee', 'Prefers calls in the morning.', 'Care Coordinator');
    expect(notesFor('lee')[0].text).toContain('morning');
    expect(notesFor('rivera').length).toBe(1);
  });
  it('a member request reaches the owner as one notification', () => {
    sendRequest('rivera', 'Alex Rivera', 'Change the plan');
    expect(notifsFor('rivera')[0].title).toBe('Alex Rivera sent you a request');
    expect(eventsFor('rivera')[0].kind).toBe('request');
  });
  it('reports are computed and cover the schedule', () => {
    const r = reportFigures();
    expect(r.visitsThisWeek).toBeGreaterThan(10);
    expect(r.completionRate).toBe(Math.round((r.todayDone / r.todayTotal) * 100));
    expect(r.lessonsTotal).toBe(31);
    expect(r.issuesByType.length).toBeGreaterThan(0);
  });
  it('one demo scale: the dashboard, Reports, Schedule and Customers agree', async () => {
    const k = Object.fromEntries(dashboardKpis().map((x) => [x.label, x]));
    const r = reportFigures();
    expect(k['Visits today'].value).toBe(String(r.todayTotal));
    expect(k['Visits today'].value).toBe(String(dispatchToday().length));
    expect(k['Visits today'].note).toBe(`${r.todayDone} completed so far`);
    expect(k['Lessons finished this week'].value).toBe(String(r.lessonsTotal));
    expect(k['Lessons finished this week'].note).toBe(`across ${DIRECTORY.length} households`);
    expect(Number(k['Visits today'].value)).toBeLessThan(15); // no invented 42
    completeStop('s1');
    const after = reportFigures();
    expect(after.todayDone).toBeGreaterThan(r.todayDone);
    expect(after.completionRate).toBeGreaterThan(0);
    expect(dashboardKpis()[0].note).toBe(`${after.todayDone} completed so far`);
  });
  it('staff invites end on "Invite sent · demo"', () => {
    expect(inviteStaff('new@example.com', 'Care Pro').note).toBe('Invite sent · demo');
    expect(staffStore.get().invites).toHaveLength(1);
  });
});
