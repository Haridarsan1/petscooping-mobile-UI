import type { Pet } from './types';

/** Fixed list a new pet picks from, in order, so the accent is stored with the pet and never changes. */
export const ACCENT_LIST: NonNullable<Pet['accent']>[] = ['peach', 'sky', 'leaf', 'purple', 'sunny', 'sand'];
export const nextAccent = (existingPets: number): NonNullable<Pet['accent']> => ACCENT_LIST[existingPets % ACCENT_LIST.length];
