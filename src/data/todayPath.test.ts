import { setFarewell } from './appState';
import { dueMeds, resetCareLog, setRoutine, todayItems, addEntry } from './careLog';
import { buildPath, groupState, PathInput, pipNudge } from './todayPath';
import { Item, routineProgress } from './careCore';
import { resetRecords } from './petRecords';
import { resetTimeline } from './timeline';

const item = (p: Partial<Item>): Item => ({ id: 'feed@07:00', kind: 'feed', minutes: 420, label: 'Meal', status: 'not-logged', ...p });
const base: PathInput = { petId: 'bella', farewell: false, routine: undefined, items: [], lessonDone: false, lessonHref: '/care', visit: null };
const entry = { id: 'x', petId: 'bella', kind: 'feed' as const, day: '2026-11-27', at: 1, by: 'Alex', status: 'done' as const, detail: {}, history: [] };

beforeEach(() => { resetCareLog(); resetRecords(); resetTimeline(); setFarewell('pepper', false); });

describe('building the path from the routine', () => {
  it('an empty routine shows one set-up node, then the tasks', () => {
    const nodes = buildPath(base);
    expect(nodes.map((n) => n.id)).toEqual(['setup', 'lesson']);
    expect(nodes[0].href).toBe('/pets/bella/routine');
    expect(nodes.filter((n) => n.routine)).toHaveLength(0);
  });
  it('has a node for each thing the owner set up and nothing else: no walk, no play unless they exist', () => {
    const nodes = buildPath({ ...base, items: [item({}), item({ id: 'feed@18:00', minutes: 1080 }), item({ id: 'water@07:00', kind: 'water', label: 'Water', minutes: 420 })] });
    expect(nodes.map((n) => n.id)).toEqual(['feed@07:00', 'water', 'feed@18:00', 'lesson']);
    expect(nodes.map((n) => n.kind)).not.toContain('walk');
    expect(nodes.map((n) => n.kind)).not.toContain('setup');
  });
  it('orders by the owner’s times and carries the time on meal nodes', () => {
    const nodes = buildPath({ ...base, items: [item({ id: 'feed@18:00', minutes: 1080 }), item({})] });
    expect(nodes[0].time).toBe('7:00 AM');
    expect(nodes[1].time).toBe('6:00 PM');
  });
  it('the first waiting node is current; a late one stays late; done and skipped never become current', () => {
    const nodes = buildPath({ ...base, items: [item({ status: 'done', entry }), item({ id: 'feed@12:30', minutes: 750, status: 'not-logged' }), item({ id: 'feed@18:00', minutes: 1080 })] });
    expect(nodes.map((n) => n.state)).toEqual(['done', 'current', 'todo', 'todo']);
    const late = buildPath({ ...base, items: [item({ status: 'late' })] });
    expect(late[0].state).toBe('late');
    const skipped = buildPath({ ...base, items: [item({ status: 'skipped', entry: { ...entry, status: 'skipped' } })] });
    expect(skipped[0].state).toBe('skipped');
  });
  it('group state: done only when every item has a log', () => {
    expect(groupState([item({ status: 'done', entry }), item({ status: 'late', entry })])).toBe('done');
    expect(groupState([item({ status: 'done', entry }), item({})])).toBe('todo');
    expect(groupState([item({ status: 'done', entry }), item({ status: 'late' })])).toBe('late');
    expect(groupState([item({ status: 'done', entry }), item({ status: 'skipped', entry: { ...entry, status: 'skipped' } })])).toBe('skipped');
  });
  it('adds homework and a visit only when they exist', () => {
    const ids = buildPath({ ...base, items: [item({})], homework: { slug: 'sit', done: false }, visit: { id: 'v_001', done: false } }).map((n) => n.id);
    expect(ids).toEqual(['feed@07:00', 'lesson', 'homework', 'visit']);
  });
  it('is empty in farewell mode: no path, no games', () => {
    expect(buildPath({ ...base, farewell: true, items: [item({})] })).toEqual([]);
  });
  it('Pip says what to do, never how the pet feels', () => {
    const nodes = buildPath({ ...base, items: [item({})] });
    expect(pipNudge(nodes, 'Bella')).toBe('Meal time');
    expect(pipNudge(buildPath(base), 'Bella')).toBe('Set up Bella’s routine');
    for (const n of ['hungry', 'happy', 'sad', 'sick', 'healthy']) expect(pipNudge(nodes, 'Bella').toLowerCase()).not.toContain(n);
  });
  it('shows "all logged" only when every item is done, not because time passed', () => {
    const nodes = buildPath({ ...base, items: [item({ status: 'done', entry })], lessonDone: true });
    expect(pipNudge(nodes, 'Bella')).toBe('All logged for today');
  });
});

describe('the seeded demo day', () => {
  it('Bella’s default day is small: three meals and the vet’s medicine, nothing else', () => {
    const items = todayItems('bella', 8 * 60 + 30);
    const status = (id: string) => items.find((i) => i.id === id)?.status;
    expect(items.length).toBeLessThanOrEqual(4);
    expect(items.every((i) => i.kind === 'feed' || i.kind === 'med')).toBe(true);
    expect(status('feed@07:00')).toBe('done');
    expect(status('feed@12:30')).toBe('not-logged');
    expect(status('feed@18:00')).toBe('not-logged');
  });
  it('Milo’s breakfast was logged late but still counts as logged', () => {
    const items = todayItems('milo', 8 * 60 + 30);
    const feed = items.find((i) => i.id === 'feed@07:00');
    expect(feed?.status).toBe('late');
    expect(feed?.entry?.by).toBe('Maya');
    expect(routineProgress(items).done).toBeGreaterThanOrEqual(1);
  });
  it('logs come from two household members', () => {
    const who = new Set(['bella', 'milo'].flatMap((p) => todayItems(p).filter((i) => i.entry).map((i) => i.entry!.by)));
    expect([...who].sort()).toEqual(['Alex', 'Maya']);
  });
  it('moving the clock forward makes an empty slot late but never done', () => {
    const before = todayItems('bella', 8 * 60 + 30).find((i) => i.id === 'feed@12:30');
    const after = todayItems('bella', 14 * 60).find((i) => i.id === 'feed@12:30');
    expect(before?.status).toBe('not-logged');
    expect(after?.status).toBe('late');
    expect(after?.entry).toBeUndefined();
    expect(routineProgress(todayItems('bella', 14 * 60)).done).toBe(routineProgress(todayItems('bella', 8 * 60 + 30)).done);
  });
  it('Pepper’s medicine comes from the vet record and starts not logged', () => {
    expect(dueMeds('pepper').map((m) => m.id)).toEqual(['m-pepper-joint']);
    expect(todayItems('pepper').find((i) => i.id === 'med:m-pepper-joint')?.status).toBe('not-logged');
  });
  it('a pet with no routine gets none invented', () => {
    setRoutine('milo', { water: { times: [] } }, 'Maya');
    expect(todayItems('milo').filter((i) => i.kind !== 'med')).toEqual([]);
    addEntry({ petId: 'milo', kind: 'feed', detail: { eaten: 'all' } });
    expect(todayItems('milo').filter((i) => i.kind === 'feed')).toEqual([]);
  });
});
