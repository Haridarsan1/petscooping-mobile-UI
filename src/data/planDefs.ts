import { GROOM_PER_SESSION, PlanInput } from '../pricing';
import { BOOKABLE, BookableServiceId, PER_PET_SERVICES, PLAN_LABELS, householdCanUse } from '../pricing/services';
import { ServiceContent, serviceById } from './servicesContent';

/**
 * What the plan builder needs to draw one service card. Names, species notes, icons, tints and
 * descriptions all come from servicesContent; labels and the per-pet flag come from src/pricing.
 */
export type PlanDef = {
  key: BookableServiceId;
  name: string;
  short: string;
  desc: string;
  species: string;
  ok: boolean;
  need: string;
  labels: string[];
  icon: string;
  tint: string;
  ink: string;
  perPet: boolean;
};

const descFor = (s: ServiceContent) => (s.id === 'groom' ? `$${GROOM_PER_SESSION} ${s.planDesc}` : s.planDesc);

export function planDefs(plan: Pick<PlanInput, 'dogs' | 'cats'>): PlanDef[] {
  return BOOKABLE.map((id) => {
    const s = serviceById(id)!;
    return {
      key: id,
      name: s.name,
      short: s.short,
      desc: descFor(s),
      species: s.speciesNote,
      ok: householdCanUse(id, plan),
      need: s.needsPet,
      labels: PLAN_LABELS[id],
      icon: s.icon,
      tint: s.tint.bg,
      ink: s.tint.ink,
      perPet: PER_PET_SERVICES.includes(id),
    };
  });
}
