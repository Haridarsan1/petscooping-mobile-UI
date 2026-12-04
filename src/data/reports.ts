import { ISSUES_QUEUE } from './adminContent';
import { waitlistRows } from './coverage';
import { proStore } from './proStore';
import { TODAY, WEEK_DATES, dowOf, scheduleStore, serviceName, visitsOnDay } from './schedule';
import { STAFF } from './staff';
import { DIRECTORY } from './households';

/** Report figures, computed from the schedule and stores where possible. EVERY figure is demo data. */
/** Demo lesson completions per day, at the scale of the demo households (see DIRECTORY). */
export const LESSONS_BY_DAY: [string, number][] = [['Fri', 4], ['Sat', 5], ['Sun', 3], ['Mon', 6], ['Tue', 5], ['Wed', 4], ['Thu', 4]];

export function reportFigures() {
  const visits = scheduleStore.get().visits;
  const week = WEEK_DATES.map((d) => ({ label: `${dowOf(d)} ${d.d}`, count: visitsOnDay(visits, d).length }));
  const today = visitsOnDay(visits, TODAY);
  const done = today.filter((v) => v.status === 'done').length;
  const rated = STAFF.filter((s) => s.rating > 0);
  const weight = rated.reduce((a, s) => a + s.weeklyVisits, 0);
  const rating = rated.reduce((a, s) => a + s.rating * s.weeklyVisits, 0) / (weight || 1);
  const byService = new Map<string, number>();
  for (const v of visits.filter((x) => WEEK_DATES.some((d) => d.m === x.date.m && d.d === x.date.d))) byService.set(serviceName(v.service), (byService.get(serviceName(v.service)) ?? 0) + 1);
  const issues = new Map<string, number>();
  for (const i of ISSUES_QUEUE) issues.set(i.title, (issues.get(i.title) ?? 0) + 1);
  for (const i of proStore.get().issues) issues.set(i.label, (issues.get(i.label) ?? 0) + 1);
  return {
    visitsThisWeek: week.reduce((a, d) => a + d.count, 0),
    week,
    todayTotal: today.length,
    todayDone: done,
    completionRate: today.length ? Math.round((done / today.length) * 100) : 0,
    avgRating: Math.round(rating * 10) / 10,
    byService: [...byService.entries()].map(([label, count]) => ({ label, count })),
    issuesByType: [...issues.entries()].map(([label, count]) => ({ label, count })),
    lessons: LESSONS_BY_DAY,
    lessonsTotal: LESSONS_BY_DAY.reduce((a, [, n]) => a + n, 0),
    waitlist: waitlistRows(),
  };
}

/** Dashboard tiles, computed from the same schedule, issues and households as Reports, Customers, Schedule and Money. */
export function dashboardKpis() {
  const visits = visitsOnDay(scheduleStore.get().visits, TODAY);
  const done = visits.filter((v) => v.status === 'done').length;
  const live = new Set(visits.filter((v) => v.status === 'onway' || v.status === 'arrived').map((v) => v.proId)).size;
  const issues = [...ISSUES_QUEUE, ...proStore.get().issues];
  const urgent = ISSUES_QUEUE.filter((i) => i.urgent).length;
  const lessons = LESSONS_BY_DAY.reduce((a, [, n]) => a + n, 0);
  return [
    { label: 'Visits today', value: String(visits.length), note: `${done} completed so far` },
    { label: 'Live right now', value: String(live), note: live === 1 ? 'Pro on route' : 'Pros on route' },
    { label: 'Open issues', value: String(issues.length), note: urgent ? `${urgent} needs a call` : 'None urgent' },
    { label: 'Lessons finished this week', value: String(lessons), note: `across ${DIRECTORY.length} households` },
  ];
}
