import { PlanInput } from './index';

/**
 * "Find my plan" answers -> a plan. Only combines existing options at existing prices; the total always
 * comes from quotePlan. All values are demonstration pricing.
 */
export type PetsAnswer = 'dog' | 'cat' | 'both' | 'many';
export type FrequencyAnswer = 'light' | 'weekly' | 'often';
export type GroomingAnswer = 0 | 1 | 2;
export type ExtrasAnswer = 'none' | 'train' | 'vet' | 'both';

export type QuizAnswers = { pets: PetsAnswer; frequency: FrequencyAnswer; grooming: GroomingAnswer; extras: ExtrasAnswer };

export const PET_COUNTS: Record<PetsAnswer, { dogs: number; cats: number }> = {
  dog: { dogs: 1, cats: 0 },
  cat: { dogs: 0, cats: 1 },
  both: { dogs: 1, cats: 1 },
  many: { dogs: 2, cats: 2 },
};

/** yard option (visits a week) and litter option (1 = every 2 weeks, 2 = weekly, 3 = twice weekly) */
export const FREQUENCY: Record<FrequencyAnswer, { yard: number; litter: number }> = {
  light: { yard: 1, litter: 1 },
  weekly: { yard: 1, litter: 2 },
  often: { yard: 2, litter: 3 },
};

export function buildPlanFromAnswers(a: QuizAnswers): PlanInput {
  const { dogs, cats } = PET_COUNTS[a.pets];
  const f = FREQUENCY[a.frequency];
  return {
    dogs,
    cats,
    yard: dogs > 0 ? f.yard : 0,
    litter: cats > 0 ? f.litter : 0,
    groom: a.grooming,
    vet: a.extras === 'vet' || a.extras === 'both',
    // training is for dogs only
    train: dogs > 0 && (a.extras === 'train' || a.extras === 'both'),
  };
}
