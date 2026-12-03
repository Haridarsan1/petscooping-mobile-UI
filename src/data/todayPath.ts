import type { IllustrationName } from '../components/illustrations';
import { fmtMin, hasRoutine, Item, ItemKind, routineProgress, Routine } from './careCore';

/**
 * Today's path: the big round nodes on Home for one pet. Every routine node comes from something the owner set up
 * (or from the vet's medicine record); lessons, homework and visits are tasks around the routine. An empty routine
 * shows one set-up node. Nothing completes itself: a node is done only when a log entry says so.
 * No path at all in farewell mode: that screen stays quiet, with no games and no mascot.
 */
export type NodeKind = 'setup' | 'feed' | 'water' | 'walk' | 'potty' | 'litter' | 'groom' | 'meds' | 'lesson' | 'homework' | 'visit';
/** done = logged · late = past the owner's window · skipped = owner chose to skip · current = next up · todo = waiting */
export type NodeState = 'done' | 'late' | 'skipped' | 'current' | 'todo';
export type PathNode = {
  id: string;
  kind: NodeKind;
  /** one or two words, shown under the node */
  label: string;
  /** the owner's time for this node, when there is one */
  time?: string;
  art: IllustrationName;
  state: NodeState;
  href: string;
  /** a routine node counts toward "X of Y"; lessons and visits do not */
  routine: boolean;
};

export type PathInput = {
  petId: string;
  farewell: boolean;
  routine: Routine | undefined;
  items: Item[];
  lessonDone: boolean;
  lessonHref: string;
  visit: { id: string; done: boolean } | null;
  homework?: { slug: string; done: boolean } | null;
};

const doIt = (petId: string, kind: string, slot?: string) => `/care/do/${kind}?pet=${petId}${slot ? `&slot=${encodeURIComponent(slot)}` : ''}`;
const ART: Record<ItemKind, IllustrationName> = { feed: 'bowl', water: 'water', walk: 'leash', potty: 'yard', litter: 'litterBox', groom: 'brush', med: 'pill' };
const ROUTE: Record<ItemKind, string> = { feed: 'feed', water: 'water', walk: 'walk', potty: 'potty', litter: 'litter', groom: 'brush', med: 'meds' };
const KIND: Record<ItemKind, NodeKind> = { feed: 'feed', water: 'water', walk: 'walk', potty: 'potty', litter: 'litter', groom: 'groom', med: 'meds' };
const LABEL: Record<ItemKind, string> = { feed: 'Meal', water: 'Water', walk: 'Walk', potty: 'Potty', litter: 'Litter', groom: 'Brush', med: 'Medicine' };

/** One state for a group of items: done only when every item has a log, skipped when the rest are done, else the worst waiting one. */
export function groupState(items: Item[]): Exclude<NodeState, 'current'> {
  if (items.every((i) => i.entry && i.entry.status === 'done')) return 'done';
  if (items.every((i) => i.entry)) return 'skipped';
  if (items.some((i) => !i.entry && i.status === 'late')) return 'late';
  return 'todo';
}

export function buildPath(i: PathInput): PathNode[] {
  if (i.farewell) return [];
  const routineNodes: (PathNode & { sort: number })[] = [];
  // meals get a node each (the time matters); everything else is one node per kind
  const byKind = new Map<ItemKind, Item[]>();
  for (const it of i.items) {
    if (it.kind === 'feed') {
      routineNodes.push({ id: it.id, kind: 'feed', label: LABEL.feed, time: it.minutes === null ? undefined : fmtMin(it.minutes), art: ART.feed, state: groupState([it]), href: doIt(i.petId, 'feed', it.id), routine: true, sort: it.minutes ?? 1e6 });
    } else byKind.set(it.kind, [...(byKind.get(it.kind) ?? []), it]);
  }
  for (const [kind, group] of byKind) {
    const timed = group.map((g) => g.minutes).filter((m): m is number => m !== null);
    const sort = timed.length ? Math.min(...timed) : 1e6 + (kind === 'med' ? 1 : kind === 'groom' ? 2 : 0);
    routineNodes.push({ id: kind, kind: KIND[kind], label: LABEL[kind], art: ART[kind], state: groupState(group), href: doIt(i.petId, ROUTE[kind]), routine: true, sort });
  }
  routineNodes.sort((a, b) => a.sort - b.sort);
  const nodes: PathNode[] = routineNodes.map(({ sort, ...n }) => { void sort; return n; });
  if (!hasRoutine(i.routine) && nodes.length === 0) nodes.push({ id: 'setup', kind: 'setup', label: 'Set up', art: 'house', state: 'todo', href: `/pets/${i.petId}/routine`, routine: false });
  nodes.push({ id: 'lesson', kind: 'lesson', label: 'Lesson', art: 'treat', state: i.lessonDone ? 'done' : 'todo', href: i.lessonHref, routine: false });
  if (i.homework) nodes.push({ id: 'homework', kind: 'homework', label: 'Homework', art: 'toy', state: i.homework.done ? 'done' : 'todo', href: `/care/lesson/${i.homework.slug}`, routine: false });
  if (i.visit) nodes.push({ id: 'visit', kind: 'visit', label: 'Visit', art: 'van', state: i.visit.done ? 'done' : 'todo', href: `/visits/${i.visit.id}`, routine: false });
  // the first node still waiting is "current" (a late one keeps its late look)
  const first = nodes.findIndex((n) => n.state === 'todo' || n.state === 'late');
  if (first >= 0 && nodes[first].state === 'todo') nodes[first] = { ...nodes[first], state: 'current' };
  return nodes;
}

export const pathProgress = (items: Item[]) => routineProgress(items);

/** One-line nudge from Pip, by the next thing to do. Says what to do, never how the pet feels. */
export function pipNudge(nodes: PathNode[], name: string, t: (en: string, vars?: Record<string, string | number>) => string = (en, v) => en.replace(/\{(\w+)\}/g, (_, k: string) => String(v?.[k] ?? ''))): string {
  const cur = nodes.find((n) => n.state === 'current' || n.state === 'late');
  if (!cur) return nodes.length ? t('All logged for today') : '';
  const line: Record<NodeKind, string> = {
    setup: 'Set up {name}’s routine', feed: 'Meal time', water: 'Check the water bowl', walk: 'Time for a walk', potty: 'Potty break', litter: 'Litter check', groom: 'Brush time', meds: 'Medicine is due', lesson: 'One quick lesson?', homework: 'Homework from your trainer', visit: 'Your visit is today',
  };
  return t(line[cur.kind], { name });
}
