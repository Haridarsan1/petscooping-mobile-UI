import { DIRECTORY, HouseholdKey } from './households';
import { MONEY_CONFIG, PayKind, Payment } from './money';
import { DEMO_LATE_CANCELS, DEMO_TIPS } from './payouts';
import { dateLabel, scheduleStore, serviceName } from './schedule';
import { staffLabel } from './staff';
import { TODAY_MONTH } from './today';
import { isInPlan, serviceAmount, visitsPerMonth, optionOf, BOOKABLE, type BookableServiceId } from '../pricing/services';

/**
 * The demo month's payments, built from what the app already knows: every household's plan (one payment per service
 * line), the add-ons and program sessions customers booked in the app, tips and late-cancel fees. Demo amounts; every
 * payment stays "pending" because there is no backend. Used by the Admin Money page and the partner screens.
 */
export type DemoPayment = Payment & { household: HouseholdKey | null; label: string; who: string; status: 'pending'; source: 'plan' | 'booking' | 'tip' | 'late-cancel' };

export type ReferralOf = (household: HouseholdKey) => Payment['referral'] | undefined;

const KIND: Record<BookableServiceId, PayKind> = { yard: 'yard', litter: 'litter', groom: 'groom', vet: 'vet', train: 'train' };

export function demoPayments(referralOf: ReferralOf = () => undefined): DemoPayment[] {
  const out: DemoPayment[] = [];
  for (const d of DIRECTORY) {
    const lines = BOOKABLE.filter((s) => isInPlan(d.plan, s));
    lines.forEach((s, i) => {
      const stops = s === 'yard' || s === 'litter' ? visitsPerMonth(s, optionOf(d.plan, s)) : undefined;
      out.push({
        id: `plan-${d.key}-${s}`, kind: KIND[s], amount: serviceAmount(d.plan, s), stops, firstOfMonth: i === 0, referral: referralOf(d.key),
        household: d.key, label: `${d.surname} · ${serviceName(s)}`, who: s === 'vet' ? 'Independent vet' : 'Pro', status: 'pending', source: 'plan',
      });
    });
  }
  for (const v of scheduleStore.get().visits) {
    if (!v.booking || v.booking.price <= 0 || v.date.m !== TODAY_MONTH) continue;
    out.push({
      id: `book-${v.id}`, kind: KIND[v.service], amount: v.booking.price, stops: 1, household: v.household,
      label: `${v.who.split(' · ')[0]} · ${serviceName(v.service)}${v.booking.programId ? ` (program, session ${v.booking.sessionNo})` : ' (add-on)'}`,
      who: staffLabel(v.proId), status: 'pending', source: 'booking',
    });
  }
  for (const t of DEMO_TIPS) out.push({ id: t.id, kind: 'tip', amount: t.amount, household: null, label: `Tip · ${t.label}`, who: staffLabel(t.proId), status: 'pending', source: 'tip' });
  for (const l of DEMO_LATE_CANCELS) out.push({ id: l.id, kind: 'late-cancel', amount: MONEY_CONFIG.lateCancelFee, household: null, label: `${l.label} · ${dateLabel(l.date)}`, who: staffLabel(l.proId), status: 'pending', source: 'late-cancel' });
  return out;
}
