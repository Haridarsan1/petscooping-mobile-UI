import { TODAY_DAY, TODAY_MONTH, TODAY_YEAR } from './today';
import { PlanInput } from '../pricing';
import { WEEKDAYS, isInPlan, nextVisit, optionOf } from '../pricing/services';
import { TodayCard } from './types';

/** Id of the Home card that announces the next litter-care visit (Milo's scheduled visit). */
export const LITTER_VISIT_CARD = 'm1';

/** Shows the household's preferred weekday on the Home next-visit card. Other cards are returned untouched. */
export function withPreferredDay(card: TodayCard, plan: PlanInput): TodayCard {
  if (card.id !== LITTER_VISIT_CARD) return card;
  const pref = plan.preferredDays?.litter;
  if (pref === undefined || !isInPlan(plan, 'litter')) return card;
  const next = nextVisit('litter', optionOf(plan, 'litter'), pref, { year: TODAY_YEAR, month: TODAY_MONTH, day: TODAY_DAY });
  if (!next) return card;
  return { ...card, meta: next.label, body: `${card.body} Your preferred day: ${WEEKDAYS[pref]}s.` };
}
