import { TODAY, VDate, dateLabel, getVisit, scheduleStore, serviceName, sameDate } from './schedule';
import { daysFromToday, shiftV } from './today';
import type { BookableServiceId } from '../pricing/services';

/**
 * DEMO payout rates per completed visit (partner model). Not agreed terms, and the provider model
 * (employee, partner or contractor) is not decided. Independent vets are paid by their own practices.
 */
export const PAYOUT_NOTE = 'Demo payout rates, not agreed terms. The provider model is not decided.';
export const DEMO_PAYOUT_RATES: Record<BookableServiceId, number> = { yard: 14, litter: 12, groom: 28, train: 35, vet: 0 };
export const rateFor = (s: BookableServiceId) => DEMO_PAYOUT_RATES[s];

/** The pay week runs from four days ago to two days ahead of today (the authored Mon Nov 23 to Sun Nov 29). */
export const WEEK_START: VDate = shiftV({ m: 11, d: 23 });
const inWeek = (d: VDate) => daysFromToday(d) >= -4 && daysFromToday(d) <= 2;

export type PayLine = { visitId: string; date: string; label: string; amount: number; today: boolean };
export function earnings(proId: string) {
  const done = scheduleStore.get().visits.filter((v) => v.proId === proId && v.status === 'done' && inWeek(v.date));
  const lines: PayLine[] = done.map((v) => ({ visitId: v.id, date: dateLabel(v.date), label: `${serviceName(v.service)} · ${v.who.split(' · ')[0]}`, amount: rateFor(v.service), today: sameDate(v.date, TODAY) }));
  return {
    lines: lines.sort((a, b) => Number(b.today) - Number(a.today)),
    today: lines.filter((l) => l.today).reduce((a, l) => a + l.amount, 0),
    week: lines.reduce((a, l) => a + l.amount, 0),
    count: lines.length,
    note: PAYOUT_NOTE,
  };
}
export const visitLabel = (id: string) => { const v = getVisit(id); return v ? serviceName(v.service) : id; };
