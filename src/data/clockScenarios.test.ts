import { api } from './api';
import { setFarewell } from './appState';
import { chatStore, threadOf } from './chatStore';
import { clockStore } from './clockStore';
import { CLOCK_STEPS, advanceClock, advanceTo, clockInfo, stepIndex } from './demoClock';
import { resetDemo } from './demoMode';
import { notifsFor } from './moments';
import { daySummary } from './proOps';
import { getVisit, dispatchToday } from './schedule';
import { SCENARIOS, applyStep, scenarioById } from './scenarios';
import { eventsFor } from './timeline';
import { entriesFor } from './wellness';
import { signIn } from './session';

beforeEach(() => resetDemo());

describe('demo clock', () => {
  it('starts at 8:30 AM with everything scheduled', () => {
    expect(clockInfo().time).toBe('8:30 AM');
    expect(getVisit('s2')!.status).toBe('scheduled');
    expect(dispatchToday().every((d) => d.kind === 'sched')).toBe(true);
    expect(notifsFor('rivera').some((n) => n.id === 'n1')).toBe(false); // the 10:22 "on the way" has not happened yet
    expect(notifsFor('rivera').some((n) => n.id === 'n3')).toBe(true); // 8:00 lesson reminder has
  });
  it('advances every role through the day', async () => {
    advanceClock(); // 9:00
    expect(clockInfo().time).toBe('9:00 AM');
    expect(getVisit('s3')!.status).toBe('soon');
    advanceTo(stepIndex('onway') + 1);
    expect(getVisit('s2')!.status).toBe('onway');
    expect(notifsFor('rivera').some((n) => n.id === 'n1')).toBe(true);
    advanceTo(stepIndex('done') + 1);
    signIn('maya');
    expect((await api.getHomeFeed('bella')).cards.some((c) => c.tag === 'Completed')).toBe(true);
    expect(notifsFor('rivera').some((n) => n.id === 'mv-v_001')).toBe(true);
    advanceTo(CLOCK_STEPS.length);
    expect(clockInfo().finished).toBe(true);
    expect(clockStore.get().minutes).toBe(18 * 60);
    expect(advanceClock()).toBeNull();
    const d = daySummary('pro-a07');
    expect(d.done).toBe(d.total);
    expect(d.thanks).toBe(1);
    expect(d.issues).toBe(1);
  });
  it('stamps notifications and timeline with demo time', () => {
    advanceTo(stepIndex('arrived') + 1);
    expect(notifsFor('rivera').find((n) => n.id === 'clk-arrived')!.time).toBe('10:31 AM');
    expect(eventsFor('rivera').some((e) => e.at.includes('9:00 AM'))).toBe(true);
  });
});

describe('scenarios', () => {
  const run = (id: string) => { const sc = scenarioById(id)!; sc.start?.(); sc.steps.forEach((_, i) => applyStep(id, i)); };
  it('has four scenarios of five steps, each on an account allowed to open its route', () => {
    expect(SCENARIOS.map((s) => s.id)).toEqual(['first-visit', 'storm-day', 'senior-care', 'vaccine-day']);
    for (const s of SCENARIOS) expect(s.steps).toHaveLength(5);
  });
  it('Bella’s first visit: Ops assigns, the Pro completes, Maya sees the report', () => {
    run('first-visit');
    expect(getVisit('s2')).toMatchObject({ proId: 'pro-a07', status: 'done' });
    const titles = notifsFor('rivera').map((n) => n.title);
    expect(titles).toContain('Your Care Pro changed');
    expect(titles).toContain('Bella’s yard visit is complete');
  });
  it('Storm day: Maya gets one message, the farewell household none', () => {
    run('storm-day');
    expect(notifsFor('rivera').filter((n) => n.id === 'storm-rivera')).toHaveLength(1);
    expect(notifsFor('lee').some((n) => n.id === 'storm-lee')).toBe(false);
    expect(getVisit('l1')!.note).toBeUndefined();
    setFarewell('pepper', false);
  });
  it('A senior dog’s care: check-in, coordinator sees it, gentle reply', () => {
    run('senior-care');
    expect(entriesFor('pepper')).toHaveLength(1);
    expect(eventsFor('lee').some((e) => e.kind === 'wellness')).toBe(true);
    expect(threadOf('lee').at(-1)).toMatchObject({ from: 'cc' });
    expect(chatStore.get().unread.lee).toBeGreaterThan(1);
  });
});
