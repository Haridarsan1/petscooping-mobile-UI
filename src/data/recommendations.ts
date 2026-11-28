import { PlanInput } from '../pricing';
import { BookableServiceId, isEligible, isInPlan } from '../pricing/services';
import type { Pet } from './types';

/**
 * "Recommended for your household": simple, explainable rules from species and life stage.
 * Every recommendation says WHY and only suggests services the pet is eligible for.
 * No health claims: vet care is always "independent licensed veterinarians".
 */
export type Recommendation = {
  id: string;
  petId: string;
  petName: string;
  petImage: Pet['image'];
  serviceId: BookableServiceId;
  title: string;
  why: string;
  inPlan: boolean;
};

type Rule = { service: BookableServiceId; applies: (p: Pet) => boolean; why: (p: Pet) => string; priority: number };

const age = (p: Pet) => (p.ageLabel ? `${p.name} is ${p.ageLabel}` : p.stage === 'young' ? `${p.name} is new to the family` : p.stage === 'senior' ? `${p.name} is a senior` : `${p.name} is an adult`);

const RULES: Rule[] = [
  { service: 'train', applies: (p) => p.species === 'dog' && p.stage === 'young', priority: 0, why: (p) => `${age(p)}: training builds good habits early.` },
  { service: 'yard', applies: (p) => p.species === 'dog', priority: 2, why: (p) => `${p.name} uses the yard, so a weekly clean-up keeps it fresh with a gate photo every visit.` },
  { service: 'litter', applies: (p) => p.species === 'cat', priority: 1, why: (p) => `${p.name} is a cat: litter care takes the scooping, refilling and box wash off your list.` },
  { service: 'vet', applies: (p) => p.stage === 'young' || p.stage === 'senior', priority: 1, why: (p) => `${age(p)}: regular check-ups with an independent licensed veterinarian help keep records in one place.` },
  { service: 'groom', applies: () => true, priority: 3, why: (p) => `${p.name} gets groomed at home, so there is no car ride to plan around.` },
  { service: 'vet', applies: (p) => p.stage === 'adult', priority: 4, why: (p) => `Quarterly exams from independent licensed veterinarians keep ${p.name}’s records in one place.` },
];

export function recommend(pets: Pet[], plan: PlanInput): Recommendation[] {
  const out: (Recommendation & { priority: number })[] = [];
  for (const pet of pets) {
    const seen = new Set<BookableServiceId>();
    for (const r of RULES) {
      if (seen.has(r.service) || !isEligible(r.service, pet.species) || !r.applies(pet)) continue;
      seen.add(r.service);
      out.push({
        id: `${pet.id}-${r.service}`,
        petId: pet.id,
        petName: pet.name,
        petImage: pet.image,
        serviceId: r.service,
        title: r.service,
        why: r.why(pet),
        inPlan: isInPlan(plan, r.service),
        priority: r.priority,
      });
    }
  }
  // Ideas not yet in the plan first, then by priority.
  return out
    .sort((a, b) => Number(a.inPlan) - Number(b.inPlan) || a.priority - b.priority)
    .map(({ priority: _p, ...rest }) => rest);
}
