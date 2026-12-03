import { addDays, dayItems, DEFAULT_GRACE, Entry, entrySource, findDuplicate, hasRoutine, itemSource, patternsFor, pickSlot, routineProgress, routineSource, slotsOf, slotStatus, vetSummary, Routine } from './careCore';

const R: Routine = { graceMin: 60, setBy: 'Maya', setAt: 0, history: [], feed: { food: 'Kibble', amount: 1, unit: 'cups', times: ['07:00', '18:00'] }, water: { times: ['07:00'] }, walk: { times: [] } };
let n = 0;
const e = (p: Partial<Entry> = {}): Entry => ({ id: `t${++n}`, petId: 'bella', kind: 'feed', day: '2026-11-27', at: 7 * 60 + 42, by: 'Alex', status: 'done', detail: { eaten: 'all' }, history: [{ at: 0, by: 'Alex', what: 'Logged' }], ...p });

describe('slots and statuses', () => {
  it('slots exist only because the owner set them, earliest first; a walk with no times has no clock', () => {
    expect(slotsOf(R).map((s) => s.id)).toEqual(['feed@07:00', 'feed@18:00', 'water@07:00', 'walk@any']);
    expect(slotsOf(undefined)).toEqual([]);
    expect(slotsOf({ graceMin: 60, setBy: 'Maya', setAt: 0, history: [] })).toEqual([]);
  });
  it('an empty routine is not a routine', () => {
    expect(hasRoutine(undefined)).toBe(false);
    expect(hasRoutine({ graceMin: 60, setBy: 'Maya', setAt: 0, history: [] })).toBe(false);
    expect(hasRoutine(R)).toBe(true);
  });
  const slot = slotsOf(R)[0];
  it('not logged until something is logged, and the clock alone never completes it', () => {
    expect(slotStatus(slot, [], 6 * 60, 60).status).toBe('not-logged');
    expect(slotStatus(slot, [], 7 * 60 + 30, 60).status).toBe('not-logged');
  });
  it('late only after the owner window passes, and still not done', () => {
    const s = slotStatus(slot, [], 8 * 60 + 1, 60);
    expect(s.status).toBe('late');
    expect(s.entry).toBeUndefined();
  });
  it('past days with nothing logged stay "not logged", never invented', () => {
    expect(slotStatus(slot, [], null, 60).status).toBe('not-logged');
  });
  it('logged inside the window is done; after it is late but has an entry; skipped is skipped', () => {
    expect(slotStatus(slot, [e({ slot: slot.id, at: 7 * 60 + 42 })], 9 * 60, 60).status).toBe('done');
    const late = slotStatus(slot, [e({ slot: slot.id, at: 8 * 60 + 20 })], 9 * 60, 60);
    expect(late.status).toBe('late');
    expect(late.entry).toBeDefined();
    expect(slotStatus(slot, [e({ slot: slot.id, status: 'skipped', reason: 'Rain' })], 9 * 60, 60).status).toBe('skipped');
  });
  it('a deleted entry does not count', () => {
    expect(slotStatus(slot, [e({ slot: slot.id, deleted: true })], 7 * 60, 60).status).toBe('not-logged');
  });
  it('a slot with no clock time can never be late', () => {
    expect(slotStatus({ id: 'walk@any', kind: 'walk', minutes: null }, [], 23 * 60, 60).status).toBe('not-logged');
  });
  it('picks the nearest free slot, and none when all are taken', () => {
    expect(pickSlot(R, 'feed', [], 17 * 60)).toBe('feed@18:00');
    expect(pickSlot(R, 'feed', [e({ slot: 'feed@18:00' })], 17 * 60)).toBe('feed@07:00');
    expect(pickSlot(R, 'feed', [e({ slot: 'feed@18:00' }), e({ slot: 'feed@07:00' })], 12 * 60)).toBeUndefined();
    expect(pickSlot(undefined, 'feed', [], 7 * 60)).toBeUndefined();
  });
});

