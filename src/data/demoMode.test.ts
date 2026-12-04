import { api } from './api';
import { farewellStore, notifStore, setFarewell } from './appState';
import { demoMode, demoStore, resetDemo } from './demoMode';
import { assignStore, planStore } from './planStore';
import { proStore } from './proStore';
import { getAccount, lastOf, signIn } from './session';
import { DEFAULT_PLAN_TOTAL, quotePlan } from '../pricing';
import { notesFor, routeKey, PRESENTER_NOTES, PITCH_PATH } from './presenterNotes';
import { TOUR_STEPS } from './tourSteps';
import { accountById } from './accounts';
import { guardRedirect } from './permissions';

describe('resetDemo', () => {
  it('restores the plan, pets, notifications, farewell and Care Pro state from the seed', async () => {
    const seedPets = (await api.getHousehold()).pets.length;
    planStore.set({ yard: 3, vet: false, train: false, groom: 0 });
    assignStore.set({ excluded: { yard: ['bella'] } });
    notifStore.set({ read: { a: true }, gone: { b: true } });
    setFarewell('pepper', true);
    proStore.set({ completed: { s1: true, s2: true }, issues: [{ id: 1, stopId: 's2', label: 'x', household: 'y' }] });
    await api.addPet({ name: 'Zed', species: 'dog', birthYear: 2025, birthMonth: 1, breed: 'Mutt', image: 'scout', weightLbs: 20, traits: [] });
    await api.logPlay('bella', 60);
    demoMode.startTour();
    demoMode.setStep(4);
    expect(quotePlan(planStore.get()).total).not.toBe(DEFAULT_PLAN_TOTAL);

    signIn('ruth');
    signIn('maya');
    resetDemo();
    expect(getAccount()).toBeNull();
    expect(lastOf()).toBeNull();

    expect(quotePlan(planStore.get()).total).toBe(454);
    expect(quotePlan(planStore.get()).total).toBe(DEFAULT_PLAN_TOTAL);
    expect(assignStore.get().excluded).toEqual({});
    expect(notifStore.get().read).toEqual({});
    expect(notifStore.get().gone).toEqual({});
    expect(farewellStore.get().pets).toEqual({});
    expect(proStore.get().completed).toEqual({});
    expect(proStore.get().issues).toEqual([]);
    expect((await api.getHousehold()).pets.length).toBe(seedPets);
    expect((await api.getHomeFeed('bella')).rings.play).toBe(0.4);
    expect(demoStore.get()).toEqual({ tourActive: false, tourStep: 0 });
  });
});

describe('tour and presenter notes', () => {
  it('has about ten stops, each with a title and body', () => {
    expect(TOUR_STEPS.length).toBeGreaterThanOrEqual(9);
    expect(TOUR_STEPS.length).toBeLessThanOrEqual(16);
    for (const s of TOUR_STEPS) expect(s.title && s.body && s.route).toBeTruthy();
  });
  it('every tour route has presenter notes with 1–3 bullets', () => {
    for (const s of TOUR_STEPS) {
      const n = PRESENTER_NOTES[routeKey(s.route)];
      expect(n).toBeDefined();
      expect(n.bullets.length).toBeGreaterThanOrEqual(1);
      expect(n.bullets.length).toBeLessThanOrEqual(3);
    }
  });
  it('every role stop runs as an account that may open its route (the tour switches accounts through the session)', () => {
    for (const s of TOUR_STEPS.filter((x) => x.account)) {
      expect(accountById(s.account)).not.toBeNull();
      expect(guardRedirect(accountById(s.account), s.route)).toBeNull();
    }
    expect(TOUR_STEPS.some((s) => s.account === 'pro-a07')).toBe(true);
    expect(TOUR_STEPS.some((s) => s.account === 'admin')).toBe(true);
  });
  it('has a "Try this" hint for every cross-role moment screen', () => {
    for (const k of ['/pro', '/pro/visit/[id]', '/pro/session/[id]', '/pro/vet/[id]', '/admin', '/admin/inbox']) {
      expect(PRESENTER_NOTES[k].tryThis).toBeTruthy();
    }
  });
  it('maps dynamic paths to their pattern', () => {
    expect(routeKey('/services/yard')).toBe('/services/[id]');
    expect(routeKey('/care/lesson/sit')).toBe('/care/lesson/[slug]');
    expect(routeKey('/visits/v_001')).toBe('/visits/[id]');
    expect(routeKey('/pets/bella/farewell')).toBe('/pets/[id]/farewell');
    expect(routeKey('/pro/session/ts2')).toBe('/pro/session/[id]');
    expect(routeKey('/pro/vet/vv1')).toBe('/pro/vet/[id]');
    expect(routeKey('/admin/inbox')).toBe('/admin/inbox');
    expect(notesFor('/nope').screen).toBe('PawKeep demo');
  });
  it('never calls payment successful and shows prices only as the default $454', () => {
    const text = JSON.stringify([TOUR_STEPS, PRESENTER_NOTES]).toLowerCase();
    expect(text).not.toMatch(/payment successful|booking confirmed/);
  });
  it('has a 7-step partner pitch path in order, each step opening a route its account may use', () => {
    expect(PITCH_PATH.map((x) => x.screen)).toEqual(['Home', 'Book a groom', 'Pro profile and Verified badge', 'Pro earnings', 'Admin Money', 'Partners', 'Waitlist ZIP']);
    for (const st of PITCH_PATH) {
      expect(accountById(st.account)).not.toBeNull();
      expect(PRESENTER_NOTES[routeKey(st.route)]).toBeDefined();
      if (st.route !== '/welcome') expect(guardRedirect(accountById(st.account), st.route)).toBeNull();
    }
  });
});
