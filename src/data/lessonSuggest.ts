import type { Species } from './types';

/** The one lesson Home and Care suggest for a pet. A lesson is a suggestion from the care content, never a score. */
export type Suggestion = { slug: string; title: string; min: number; href: string; path: 'puppy' | 'senior' | 'body' };

const BY_PET: Record<string, Suggestion> = {
  bella: { slug: 'sit', title: 'Teach “Sit”', min: 3, href: '/care/lesson/sit', path: 'puppy' },
  pepper: { slug: 'gentle-play', title: 'Gentle play', min: 4, href: '/care/lesson/gentle-play', path: 'senior' },
  juno: { slug: 'sit', title: 'Teach “Sit”', min: 3, href: '/care/lesson/sit', path: 'puppy' },
  milo: { slug: 'body-language', title: 'Read cat body language', min: 4, href: '/care/body-language', path: 'body' },
};
export function suggestionFor(petId: string, species: Species = 'dog'): Suggestion {
  return BY_PET[petId] ?? (species === 'cat' ? BY_PET.milo : BY_PET.bella);
}
