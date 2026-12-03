import { shiftText, shiftV } from './today';
import { api } from './api';
import { resetDemo } from './demoMode';
import { notifsFor } from './moments';
import { MILESTONES, WEIGHT_HISTORY } from './petFacts';
import { sendRequest } from './requests';
import { customerVisits, pendingOf, requestChange, scheduleStore } from './schedule';
import { signIn } from './session';
import { eventsFor } from './timeline';
import { QUESTIONS, QId, entriesFor, submitCheckin } from './wellness';
import { completeStop } from './moments';

beforeEach(() => resetDemo());

describe('visit changes are requests, never confirmed', () => {
  it('a reschedule or skip stays pending and is logged for the care team', () => {
    expect(requestChange('u1', 'reschedule', shiftText('Tue, Dec 1, morning'), 'Maya Rivera')).toBe(true);
    expect(pendingOf('u1')!.label).toBe(`Move to ${shiftText('Tue, Dec 1, morning')} · pending confirmation`);
    expect(requestChange('u2', 'skip', '', 'Maya Rivera')).toBe(true);
    expect(pendingOf('u2')!.label).toContain('pending confirmation');
    expect(scheduleStore.get().visits.find((v) => v.id === 'u1')!.date).toEqual(shiftV({ m: 11, d: 30 })); // not moved
    expect(eventsFor('rivera')[1].text).toContain('pending confirmation');
  });
  it('cannot change a finished visit', () => {
    expect(requestChange('p1', 'skip', '', 'Maya')).toBe(false);
  });
});

describe('past visits open report cards from the schedule', () => {
  it('builds a report card for a finished visit and none for an open one', async () => {
    const v = await api.getVisit('pv_p1');
    expect(v!.report.title).toBe('Bella’s grooming at home report');
    expect(v!.initialStage).toBe(4);
    expect(await api.getVisit('pv_u1')).toBeNull();
  });
  it('a Pro completing a visit moves it from today to past in the customer list', () => {
    expect(customerVisits('rivera').today.some((v) => v.id === 's2')).toBe(true);
    completeStop('s2');
    expect(customerVisits('rivera').today.find((v) => v.id === 's2')!.status).toBe('done');
  });
});

describe('a member’s request reaches the owner', () => {
  it('creates one notification for Maya and a timeline line', () => {
    sendRequest('rivera', 'Alex Rivera', 'change the plan');
    expect(notifsFor('rivera')[0].title).toBe('Alex Rivera sent you a request');
    expect(eventsFor('rivera')[0].text).toBe('Asked Maya to: change the plan.');
  });
});

describe('Pepper’s weekly check-in', () => {
  const calm = Object.fromEntries(QUESTIONS.map((q) => [q.id, 0])) as Record<QId, number>;
  it('lands on the timeline and for the coordinator, without advice or alarm', () => {
    signIn('ruth');
    const e = submitCheckin('lee', 'pepper', 'Pepper', calm);
    expect(e.flagged).toBe(false);
    expect(entriesFor('pepper')).toHaveLength(1);
    expect(eventsFor('lee')[0]).toMatchObject({ kind: 'wellness', petId: 'pepper' });
    expect(eventsFor('lee')[0].text).toContain('moving around: moving easily');
    expect(notifsFor('lee').some((n) => n.title === 'Thanks for the check-in')).toBe(false);
  });
  it('flags a gentle call (not a diagnosis) when an answer is the last option', () => {
    const e = submitCheckin('lee', 'pepper', 'Pepper', { ...calm, mobility: 2 });
    expect(e.flagged).toBe(true);
    expect(eventsFor('lee')[0].text).toContain('Flagged for a gentle call');
    expect(notifsFor('lee')[0].body).toContain('not medical advice');
  });
});

describe('pet facts', () => {
  it('has weight history and a milestone for every demo pet, and Bella ends at her profile weight', () => {
    for (const id of ['bella', 'milo', 'pepper']) {
      expect(WEIGHT_HISTORY[id].length).toBeGreaterThanOrEqual(4);
      expect(MILESTONES[id].title).toBeTruthy();
    }
    expect(WEIGHT_HISTORY.bella.at(-1)!.lbs).toBe(48);
    expect(WEIGHT_HISTORY.pepper.at(-1)!.lbs).toBe(24);
  });
});
