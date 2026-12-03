import { ES } from './data/i18n';
import type { Item } from './data/careCore';
import { PathInput, buildPath, pipNudge } from './data/todayPath';
import { SIGNAL_LABEL } from './components/lesson/Signals';
import { LESSONS } from './data/careContent';
import { SPOT_LABEL } from './data/bodyMap';

/**
 * Word budget for the strings the picture-first screens own: a node label is 1 to 2 words, a nudge at most 6, a
 * game title at most 3. Rendered per-screen counts come from scripts/word-budget.js (needs a web export and Chrome).
 */
const words = (s: string) => s.replace(/\{\w+\}/g, 'Bella').split(/\s+/).filter((w) => /\p{L}/u.test(w)).length;
const it1 = (kind: Item['kind'], id: string, minutes: number | null, label: string): Item => ({ id, kind, minutes, label, status: 'not-logged' });
const base: PathInput = {
  petId: 'bella', farewell: false, routine: undefined, lessonDone: false, lessonHref: '/care', visit: { id: 'v', done: false }, homework: { slug: 'sit', done: false },
  items: [it1('feed', 'feed@07:00', 420, 'Meal'), it1('water', 'water@07:00', 420, 'Water'), it1('walk', 'walk@08:00', 480, 'Walk'), it1('potty', 'potty@09:00', 540, 'Potty'), it1('litter', 'litter@10:00', 600, 'Litter'), it1('groom', 'groom:brush', null, 'Brush'), it1('med', 'med:m', null, 'Medicine')],
};

describe('word budget for the picture-first strings', () => {
  const all = buildPath(base);
  it('every path node label is one or two words', () => {
    expect(all.length).toBeGreaterThanOrEqual(8);
    for (const n of all) expect(words(n.label)).toBeLessThanOrEqual(2);
  });
  it('every Pip nudge is six words or fewer, for every node that can be current', () => {
    let nodes = all;
    for (let i = 0; i < all.length; i++) {
      const line = pipNudge(nodes, 'Bella');
      expect(words(line)).toBeLessThanOrEqual(6);
      nodes = nodes.map((n, j) => (j <= i ? { ...n, state: 'done' as const } : j === i + 1 ? { ...n, state: 'current' as const } : { ...n, state: 'todo' as const }));
    }
  });
  it('spot labels are one word and signal names are one word', () => {
    for (const l of Object.values(SPOT_LABEL)) expect(words(l)).toBe(1);
    for (const l of Object.values(SIGNAL_LABEL)) expect(words(l)).toBe(1);
  });
  it('the hand-signal question is five words or fewer', () => {
    for (const l of Object.values(LESSONS)) if (l.signal) expect(words(l.signal.text)).toBeLessThanOrEqual(5);
  });
  it('every label and nudge has a Spanish entry', () => {
    const keys = [...all.map((n) => n.label), 'Meal time', 'Fresh water', 'Weigh in', 'Done!', ...Object.values(SPOT_LABEL), 'Weigh now', 'Which means Sit?'];
    for (const k of keys) expect(ES[k]).toBeTruthy();
    for (const k of ['Meal time', 'Check the water bowl', 'Time for a walk', 'Potty break', 'Litter check', 'Brush time', 'Medicine is due', 'One quick lesson?', 'Homework from your trainer', 'Your visit is today', 'All logged for today', 'Set up {name}’s routine']) expect(ES[k]).toBeTruthy();
  });
});
