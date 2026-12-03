import type { HouseholdKey } from './households';
import { Item, fmtMin } from './careCore';
import { CustomerVisit, customerVisits, isToday, minutesOf, serviceName } from './schedule';
import { staffLabel } from './staff';
import { TODAY_ISO, addIsoDays, isoOfV, labelOfIso } from './today';

/**
 * Home's two top cards, as plain data: the next (or live) visit and what is due today. Pure: the screen only draws it.
 * Nothing is invented: a visit exists because the schedule has it, an item because the owner's routine or the vet's
 * record says so.
 */
export type VisitMoment = 'live' | 'today' | 'done' | 'upcoming';
export type NextVisit = {
  moment: VisitMoment;
  visit: CustomerVisit;
  title: string;
  /** one status line: "On the way", "Today · 10:30 AM", "Thu, Dec 10 · morning" */
  status: string;
  proLabel: string;
  /** where the primary button goes */
  href: string;
  action: 'Track visit' | 'Open report' | 'See details';
};

/** "10:30 AM", or the window the customer was given ("morning") when it is not a clock time. */
export function visitTime(v: Pick<CustomerVisit, 'time' | 'window'>): string {
  const exact = fmtMin(minutesOf(v.time));
  return v.window && v.window !== v.time ? v.window : exact;
}

/** "Today", "Tomorrow" or "Thu, Dec 10". */
export function visitDay(v: Pick<CustomerVisit, 'date'>): string {
  const iso = isoOfV(v.date);
  if (isToday(v.date)) return 'Today';
  if (iso === addIsoDays(TODAY_ISO, 1)) return 'Tomorrow';
  return labelOfIso(iso);
}

export function nextVisitFor(household: HouseholdKey): NextVisit | null {
  const v = customerVisits(household);
  const live = v.today.find((x) => x.status === 'onway' || x.status === 'arrived' || x.status === 'soon');
  const open = v.today.find((x) => x.status !== 'done');
  const done = v.today.filter((x) => x.status === 'done').slice(-1)[0];
  const pick = live ?? open ?? done ?? v.upcoming[0];
  if (!pick) return null;
  const moment: VisitMoment = live ? 'live' : open ? 'today' : done ? 'done' : 'upcoming';
  const state = { onway: 'On the way', arrived: 'Arrived', soon: 'On the way soon', done: 'Completed', scheduled: '' }[pick.status];
  const status = moment === 'live' || moment === 'done' ? state : `${visitDay(pick)} · ${visitTime(pick)}`;
  const page = pick.customerVisitId ? `/visits/${pick.customerVisitId}` : moment === 'done' ? `/visits/pv_${pick.id}` : '/visits';
  return {
    moment, visit: pick, title: `${serviceName(pick.service)} · ${pick.who.split(' · ')[0]}`, status,
    proLabel: pick.service === 'vet' ? 'Independent vet' : staffLabel(pick.proId), href: page,
    action: moment === 'done' ? 'Open report' : pick.customerVisitId ? 'Track visit' : 'See details',
  };
}

/** The "Due today" list: what is still waiting (late first, then by time), from the routine and the vet only. */
export function dueToday(items: Item[]): Item[] {
  const rank = (i: Item) => (i.status === 'late' ? 0 : 1);
  return items
    .filter((i) => !i.entry)
    .sort((a, b) => rank(a) - rank(b) || (a.minutes ?? 1e6) - (b.minutes ?? 1e6));
}
