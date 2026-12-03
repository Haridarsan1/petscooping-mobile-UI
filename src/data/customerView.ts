import type { PlanInput } from '../pricing';
import { quotePlan } from '../pricing';
import { ISSUES_QUEUE } from './adminContent';
import { caseStore } from './caseStore';
import { DEMO_PROFILES } from './demo';
import { DIRECTORY, Directory, directoryFor } from './households';
import { notesFor } from './careNotes';
import { planStore } from './planStore';
import { proStore } from './proStore';
import { SEED_MEMBERS, profileStore } from './profileStore';
import { eventsFor } from './timeline';
import type { HouseholdId } from './accounts';

/** Everything the admin customer page shows about one household, read from the shared stores. */
export type Issue = { title: string; body: string; foot?: string };
export const issuesFor = (key: string): Issue[] => {
  const d = directoryFor(key);
  if (!d) return [];
  const seeded = ISSUES_QUEUE.filter((i) => i.body.includes(d.surname)).map((i) => ({ title: i.title, body: i.body, foot: i.foot }));
  const reported = proStore.get().issues.filter((i) => i.household.toLowerCase().includes(d.surname.toLowerCase())).map((i) => ({ title: i.label, body: `${i.household} · reported by the Care Pro`, foot: undefined }));
  return [...reported, ...seeded];
};

export const planFor = (key: string): PlanInput => (key === 'rivera' || key === 'lee' || key === 'carter' ? planStore.getFor(key as HouseholdId) : directoryFor(key)!.plan);
export const quoteFor = (key: string) => quotePlan(planFor(key));
export const hasFarewellCase = (key: string) => caseStore.get().cases.some((c) => c.household === key);
export const planStatus = (key: string): 'Active' | 'Farewell case open' => (hasFarewellCase(key) ? 'Farewell case open' : 'Active');

export type Member = { name: string; role: string; email?: string; status?: string };
export function membersFor(key: string): Member[] {
  if (key === 'rivera' || key === 'lee' || key === 'carter') {
    return [...SEED_MEMBERS[key], ...profileStore.get().invited[key]].map((m) => ({ name: m.name, role: m.role, email: m.email, status: m.status }));
  }
  return [{ name: directoryFor(key)!.accountOwner, role: 'Account owner' }];
}

/** Earlier history (seeded in the pet profiles) plus everything the shared stores logged, newest first. */
export type TLLine = { id: string; at: string; actor: string; text: string; tag: string };
export function timelineFor(key: string): TLLine[] {
  const live = eventsFor(key).map((e) => ({ id: e.id, at: e.at, actor: e.actor, text: e.text, tag: e.kind }));
  const d = directoryFor(key);
  const seeded: TLLine[] = (d?.pets ?? []).flatMap((p) => (DEMO_PROFILES[p.id]?.timeline ?? []).map((t) => ({ id: `${p.id}-${t.id}`, at: t.date, actor: p.name, text: `${t.title}. ${t.note}`, tag: t.tag.toLowerCase() })));
  return [...live, ...seeded];
}

export const notesOf = notesFor;
export const directoryList = (): Directory[] => DIRECTORY;