describe('double-feed warning', () => {
  it('finds a feeding already logged in the same window', () => {
    const fed = e({ slot: 'feed@07:00', at: 7 * 60 + 42 });
    expect(findDuplicate(R, [fed], 'feed', 8 * 60)?.by).toBe('Alex');
  });
  it('does not warn for the evening meal, a skipped log, or a deleted one', () => {
    expect(findDuplicate(R, [e({ slot: 'feed@07:00' })], 'feed', 18 * 60)).toBeUndefined();
    expect(findDuplicate(R, [e({ slot: 'feed@07:00', status: 'skipped' })], 'feed', 7 * 60 + 50)).toBeUndefined();
    expect(findDuplicate(R, [e({ slot: 'feed@07:00', deleted: true })], 'feed', 7 * 60 + 50)).toBeUndefined();
  });
  it('without a routine, warns for a feeding within the default window', () => {
    expect(findDuplicate(undefined, [e({ at: 7 * 60 })], 'feed', 7 * 60 + DEFAULT_GRACE)).toBeDefined();
    expect(findDuplicate(undefined, [e({ at: 7 * 60 })], 'feed', 9 * 60)).toBeUndefined();
  });
});

describe('routine counting', () => {
  const base = { petId: 'bella', day: '2026-11-27', routine: R, dueMeds: [], nowMin: 8 * 60 + 30 };
  it('counts only what the owner set up, and shows each state honestly', () => {
    const items = dayItems({ ...base, entries: [e({ slot: 'feed@07:00' })] });
    expect(items.map((i) => [i.id, i.status])).toEqual([['feed@07:00', 'done'], ['feed@18:00', 'not-logged'], ['water@07:00', 'late'], ['walk@any', 'not-logged']]);
    expect(routineProgress(items)).toEqual({ done: 1, total: 4, late: 1, skipped: 0, complete: false });
  });
  it('late-but-logged counts as logged; skipped and overdue do not', () => {
    const items = dayItems({ ...base, entries: [e({ slot: 'feed@07:00', at: 8 * 60 + 20 }), e({ slot: 'feed@18:00', status: 'skipped' })] });
    expect(routineProgress(items).done).toBe(1);
    expect(routineProgress(items).skipped).toBe(1);
  });
  it('no routine and no vet medicine: no items, so never "complete"', () => {
    const items = dayItems({ ...base, routine: undefined, entries: [] });
    expect(items).toEqual([]);
    expect(routineProgress(items)).toMatchObject({ done: 0, total: 0, complete: false });
  });
  it('medicine comes only from the vet list and is done only by an entry', () => {
    const none = dayItems({ ...base, routine: undefined, entries: [], dueMeds: [{ id: 'm1', name: 'Joint supplement' }] });
    expect(none).toHaveLength(1);
    expect(none[0]).toMatchObject({ kind: 'med', status: 'not-logged', vet: true });
    const given = dayItems({ ...base, routine: undefined, entries: [e({ kind: 'med', detail: { medId: 'm1' } })], dueMeds: [{ id: 'm1', name: 'Joint supplement' }] });
    expect(given[0].status).toBe('done');
    const missed = dayItems({ ...base, routine: undefined, entries: [e({ kind: 'med', status: 'skipped', reason: 'Missed', detail: { medId: 'm1' } })], dueMeds: [{ id: 'm1', name: 'Joint supplement' }] });
    expect(missed[0].status).toBe('skipped');
  });
  it('a grooming interval shows only on the day it is due or done', () => {
    const groom: Routine = { ...R, feed: undefined, water: undefined, walk: undefined, groom: { brush: 3 } };
    const brushed = (day: string) => e({ kind: 'groom', day, detail: { did: ['brush'] } });
    expect(dayItems({ ...base, routine: groom, entries: [] }).map((i) => i.status)).toEqual(['not-logged']);
    expect(dayItems({ ...base, routine: groom, entries: [brushed('2026-11-26')] })).toEqual([]);
    expect(dayItems({ ...base, routine: groom, entries: [brushed('2026-11-24')] })).toHaveLength(1);
    expect(dayItems({ ...base, routine: groom, entries: [brushed('2026-11-27')] })[0].status).toBe('done');
  });
});

