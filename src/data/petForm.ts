import { DEMO_TODAY, ageText, lifeStage, monthsSince } from './petUtils';
import type { Pet, Species } from './types';

/** Rules shared by the Add pet and Edit pet forms. Pure functions, no screen code. */
export const NAME_MAX = 14;
export const NOTES_MAX = 300;
export const WEIGHT_MIN = 2;
export const WEIGHT_MAX = 150;

export type PetPhoto = Pet['image'];
export const PHOTO_LABEL: Record<PetPhoto, string> = {
  bella: 'Golden retriever photo',
  milo: 'Tabby photo',
  pepper: 'Beagle photo',
  scout: 'Australian shepherd photo',
  rosie: 'Corgi photo',
};
/** The "from your photos" roll for a new pet. */
export const NEW_PET_PHOTOS: PetPhoto[] = ['rosie', 'scout', 'pepper'];
/** The roll for an existing pet always starts with the photo it has now. */
export const photosFor = (current?: PetPhoto): PetPhoto[] => (current && !NEW_PET_PHOTOS.includes(current) ? [current, ...NEW_PET_PHOTOS] : NEW_PET_PHOTOS);

export const BREEDS: Record<Species, string[]> = {
  dog: ['Mixed breed', 'Labrador Retriever', 'Golden Retriever', 'French Bulldog', 'German Shepherd', 'Poodle', 'Pembroke Welsh Corgi', 'Australian Shepherd', 'Beagle'],
  cat: ['Domestic Shorthair', 'Domestic Longhair', 'Maine Coon', 'Ragdoll', 'Siamese', 'Mixed breed'],
};
export const TRAITS = ['Friendly with people', 'Shy with strangers', 'Escape artist', 'Food motivated', 'Nervous with dryers', 'Reactive to other dogs', 'Loves water', 'Jumps when excited'];
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const isFutureBirthday = (year: number, month: number) => year > DEMO_TODAY.year || (year === DEMO_TODAY.year && month > DEMO_TODAY.month);

export type PetFormValues = {
  photo: PetPhoto | null;
  name: string;
  breed: string | null;
  year: number;
  month: number;
  weight: number;
  traits: string[];
  notes?: string;
};
export type PetFormErrors = Partial<Record<'photo' | 'name' | 'breed' | 'birthday' | 'weight' | 'notes', string>>;

/** Messages say what is wrong and how to fix it. An empty object means the form can be saved. */
export function petFormErrors(v: PetFormValues): PetFormErrors {
  const e: PetFormErrors = {};
  if (!v.photo) e.photo = 'Choose a photo.';
  if (!v.name.trim()) e.name = 'Enter a name.';
  else if (v.name.trim().length > NAME_MAX) e.name = `Use ${NAME_MAX} letters or fewer.`;
  if (!v.breed) e.breed = 'Choose a breed.';
  if (isFutureBirthday(v.year, v.month)) e.birthday = 'Birthday can’t be in the future.';
  if (!Number.isFinite(v.weight) || v.weight < WEIGHT_MIN || v.weight > WEIGHT_MAX) e.weight = `Weight must be between ${WEIGHT_MIN} and ${WEIGHT_MAX} lbs.`;
  if ((v.notes ?? '').length > NOTES_MAX) e.notes = `Use ${NOTES_MAX} characters or fewer.`;
  return e;
}

/** Month and year a pet was born. Seeded pets only have an age label ("9 months", "14 years"), so work it back from that. */
export function birthdayOf(pet: Pick<Pet, 'birthYear' | 'birthMonth' | 'ageLabel' | 'species'>): { year: number; month: number } {
  if (pet.birthYear && pet.birthMonth) return { year: pet.birthYear, month: pet.birthMonth };
  const m = /^(\d+)\s+(month|year)/.exec(pet.ageLabel ?? '');
  const months = m ? Number(m[1]) * (m[2] === 'year' ? 12 : 1) : pet.species === 'cat' ? 36 : 48;
  const idx = DEMO_TODAY.year * 12 + (DEMO_TODAY.month - 1) - months;
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 };
}

/** What the profile derives from a saved form: age label and life stage. */
export function derivedFromBirthday(year: number, month: number, species: Species) {
  const months = monthsSince(year, month);
  return { months, ageLabel: ageText(months), stage: lifeStage(months, species) };
}

export const profileSubtitle = (pet: Pick<Pet, 'breed' | 'ageLabel' | 'weightLbs'>) =>
  [pet.breed, pet.ageLabel, pet.weightLbs ? `${pet.weightLbs} lbs` : null].filter(Boolean).join(' · ');
