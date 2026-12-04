import { createStore } from './createStore';
import { MONEY_CONFIG, MONEY_NOTE, Hold, holdFor, payForVisit, splitPayment } from './money';
import { TODAY, VDate, dateLabel, getVisit, minutesOf, scheduleStore, serviceName, sameDate } from './schedule';
import { clockStore } from './clockStore';
import { daysFromToday, shiftV } from './today';
import { GROOM_PER_SESSION } from '../pricing';
import { addOnPrice, type BookableServiceId } from '../pricing/services';

/**
 * DEMO payout rates per completed visit (partner model). Not agreed terms, and the provider model
 * (employee, partner or contractor) is not decided. Groomers and trainers get 75% of the session price, the scooper is paid
 * per stop through payroll, and independent vets are paid by their own practices. All rates live in money.ts.
 */
export const PAYOUT_NOTE = `${MONEY_NOTE}. The provider model is not decided.`;
export const DEMO_PAYOUT_RATES: Record<BookableServiceId, number> = {
  yard: MONEY_CONFIG.perStop.yard, litter: MONEY_CONFIG.perStop.litter, groom: payForVisit('groom', GROOM_PER_SESSION), train: payForVisit('train', addOnPrice('train')), vet: 0,
};
export const rateFor = (s: BookableServiceId) => DEMO_PAYOUT_RATES[s];

/** The pay week runs from four days ago to two days ahead of today (the authored Mon Nov 23 to Sun Nov 29). */
export const WEEK_START: VDate = shiftV({ m: 11, d: 23 });
const inWeek = (d: VDate) => daysFromToday(d) >= -4 && daysFromToday(d) <= 2;

/* ---------------------------- open complaints (pay is held while one is open) ---------------------------- */
/** A complaint is open for a visit when the customer's low rating follow-up has not been resolved. Demo: the Chen litter visit. */
const complaintSeed = (): Record<string, true> => ({ e3: true });
export const complaintStore = createStore<{ open: Record<string, true> }>({ open: complaintSeed() });
export const resetComplaints = () => complaintStore.set({ open: complaintSeed() });
export const complaintOpen = (visitId: string) => !!complaintStore.get().open[visitId];
export const openComplaint = (visitId: string) => complaintStore.set((s) => ({ open: { ...s.open, [visitId]: true } }));
export const resolveComplaint = (visitId: string) => complaintStore.set((s) => { const o = { ...s.open }; delete o[visitId]; return { open: o }; });

/* ------------------------------------ tips and late-cancel fees (demo) ------------------------------------ */
export type Tip = { id: string; proId: string; label: string; amount: number };
export const DEMO_TIPS: Tip[] = [
  { id: 'tip1', proId: 'pro-a07', label: 'Nguyen household · yard care', amount: 5 },
  { id: 'tip2', proId: 'groomer-g02', label: 'Patel household · grooming', amount: 8 },
  { id: 'tip3', proId: 'trainer-t01', label: 'Brooks household · training', amount: 10 },
];
export type LateCancel = { id: string; proId: string; date: VDate; label: string };
export const DEMO_LATE_CANCELS: LateCancel[] = [{ id: 'lc1', proId: 'pro-a07', date: shiftV({ m: 11, d: 25 }), label: 'Late cancel · Okafor household · yard care' }];

/** Hours since a finished visit, from its date and time (the demo clock sets the time of day). Never below zero. */
export function hoursSinceDone(v: { date: VDate; time: string }): number {
  const days = -daysFromToday(v.date);
  const mins = days * 24 * 60 + clockStore.get().minutes - minutesOf(v.time);
  return Math.max(0, mins / 60);
}

/** Scooping is paid per stop through payroll, so it has no 48-hour hold. Holds are for independent Pros (groomers, trainers). */
const PAYROLL: BookableServiceId[] = ['yard', 'litter'];
export const PAYROLL_LABEL = 'Payroll · per stop';
export type PayLine = { visitId: string; date: string; label: string; amount: number; today: boolean; hold: Hold; payroll: boolean };
export function earnings(proId: string) {
  const done = scheduleStore.get().visits.filter((v) => v.proId === proId && v.status === 'done' && inWeek(v.date));
  const lines: PayLine[] = done.map((v) => ({
    visitId: v.id, date: dateLabel(v.date), label: `${serviceName(v.service)} · ${v.who.split(' · ')[0]}`, amount: rateFor(v.service), today: sameDate(v.date, TODAY),
    payroll: PAYROLL.includes(v.service),
    hold: PAYROLL.includes(v.service) && !complaintOpen(v.id) ? ({ state: 'released', label: PAYROLL_LABEL, hoursLeft: 0 } as Hold) : holdFor({ hoursSinceDone: hoursSinceDone(v), photos: true, complaintOpen: complaintOpen(v.id) }),
  })).sort((a, b) => Number(b.today) - Number(a.today));
  const sum = (xs: { amount: number }[]) => Math.round(xs.reduce((a, l) => a + l.amount * 100, 0)) / 100;
  const tips = DEMO_TIPS.filter((t) => t.proId === proId);
  const late = DEMO_LATE_CANCELS.filter((l) => l.proId === proId && inWeek(l.date)).map((l) => ({ id: l.id, label: l.label, date: dateLabel(l.date), amount: splitPayment({ id: l.id, kind: 'late-cancel', amount: MONEY_CONFIG.lateCancelFee }).pro }));
  const held = lines.filter((l) => l.hold.state !== 'released');
  return {
    lines,
    today: sum(lines.filter((l) => l.today)),
    week: sum(lines),
    /** released to the weekly payout now: visits past the hold, plus tips and late-cancel fees (neither is held) */
    payable: Math.round((sum(lines.filter((l) => l.hold.state === 'released')) + sum(tips) + sum(late)) * 100) / 100,
    held: sum(held),
    tips, tipsTotal: sum(tips),
    lateCancels: late, lateTotal: sum(late),
    count: lines.length,
    /** true when every line is per-stop payroll (no holds to explain) */
    payrollOnly: lines.every((l) => l.payroll),
    note: PAYOUT_NOTE,
  };
}
export const visitLabel = (id: string) => { const v = getVisit(id); return v ? serviceName(v.service) : id; };