describe('sources', () => {
  it('every value says who and when, or says it is not logged', () => {
    expect(entrySource(e({ at: 7 * 60 + 42 }))).toBe('Logged by Alex · 7:42 AM');
    expect(entrySource(e({ status: 'skipped' }))).toMatch(/^Skipped by Alex/);
    expect(itemSource({ id: 'x', kind: 'feed', minutes: 420, label: 'Meal', status: 'not-logged' })).toBe('Not logged yet');
    expect(itemSource({ id: 'x', kind: 'feed', minutes: 420, label: 'Meal', status: 'late' })).toMatch(/not logged/i);
  });
  it('edits show who edited', () => {
    const edited = e({ history: [{ at: 0, by: 'Alex', what: 'Logged' }, { at: 5, by: 'Maya', what: 'Time' }] });
    expect(entrySource(edited)).toContain('edited by Maya');
  });
  it('routine source: "Set by you" for the owner, the name for others, "Not set up" when missing', () => {
    expect(routineSource(R, 'Maya')).toBe('Set by you');
    expect(routineSource(R, 'Alex')).toBe('Set by Maya');
    expect(routineSource(undefined, 'Maya')).toBe('Not set up');
  });
});

describe('patterns from the owner’s own logs', () => {
  const meal = (eaten: 'all' | 'some' | 'none', day: string, at = 420) => e({ day, at, detail: { eaten } });
  it('two "none" meals in a row point to the care team, with no diagnosis', () => {
    const p = patternsFor([meal('all', '2026-11-26'), meal('none', '2026-11-26', 700), meal('none', '2026-11-27')], 'Bella');
    expect(p).toHaveLength(1);
    expect(p[0].text).toBe('Bella ate none of the last 2 meals you logged.');
    expect(p[0].text).not.toMatch(/sick|ill|disease|because|diagnos/i);
  });
  it('one "none", or a good meal after, shows nothing', () => {
    expect(patternsFor([meal('none', '2026-11-26'), meal('all', '2026-11-27')], 'Bella')).toEqual([]);
    expect(patternsFor([meal('none', '2026-11-27')], 'Bella')).toEqual([]);
  });
  it('drinking more two days in a row', () => {
    const w = (day: string, d: 'more' | 'less') => e({ kind: 'water', day, detail: { drinking: d } });
    expect(patternsFor([w('2026-11-25', 'more'), w('2026-11-26', 'more')], 'Pepper')[0].text).toContain('drinking more than usual');
    expect(patternsFor([w('2026-11-25', 'more'), w('2026-11-27', 'more')], 'Pepper')).toEqual([]);
    expect(patternsFor([w('2026-11-25', 'more'), w('2026-11-26', 'less')], 'Pepper')).toEqual([]);
  });
  it('deleted entries are ignored', () => {
    expect(patternsFor([meal('none', '2026-11-26'), { ...meal('none', '2026-11-27'), deleted: true }], 'Bella')).toEqual([]);
  });
});

describe('vet summary', () => {
  it('counts only what was logged in the range, names who logged it, and carries each source', () => {
    const entries = [
      e({ day: '2026-11-27' }), e({ day: '2026-11-26', by: 'Maya', detail: { eaten: 'none' } }), e({ day: '2026-10-01', by: 'Zed' }),
      e({ kind: 'walk', detail: { minutes: 20 } }),
    ];
    const s = vetSummary({ entries, petId: 'bella', petName: 'Bella', today: '2026-11-27', days: 14, weights: [{ on: '2026-11-20', lbs: 12, source: 'From your vet' }, { on: '2026-10-01', lbs: 9, source: 'From your vet' }] });
    expect(s.from).toBe(addDays('2026-11-27', -13));
    const meals = s.lines.find((l) => l.label === 'Meals');
    expect(meals?.value).toContain('2 logged');
    expect(meals?.source).toBe('Logged by Alex and Maya');
    expect(s.loggedBy).not.toContain('Zed');
    expect(s.lines.find((l) => l.label === 'Walks')?.value).toBe('1 walk, 20 min');
    expect(s.lines.filter((l) => l.label === 'Weight')).toHaveLength(1);
    expect(s.lines.find((l) => l.label === 'Potty')).toBeUndefined();
  });
});
