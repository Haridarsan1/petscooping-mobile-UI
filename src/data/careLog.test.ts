import { addEntry, deleteEntry, duplicateOf, editEntry, entriesOf, entryById, logHomeWeight, logMedicine, medEntryToday, restoreEntry, resetCareLog, routineOf, setRoutine, todayItems, usePatterns, patternsOf, householdMembers, weightPoints, entryText } from './careLog';
import { entrySource } from './careCore';
import { doseGivenToday, medsOf, resetRecords } from './petRecords';
import { eventsForPet, resetTimeline } from './timeline';
import { questStore, resetQuests } from './quests';
import { clockStore } from './clockStore';
import { signIn } from './session';
import { resetDemo } from './demoMode';
import { can, guardRedirect } from './permissions';
import { accountById } from './accounts';

void usePatterns;
beforeEach(() => { resetCareLog(); resetRecords(); resetTimeline(); resetQuests(); clockStore.set({ minutes: 8 * 60 + 30, step: 0 }); signIn('maya'); });

describe('logging', () => {
  it('stamps who and when, defaulting to the signed-in person and the demo clock', () => {
    const e = addEntry({ petId: 'bella', kind: 'feed', detail: { eaten: 'all' } });
    expect(e.by).toBe('Maya');
    expect(e.at).toBe(8 * 60 + 30);
    expect(entrySource(e)).toBe('Logged by Maya · 8:30 AM');
  });
  it('can be logged for someone else at another time', () => {
    const e = addEntry({ petId: 'bella', kind: 'water', by: 'Alex', at: 7 * 60 + 5, detail: { drinking: 'more' } });
    expect(entrySource(e)).toBe('Logged by Alex · 7:05 AM');
  });
  it('answers the nearest free routine slot, or an explicit one', () => {
    const e = addEntry({ petId: 'bella', kind: 'feed', at: 12 * 60 + 40, detail: { eaten: 'some' } });
    expect(e.slot).toBe('feed@12:30');
    expect(addEntry({ petId: 'bella', kind: 'feed', slot: 'feed@18:00', detail: { eaten: 'all' } }).slot).toBe('feed@18:00');
    expect(addEntry({ petId: 'bella', kind: 'feed', detail: {} }).slot).toBeUndefined();
  });
  it('lands on the household timeline with the person who logged it', () => {
    addEntry({ petId: 'bella', kind: 'walk', by: 'Alex', detail: { minutes: 20 } });
    expect(eventsForPet('bella')[0]).toMatchObject({ actor: 'Alex', text: 'Bella: 20 min walk.' });
  });
  it('nothing completes itself: reading the day logs nothing', () => {
    const before = entriesOf('bella').length;
    todayItems('bella', 23 * 60);
    expect(entriesOf('bella')).toHaveLength(before);
  });
});

describe('double-feed warning', () => {
  it('finds Alex’s 7:42 breakfast when logging another one near it', () => {
    const dup = duplicateOf('bella', 'feed', 8 * 60 + 30);
    expect(dup?.by).toBe('Alex');
    expect(dup && `Already fed at ${entrySource(dup).split('· ')[1]} by ${dup.by}. Log another?`).toBe('Already fed at 7:42 AM by Alex. Log another?');
  });
  it('no warning for the next meal window, and logging another is still allowed', () => {
    expect(duplicateOf('bella', 'feed', 12 * 60 + 30)).toBeUndefined();
    expect(() => addEntry({ petId: 'bella', kind: 'feed', at: 8 * 60 + 30, detail: { eaten: 'some' } })).not.toThrow();
  });
});

describe('edit, delete and undo', () => {
  it('an edit changes the value and keeps the history', () => {
    const e = addEntry({ petId: 'bella', kind: 'feed', at: 7 * 60, detail: { eaten: 'some' } });
    const edited = editEntry(e.id, { at: 7 * 60 + 15, detail: { eaten: 'all' } }, 'Alex')!;
    expect(edited.at).toBe(7 * 60 + 15);
    expect(edited.detail.eaten).toBe('all');
    expect(edited.history.map((h) => h.what)).toEqual(['Logged', 'Time 7:00 AM to 7:15 AM', 'Changed eaten']);
    expect(edited.history[1].by).toBe('Alex');
    expect(entrySource(edited)).toContain('edited by Alex');
  });
  it('an edit that changes nothing adds no history', () => {
    const e = addEntry({ petId: 'bella', kind: 'water' });
    expect(editEntry(e.id, { at: e.at })!.history).toHaveLength(1);
  });
  it('delete removes it from the day; undo brings it back with both steps in the history', () => {
    const e = addEntry({ petId: 'bella', kind: 'feed', slot: 'feed@18:00', at: 18 * 60, detail: { eaten: 'all' } });
    expect(todayItems('bella').find((i) => i.id === 'feed@18:00')?.status).toBe('done');
    deleteEntry(e.id, 'Maya');
    expect(todayItems('bella').find((i) => i.id === 'feed@18:00')?.status).toBe('not-logged');
    expect(entryById(e.id)?.deleted).toBe(true);
    restoreEntry(e.id, 'Maya');
    expect(todayItems('bella').find((i) => i.id === 'feed@18:00')?.status).toBe('done');
    expect(entryById(e.id)!.history.map((h) => h.what)).toEqual(['Logged', 'Deleted', 'Restored']);
  });
  it('deleting twice or restoring a live entry does nothing', () => {
    const e = addEntry({ petId: 'bella', kind: 'water' });
    expect(restoreEntry(e.id)).toBeUndefined();
    deleteEntry(e.id);
    expect(deleteEntry(e.id)).toBeUndefined();
  });
  it('editing a deleted entry is refused', () => {
    const e = addEntry({ petId: 'bella', kind: 'water' });
    deleteEntry(e.id);
    expect(editEntry(e.id, { at: 1 })).toBeUndefined();
  });
});

