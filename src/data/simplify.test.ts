import { HOUSEHOLD_PETS } from './accounts';
import { entrySource } from './careCore';
import { resetCareLog, routineOf, todayItems } from './careLog';
import { clockStore } from './clockStore';
import { dueToday, nextVisitFor } from './homeData';
import { resetRecords } from './petRecords';
import { answerQuickLog, quickLogsFor } from './quickLog';
import { pickPet, resetSelectedPet, selectPet } from './selectedPet';
import { signIn } from './session';
import { resetTimeline } from './timeline';
import { TODAY_ISO, addIsoDays, dowOfIso, labelOfIso, localIso, shiftIso, shiftText, shiftV, daysFromToday, weekFromToday } from './today';

beforeEach(() => { resetCareLog(); resetRecords(); resetTimeline(); resetSelectedPet(); clockStore.set({ minutes: 8 * 60 + 30, step: 0 }); signIn('maya'); });

describe('the demo calendar uses the real date', () => {
  it('today is the device date, and shifting keeps the anchor world consistent', () => {
    expect(TODAY_ISO).toBe(localIso());
    expect(shiftIso('2026-11-27')).toBe(TODAY_ISO);
    expect(shiftV({ m: 11, d: 27 })).toEqual({ m: Number(TODAY_ISO.slice(5, 7)), d: Number(TODAY_ISO.slice(8, 10)) });
    expect(daysFromToday(shiftV({ m: 11, d: 30 }))).toBe(3);
  });
  it('recomputes the weekday that comes with a shifted date', () => {
    const out = shiftText('Fri, Nov 27');
    expect(out).toBe(labelOfIso(TODAY_ISO));
    expect(out.startsWith(dowOfIso(TODAY_ISO))).toBe(true);
    expect(shiftText('born Feb 2026')).toBe('born Feb 2026');
  });
  it('the demo week starts today and has seven days', () => {
    const w = weekFromToday();
    expect(w).toHaveLength(7);
    expect(addIsoDays(TODAY_ISO, 6).slice(8)).toBe(String(w[6].d).padStart(2, '0'));
  });
});

describe('the default routine is small', () => {
  it('Bella starts with meals and the vet’s medicine only, about four items', () => {
    const items = todayItems('bella');
    expect(items.length).toBeLessThanOrEqual(4);
    expect(items.every((i) => i.kind === 'feed' || i.kind === 'med')).toBe(true);
    const r = routineOf('bella')!;
    expect(r.water).toBeUndefined();
    expect(r.walk).toBeUndefined();
    expect(r.potty).toBeUndefined();
    expect(r.litter).toBeUndefined();
  });
});

describe('Home cards', () => {
  it('Due today lists only what is waiting, late first', () => {
    const items = dueToday(todayItems('bella', 14 * 60));
    expect(items.every((i) => !i.entry)).toBe(true);
    const late = items.findIndex((i) => i.status === 'late');
    const notLate = items.findIndex((i) => i.status !== 'late');
    if (late >= 0 && notLate >= 0) expect(late).toBeLessThan(notLate);
  });
  it('a new owner has no visit invented for them', () => {
    expect(nextVisitFor('carter')).toBeNull();
  });
  it('Maya has a next or live visit with a Care Pro label', () => {
    const n = nextVisitFor('rivera');
    expect(n).not.toBeNull();
    expect(n!.proLabel.length).toBeGreaterThan(0);
  });
});

describe('selected pet', () => {
  it('is shared per household and falls back to the first pet', () => {
    expect(pickPet(['bella', 'milo'], 'rivera')).toBe('bella');
    selectPet('milo', 'rivera');
    expect(pickPet(['bella', 'milo'], 'rivera')).toBe('milo');
    expect(pickPet(['bella'], 'rivera')).toBe('bella');
  });
});

describe('Sam Carter, the first-run household', () => {
  it('has one pet and nothing set up', () => {
    expect(HOUSEHOLD_PETS.carter).toEqual(['juno']);
    expect(routineOf('juno')).toBeUndefined();
    signIn('sam');
    expect(todayItems('juno').filter((i) => i.kind !== 'med')).toEqual([]);
  });
});

describe('quick logging from a notification', () => {
  it('Fed ✓ logs a meal with the notification as the source and removes the reminder', () => {
    clockStore.set({ minutes: 13 * 60, step: 0 });
    const before = quickLogsFor('rivera').filter((q) => q.petId === 'bella' && q.kind === 'feed');
    expect(before.length).toBeGreaterThan(0);
    expect(answerQuickLog(before[0])).toBe(true);
    const e = todayItems('bella').find((i) => i.id === before[0].itemId)!.entry!;
    expect(e.via).toBe('Notification');
    expect(entrySource(e)).toContain('from notification');
    expect(quickLogsFor('rivera').some((q) => q.id === before[0].id)).toBe(false);
  });
  it('Given ✓ logs a medicine the vet scheduled', () => {
    const med = quickLogsFor('rivera').find((q) => q.kind === 'med');
    if (!med) return;
    expect(answerQuickLog(med)).toBe(true);
    expect(quickLogsFor('rivera').some((q) => q.id === med.id)).toBe(false);
  });
});
