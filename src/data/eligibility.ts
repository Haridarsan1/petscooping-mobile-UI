import { ServiceId, isEligible } from '../pricing/services';
import type { Pet } from './types';

const SPECIES_ONLY: Partial<Record<ServiceId, string>> = {
  yard: 'dogs only',
  train: 'dogs only',
  litter: 'cats only',
};

const join = (names: string[]) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

/**
 * Who a service applies to, and why not. `pets` is the current filter (everyone, or one pet).
 * Ineligible pets are excluded and the reason says why.
 */
export function eligibility(serviceId: ServiceId, serviceName: string, pets: Pet[]) {
  const eligible = pets.filter((p) => isEligible(serviceId, p.species));
  const excluded = pets.filter((p) => !isEligible(serviceId, p.species));
  const only = SPECIES_ONLY[serviceId];
  let reason: string | null = null;
  let note: string | null = null;
  if (pets.length > 0 && eligible.length === 0 && only) {
    const sp = excluded[0].species;
    const plural = excluded.length > 1;
    reason = `${serviceName} is for ${only}. ${join(excluded.map((p) => p.name))} ${plural ? 'are' : 'is'} ${plural ? `${sp}s` : `a ${sp}`}.`;
  } else if (eligible.length > 0 && excluded.length > 0 && only) {
    const sp = excluded[0].species;
    note = `For ${join(eligible.map((p) => p.name))}. ${join(excluded.map((p) => p.name))} ${excluded.length > 1 ? `are ${sp}s` : `is a ${sp}`}, so ${excluded.length > 1 ? 'they are' : 'it is'} not included.`;
  }
  return { eligible, excluded, reason, note, isEligibleForAny: eligible.length > 0 };
}
