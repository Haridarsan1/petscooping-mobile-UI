import { ISSUES_QUEUE } from './adminContent';
import { waitlistRows } from './coverage';
import { proStore } from './proStore';
import { TODAY, WEEK_DATES, dowOf, scheduleStore, serviceName, visitsOnDay } from './schedule';
import { STAFF } from './staff';

/** Report figures, computed from the schedule and stores where possible. EVERY figure is demo data. */
export const LESSONS_BY_DAY: [string, number][] = [['Fri', 41], ['Sat', 52], ['Sun', 38], ['Mon', 60], ['Tue', 47], ['Wed', 40], ['Thu', 40]];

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
