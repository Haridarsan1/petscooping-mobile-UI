import { ROUTE_STOPS } from './proContent';
import { nextStopAfter, proStore, stopStatuses } from './proStore';

describe('care pro route', () => {
  it('marks the first incomplete stop as next', () => {
    const st = stopStatuses({ s1: true });
    expect(st.s1).toBe('done');
    expect(st.s2).toBe('next');
    expect(st.s3).toBe('up');
  });
  it('advances next after a visit is completed', () => {
    const st = stopStatuses({ s1: true, s2: true });
    expect(st.s3).toBe('next');
  });
  it('finds the following open stop', () => {
    expect(nextStopAfter('s2')?.id).toBe('s3');
    proStore.set({ completed: { s1: true, s2: true, s3: true, s4: true, s5: true } });
    expect(nextStopAfter('s2')).toBeUndefined();
    proStore.set({ completed: { s1: true } });
  });
  it('every open stop has a photo task so reports always carry photos', () => {
    for (const s of ROUTE_STOPS.filter((x) => x.id !== 's1')) expect(s.tasks.some((t) => t.photo)).toBe(true);
  });
});
