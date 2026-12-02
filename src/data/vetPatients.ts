import { directoryFor } from './households';
import { HouseholdId } from './accounts';
import { visitsForPro } from './schedule';
import { householdOfPet, petName, profileOf } from './petRecords';
import type { Pet } from './types';

/** A vet's patients are the pets on their own visits (and only pets that have records in this demo). Permission is by assignment. */
export type Patient = { petId: string; name: string; household: HouseholdId; image?: Pet['image']; subtitle: string };
export function patientsFor(proId: string): Patient[] {
  const ids = [...new Set(visitsForPro(proId).filter((v) => v.service === 'vet').map((v) => v.petId).filter((x): x is string => !!x))];
  return ids.filter((id) => !!profileOf(id)).map((id) => {
    const h = householdOfPet(id) as HouseholdId;
    const pet = directoryFor(h)?.pets.find((p) => p.id === id);
    return { petId: id, name: petName(id), household: h, image: pet?.image, subtitle: pet ? `${pet.breed} · ${pet.stage}` : 'Pet' };
  });
}
export const isAssigned = (proId: string, petId: string) => patientsFor(proId).some((p) => p.petId === petId);