describe('medicine comes only from the vet record', () => {
  it('logs a given dose with who and when, in the vet record too, once a day', () => {
    signIn('ruth');
    const e = logMedicine('m-pepper-joint', 'pepper', { at: 8 * 60 });
    expect(e?.by).toBe('Ruth');
    expect(doseGivenToday(medsOf('pepper')[0])).toBe(true);
    expect(logMedicine('m-pepper-joint', 'pepper')).toBeUndefined();
    expect(todayItems('pepper').find((i) => i.id === 'med:m-pepper-joint')?.status).toBe('done');
  });
  it('missed is recorded as missed and does not mark the vet dose given', () => {
    const e = logMedicine('m-pepper-joint', 'pepper', { status: 'skipped', by: 'Ruth' });
    expect(e?.status).toBe('skipped');
    expect(doseGivenToday(medsOf('pepper')[0])).toBe(false);
    expect(todayItems('pepper').find((i) => i.id === 'med:m-pepper-joint')?.status).toBe('skipped');
  });
  it('deleting a given dose takes the dose back, and undo gives it back', () => {
    const e = logMedicine('m-pepper-joint', 'pepper')!;
    deleteEntry(e.id);
    expect(doseGivenToday(medsOf('pepper')[0])).toBe(false);
    expect(medEntryToday('pepper', 'm-pepper-joint')).toBeUndefined();
    restoreEntry(e.id);
    expect(doseGivenToday(medsOf('pepper')[0])).toBe(true);
  });
  it('refuses a medicine the vet did not prescribe', () => {
    expect(logMedicine('m-nope', 'bella')).toBeUndefined();
  });
  it('a medicine quest only moves on a real given dose', () => {
    logMedicine('m-pepper-joint', 'pepper', { status: 'skipped' });
    expect(questStore.get().progress.medicine ?? 0).toBe(0);
  });
});

describe('routine settings', () => {
  it('records who set it and when, and keeps the earlier version in the history', () => {
    const before = routineOf('bella')!;
    expect(before.setBy).toBe('Maya');
    const next = setRoutine('bella', { feed: { food: 'Puppy kibble', amount: 1, unit: 'cups', times: ['08:00'] } }, 'Maya');
    expect(next.history).toHaveLength(before.history.length + 1);
    expect(routineOf('bella')?.feed?.times).toEqual(['08:00']);
    expect(todayItems('bella').filter((i) => i.kind === 'feed').map((i) => i.id)).toEqual(['feed@08:00']);
  });
  it('a pet with no setup has no routine, and a reset restores the seed', () => {
    expect(routineOf('nobody')).toBeUndefined();
    setRoutine('bella', {}, 'Maya');
    resetDemo();
    expect(routineOf('bella')?.feed?.times).toHaveLength(3);
  });
});

describe('patterns for the care team', () => {
  it('two "none" meals in a row from the owner’s own logs give a care-team message, not a diagnosis', () => {
    addEntry({ petId: 'milo', kind: 'feed', slot: 'feed@18:00', at: 18 * 60, detail: { eaten: 'none' } });
    addEntry({ petId: 'milo', kind: 'feed', day: '2026-11-28', slot: 'feed@07:00', at: 7 * 60, detail: { eaten: 'none' } });
    const p = patternsOf('milo');
    expect(p.map((x) => x.id)).toContain('two-none');
    expect(p.map((x) => x.text).join(' ')).not.toMatch(/sick|ill|disease|diagnos|because/i);
  });
  it('the seed shows Pepper’s drinking pattern for the care team and nothing for Bella', () => {
    expect(patternsOf('pepper').map((x) => x.id)).toEqual(['drink-more']);
    expect(patternsOf('bella')).toEqual([]);
  });
});

describe('weight and members', () => {
  it('home weights carry who entered them; vet weights read "From your vet"', () => {
    logHomeWeight('bella', 13.4, 'Alex');
    const pts = weightPoints('bella');
    expect(pts[pts.length - 1]).toMatchObject({ lbs: 13.4, source: 'Logged by Alex' });
    expect(pts[0].source).toBe('From your vet');
    expect(logHomeWeight('bella', 0)).toBe(false);
  });
  it('household members are the accounts in that household', () => {
    expect(householdMembers('rivera')).toEqual(['Maya', 'Alex']);
    expect(householdMembers('lee')).toEqual(['Ruth']);
  });
  it('entry text never claims a mood or health', () => {
    const t = [addEntry({ petId: 'bella', kind: 'feed', detail: { eaten: 'all' } }), addEntry({ petId: 'bella', kind: 'water', detail: { drinking: 'more' } })].map(entryText).join(' ');
    expect(t).not.toMatch(/happy|healthy|hungry|sick/i);
  });
});

describe('who may do what', () => {
  it('everyone in the household can log; only the owner changes the routine', () => {
    const maya = accountById('maya'); const alex = accountById('alex');
    expect(can(alex, 'care.log')).toBe(true);
    expect(can(alex, 'routine.edit')).toBe(false);
    expect(can(maya, 'routine.edit')).toBe(true);
    expect(guardRedirect(alex, '/pets/bella/routine')).toBe('/');
    expect(guardRedirect(maya, '/pets/bella/routine')).toBeNull();
  });
});
