import { createStore } from './createStore';
import { EXTRA_CAT, EXTRA_DOG, GROOM_PER_SESSION, LITTER_PRICES, TRAIN_PRICE, VET_PRICE, YARD_PRICES } from '../pricing';

/**
 * A DRAFT of a new price list. It is stored separately and never touches src/pricing, so it cannot change
 * what any customer is charged in the demo. Existing subscribers keep their price until notified.
 */
export type PriceKey = 'yard1' | 'yard2' | 'yard3' | 'litter1' | 'litter2' | 'litter3' | 'extraDog' | 'extraCat' | 'groom' | 'vet' | 'train';
export type PriceList = Record<PriceKey, number>;
export const PRICE_LABELS: Record<PriceKey, string> = {
  yard1: 'Yard care · 1×/wk', yard2: 'Yard care · 2×/wk', yard3: 'Yard care · 3×/wk',
  litter1: 'Litter care · every 2 wks', litter2: 'Litter care · 1×/wk', litter3: 'Litter care · 2×/wk',
  extraDog: 'Extra dog (per month)', extraCat: 'Extra cat (per month)', groom: 'Grooming (per pet, per session)', vet: 'Home vet care (monthly)', train: 'Training (monthly)',
};
export const PRICE_KEYS = Object.keys(PRICE_LABELS) as PriceKey[];

/** The live demo prices, read from the one pricing module. */
export const currentPrices = (): PriceList => ({
  yard1: YARD_PRICES[1], yard2: YARD_PRICES[2], yard3: YARD_PRICES[3], litter1: LITTER_PRICES[1], litter2: LITTER_PRICES[2], litter3: LITTER_PRICES[3],
  extraDog: EXTRA_DOG, extraCat: EXTRA_CAT, groom: GROOM_PER_SESSION, vet: VET_PRICE, train: TRAIN_PRICE,
});

export type Draft = { version: number; effective: string; prices: PriceList; savedBy: string } | null;
export const draftStore = createStore<{ draft: Draft }>({ draft: null });
export const resetDraft = () => draftStore.set({ draft: null });

export function saveDraft(effective: string, prices: PriceList, savedBy = 'Operations admin'): Draft {
  const clean = Object.fromEntries(PRICE_KEYS.map((k) => [k, Math.max(0, Math.round(Number(prices[k]) || 0))])) as PriceList;
  const draft: Draft = { version: (draftStore.get().draft?.version ?? 0) + 1, effective: effective.trim(), prices: clean, savedBy };
  draftStore.set({ draft });
  return draft;
}
/** Per-key change versus the live prices, for the "what changes" list. */
export const draftChanges = (d: NonNullable<Draft>) => PRICE_KEYS.filter((k) => d.prices[k] !== currentPrices()[k]).map((k) => ({ key: k, from: currentPrices()[k], to: d.prices[k] }));
