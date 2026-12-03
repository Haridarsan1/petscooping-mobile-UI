import { resetBooking, slotsFor } from './booking';
import { createProgram, bookProgram, perSession, programById, programProgress, programsFor, programsOf, resetPrograms, reviewProgram, reviewQueue, sessionSlots } from './programs';
import { resetPros } from './pros';
import { resetRecords } from './petRecords';
import { resetSchedule, scheduleStore, setStatus } from './schedule';

beforeEach(() => { resetSchedule(); resetBooking(); resetPros(); resetRecords(); resetPrograms(); });
const input = { proId: 'trainer-t01', kind: 'train' as const, name: 'Leash manners', sessions: 4, goals: ['Loose leash'], price: 240, audience: 'Adult dogs' };

describe('creating programs', () => {
  it('starts in review and is not offered to customers yet', () => {
    const r = createProgram(input);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.program.status).toBe('review');
    expect(programsFor('train').map((p) => p.name)).not.toContain('Leash manners');
    expect(reviewQueue().map((p) => p.name)).toContain('Leash manners');
  });
  it('rejects incomplete programs with a message', () => {
    expect(createProgram({ ...input, name: ' ' })).toMatchObject({ ok: false });
    expect(createProgram({ ...input, sessions: 0 })).toMatchObject({ ok: false });
    expect(createProgram({ ...input, sessions: 13 })).toMatchObject({ ok: false });
    expect(createProgram({ ...input, sessions: 2.5 })).toMatchObject({ ok: false });
    expect(createProgram({ ...input, goals: ['  '] })).toMatchObject({ ok: false });
    expect(createProgram({ ...input, price: 0 })).toMatchObject({ ok: false });
    expect(createProgram({ ...input, audience: '' })).toMatchObject({ ok: false });
  });
});

describe('admin review', () => {
  it('approving shows it on the Pro profile and under Book', () => {
    const r = createProgram(input);
    if (!r.ok) throw new Error('create failed');
    expect(programsOf('trainer-t01').map((p) => p.id)).not.toContain(r.program.id);
    expect(reviewProgram(r.program.id, 'approve', 'Operations admin')).toBe(true);
    expect(programsOf('trainer-t01').map((p) => p.id)).toContain(r.program.id);
    expect(programsFor('train').map((p) => p.id)).toContain(r.program.id);
  });
  it('a rejection needs a reason and keeps it off the app', () => {
    const r = createProgram(input);
    if (!r.ok) throw new Error('create failed');
    expect(reviewProgram(r.program.id, 'reject', 'Ops')).toBe(false);
    expect(reviewProgram(r.program.id, 'reject', 'Ops', 'Goals are too broad')).toBe(true);
    expect(programById(r.program.id)?.status).toBe('rejected');
    expect(programsFor('train').map((p) => p.id)).not.toContain(r.program.id);
    expect(reviewProgram(r.program.id, 'approve', 'Ops')).toBe(false); // already reviewed
  });
  it('splits the price evenly across sessions', () => {
    expect(perSession(programById('pg-puppy')!) * 6).toBeCloseTo(300);
  });
});

describe('booking a program', () => {
  const first = () => slotsFor('train', '78704', scheduleStore.get().visits, 5, 'trainer-t01')[0];
  it('creates one session per week, all with the program Pro, payment pending', () => {
    const p = programById('pg-puppy')!;
    const visits = bookProgram({ household: 'rivera', petId: 'bella', program: p, first: first() });
    expect(visits).toHaveLength(6);
    expect(new Set(visits.map((v) => v.proId))).toEqual(new Set(['trainer-t01']));
    expect(visits.map((v) => v.booking?.sessionNo)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(visits.every((v) => v.booking?.payment === 'pending' && v.booking.programId === 'pg-puppy')).toBe(true);
    expect(visits.every((v) => scheduleStore.get().visits.some((x) => x.id === v.id))).toBe(true);
  });
  it('never double-books the Pro', () => {
    const p = programById('pg-puppy')!;
    const slots = sessionSlots(p, first());
    const keys = slots.map((s) => `${s.iso} ${s.time}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('each finished session advances the pet’s progress', () => {
    const p = programById('pg-puppy')!;
    const visits = bookProgram({ household: 'rivera', petId: 'bella', program: p, first: first() });
    expect(programProgress('bella')).toEqual([expect.objectContaining({ done: 0, total: 6, booked: 6 })]);
    setStatus(visits[0].id, 'done');
    setStatus(visits[1].id, 'done');
    expect(programProgress('bella')[0]).toMatchObject({ done: 2, total: 6 });
    expect(programProgress('milo')).toEqual([]);
  });
});
