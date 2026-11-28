import type { QuizAnswers } from '../pricing/quiz';

/** Questions for "Find my plan". No prices here: totals come from the pricing engine. */
export type QuizOption = { value: string | number; label: string; hint: string; dogsOnly?: boolean };
export type QuizQuestion = {
  key: keyof QuizAnswers;
  title: string;
  sub: string;
  options: QuizOption[];
};

export const QUIZ: QuizQuestion[] = [
  {
    key: 'pets',
    title: 'Who’s at home?',
    sub: 'Pick the closest match. You can fine-tune pets later.',
    options: [
      { value: 'dog', label: 'A dog', hint: 'One dog' },
      { value: 'cat', label: 'A cat', hint: 'One cat' },
      { value: 'both', label: 'A dog and a cat', hint: 'Like Bella and Milo' },
      { value: 'many', label: 'A few of each', hint: 'Two dogs and two cats' },
    ],
  },
  {
    key: 'frequency',
    title: 'How often would you like yard or litter help?',
    sub: 'Yard care is for dogs, litter care is for cats.',
    options: [
      { value: 'light', label: 'A light touch', hint: 'Yard once a week, litter every 2 weeks' },
      { value: 'weekly', label: 'Weekly', hint: 'Yard and litter once a week' },
      { value: 'often', label: 'Often', hint: 'Yard twice a week, litter twice a week' },
    ],
  },
  {
    key: 'grooming',
    title: 'Grooming at home?',
    sub: 'Bath, brush and nails, no car ride. Dogs and cats.',
    options: [
      { value: 0, label: 'Not right now', hint: 'You can add it any time' },
      { value: 1, label: 'Once a month', hint: 'One session a month per pet' },
      { value: 2, label: 'Twice a month', hint: 'Two sessions a month per pet' },
    ],
  },
  {
    key: 'extras',
    title: 'Anything else for your pets?',
    sub: 'Training is for dogs. Vet care is provided by independent licensed veterinarians.',
    options: [
      { value: 'none', label: 'Not now', hint: 'Keep it simple' },
      { value: 'train', label: 'Training', hint: 'Two sessions a month, for dogs', dogsOnly: true },
      { value: 'vet', label: 'Home vet care', hint: 'Check-ups and vet chat at home' },
      { value: 'both', label: 'Training and vet care', hint: 'Both, for your dog', dogsOnly: true },
    ],
  },
];
