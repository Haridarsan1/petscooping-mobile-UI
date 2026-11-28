import { SERVICE_SPECIES, ServiceId } from '../pricing/services';

/**
 * Demonstration copy for each service. No prices live here: prices come from src/pricing only.
 * FAQ answers only restate rules already in HANDOFF.md and the existing screens.
 */
export type ServiceImageKey = 'yardBefore' | 'yardAfter' | 'litter' | 'groomDog' | 'groomCat' | 'vet' | 'trainCat' | 'trainDog' | 'farewell';

export type ServiceContent = {
  id: ServiceId;
  name: string;
  /** one-line promise shown on cards */
  promise: string;
  species: ('dog' | 'cat')[];
  /** shown for "what you can choose", e.g. frequency */
  optionTitle?: string;
  hero: ServiceImageKey;
  heroAlt: string;
  /** optional second photo (e.g. before / after) */
  second?: { image: ServiceImageKey; alt: string };
  bookable: boolean;
  /** vet care must always carry the independent-licensed-veterinarian note */
  vetNote: boolean;
  steps: { title: string; body: string }[];
  included: string[];
  notIncluded: string[];
  sampleReport: string[];
  faqs: { q: string; a: string }[];
  /** tints for badges and accents (existing brand tokens) */
  tint: { bg: string; ink: string };
};

export const VET_NOTE = 'Clinical care is provided by independent licensed veterinarians. PawKeep coordinates the visit.';

const COMMON_FAQS = {
  weather: { q: 'What if the weather is bad?', a: 'Visits that can’t go ahead are moved to the next free slot, and you get one message with the new time.' },
  notHome: { q: 'Do I need to be home?', a: 'Not if you’ve set access notes. Your Care Pro sees your gate or lockbox code only during the visit, and every view is logged.' },
  notes: { q: 'Will my Care Pro know about my pet?', a: 'Yes. Pet notes and temperament, like “jumps when excited”, are shown to your Care Pro before every visit.' },
  skip: { q: 'Can I skip, pause or cancel?', a: 'Yes, online from Manage plan. How skips, pauses and cancellations affect billing is set by the service agreement.' },
  pricing: { q: 'Are these prices final?', a: 'No. All prices here are demonstration pricing. Final rates and terms are set in the service agreement.' },
};

export const SERVICES: ServiceContent[] = [
  {
    id: 'yard',
    name: 'Yard waste removal',
    promise: 'A clean yard, with a gate photo every visit.',
    species: SERVICE_SPECIES.yard,
    optionTitle: 'How often?',
    hero: 'yardAfter',
    heroAlt: 'A dog in a sunny garden after a yard visit',
    second: { image: 'yardBefore', alt: 'A dog waiting in the garden' },
    bookable: true,
    vetNote: false,
    tint: { bg: '#EBF3EC', ink: '#3F5642' },
    steps: [
      { title: 'On the way', body: 'You get a heads-up when your Care Pro leaves for your address.' },
      { title: 'Check in', body: 'Your Care Pro checks in at the address, which unlocks your gate notes.' },
      { title: 'Walk the yard', body: 'Front, back and side yard are walked so nothing is missed.' },
      { title: 'Collect and bag', body: 'Waste is bagged and taken off-site.' },
      { title: 'Close the gate', body: 'The gate is latched as you noted.' },
      { title: 'Photo report', body: 'A yard-after photo and a gate-closed photo land in your report.' },
    ],
    included: ['Waste removal across the yard', 'Gate-closed photo every visit', 'Photo report after each visit', 'Your gate notes followed'],
    notIncluded: ['Lawn care or landscaping', 'Waste inside the home', 'Walking or sitting your pet'],
    sampleReport: ['Back lawn and side yard cleared.', 'Side gate latched; pushed firmly as noted.', 'Your dog stayed inside and watched from the window.'],
    faqs: [
      { q: 'Does my dog need to be inside?', a: 'That’s your choice at checkout. Many households keep pets inside during yard visits, and your Care Pro sees that note.' },
      COMMON_FAQS.weather, COMMON_FAQS.notHome, COMMON_FAQS.pricing,
    ],
  },
  {
    id: 'litter',
    name: 'Litter box care',
    promise: 'Scooped, refilled and washed, without the chore.',
    species: SERVICE_SPECIES.litter,
    optionTitle: 'How often?',
    hero: 'litter',
    heroAlt: 'A tabby cat sitting calmly on a staircase',
    bookable: true,
    vetNote: false,
    tint: { bg: '#FDF6E2', ink: '#7A5A0E' },
    steps: [
      { title: 'Heads-up', body: 'You’re notified when your Care Pro is on the way.' },
      { title: 'Quiet arrival', body: 'Cats hide, so your Care Pro keeps it calm and never chases.' },
      { title: 'Scoop', body: 'The box is scooped and the waste taken off-site.' },
      { title: 'Wash and refill', body: 'The box is washed and refilled.' },
      { title: 'Photo report', body: 'A photo of the boxes after is added to your report.' },
    ],
    included: ['Scooping', 'Box wash and refill', 'Photo report after each visit', 'Your access notes followed'],
    notIncluded: ['Deep-cleaning the room', 'Replacing the litter box', 'Veterinary advice'],
    sampleReport: ['Box scooped, washed and refilled.', 'Your cat supervised from the sofa.', 'Door locked on the way out.'],
    faqs: [
      { q: 'My cat is shy. Is that okay?', a: 'Yes. Temperament notes like “hides from strangers” are shown to your Care Pro before every visit.' },
      COMMON_FAQS.notHome, COMMON_FAQS.weather, COMMON_FAQS.pricing,
    ],
  },
  {
    id: 'groom',
    name: 'Grooming at home',
    promise: 'Bath, brush and nails, no car ride.',
    species: SERVICE_SPECIES.groom,
    optionTitle: 'Sessions a month',
    hero: 'groomDog',
    heroAlt: 'A golden retriever puppy running across the grass',
    second: { image: 'groomCat', alt: 'A fluffy cat looking calm' },
    bookable: true,
    vetNote: false,
    tint: { bg: '#FBE9EC', ink: '#A73048' },
    steps: [
      { title: 'Settle in', body: 'A short sniff-and-treat time first, at your pet’s pace.' },
      { title: 'Brush-out', body: 'A gentle brush-out before the bath.' },
      { title: 'Bath', body: 'Bath and towel dry. Pets who dislike dryers are noted.' },
      { title: 'Nails', body: 'A calm nail trim.' },
      { title: 'Photo report', body: 'A freshly groomed photo is added to your report.' },
    ],
    included: ['Bath and brush-out', 'Nail trim', 'Photo report after each visit', 'Your pet’s notes followed'],
    notIncluded: ['Medical treatment', 'Services for pets that are unwell', 'Veterinary advice'],
    sampleReport: ['Bath, brush-out and nail trim.', 'Calm the whole session.', 'Coat looking healthy.'],
    faqs: [
      { q: 'Which pets is it for?', a: 'Dogs and cats. Price is per eligible pet per session.' },
      { q: 'My pet is nervous with dryers.', a: 'Add it to your pet notes. Your Care Pro sees it before the visit.' },
      COMMON_FAQS.notes, COMMON_FAQS.pricing,
    ],
  },
  {
    id: 'vet',
    name: 'Home vet care',
    promise: 'Check-ups and vet chat, at home.',
    species: SERVICE_SPECIES.vet,
    hero: 'vet',
    heroAlt: 'A cat looking up, curious',
    bookable: true,
    vetNote: true,
    tint: { bg: '#EBF3EC', ink: '#3F5642' },
    steps: [
      { title: 'Book the exam', body: 'We coordinate a quarterly home exam with an independent licensed veterinarian.' },
      { title: 'Prepare', body: 'We share your pet’s notes and health wallet with the veterinarian.' },
      { title: 'Home exam', body: 'The independent licensed veterinarian examines your pet at home.' },
      { title: 'Notes and records', body: 'Exam notes arrive in your health wallet.' },
      { title: 'Vet chat', body: 'Questions between visits go through your Care Coordinator.' },
    ],
    included: ['Quarterly home exam', 'Vet chat through your Care Coordinator', 'Records in your health wallet', 'Vaccine reminders'],
    notIncluded: ['Emergency care', 'Treatment beyond the exam'],
    sampleReport: ['Wellness exam notes added to the health wallet.', 'Vaccine series status updated.', 'Next exam date set.'],
    faqs: [
      { q: 'Who provides the clinical care?', a: 'Independent licensed veterinarians. PawKeep coordinates the visit and keeps your records together.' },
      { q: 'What if it’s an emergency?', a: 'Call an emergency vet now. This service is not an emergency service.' },
      COMMON_FAQS.notHome, COMMON_FAQS.pricing,
    ],
  },
  {
    id: 'train',
    name: 'Training',
    promise: 'Two sessions a month, plus lessons in the app.',
    species: SERVICE_SPECIES.train,
    optionTitle: 'Sessions',
    hero: 'trainDog',
    heroAlt: 'An Australian shepherd looking happy',
    bookable: true,
    vetNote: false,
    tint: { bg: '#FBE9EC', ink: '#A73048' },
    steps: [
      { title: 'Meet and plan', body: 'Your trainer reads your pet’s notes and sets small goals.' },
      { title: 'Warm-up', body: 'A short settle-in so your dog is relaxed.' },
      { title: 'Practise', body: 'Short, positive sessions of about an hour, with treats.' },
      { title: 'Homework', body: 'You get a simple task, like practising “Sit” daily.' },
      { title: 'Report', body: 'Notes and the next lesson are added to the app.' },
    ],
    included: ['Two 60-minute sessions a month', 'Animated lessons in the app', 'Trainer notes after each session', 'Trainer replies in chat'],
    notIncluded: ['Behaviour or medical diagnosis', 'Services for cats (training is for dogs)'],
    sampleReport: ['Trainer session 2 of 2.', 'Great focus around treats.', 'Homework: practise “Sit” daily.'],
    faqs: [
      { q: 'Is training for cats?', a: 'No. Training is for dogs only. Cats can still use the lessons in the Care tab.' },
      { q: 'What happens between sessions?', a: 'Short animated lessons in the Care tab, and your trainer can reply in chat.' },
      COMMON_FAQS.notes, COMMON_FAQS.pricing,
    ],
  },
  {
    id: 'farewell',
    name: 'Farewell care',
    promise: 'Calm, unhurried support when the time comes.',
    species: SERVICE_SPECIES.farewell,
    hero: 'farewell',
    heroAlt: 'Pepper, a beagle, looking up softly',
    bookable: false,
    vetNote: true,
    tint: { bg: '#EBF3EC', ink: '#3F5642' },
    steps: [
      { title: 'Talk it through', body: 'Share your pet’s needs and your wishes, at your pace.' },
      { title: 'A gentle visit at home', body: 'Arranged with an independent licensed veterinarian.' },
      { title: 'Aftercare, explained simply', body: 'We walk you through the options so you can choose calmly.' },
      { title: 'Remembering', body: 'A memory page and grief support, whenever you want them.' },
    ],
    included: ['A Care Coordinator to guide you', 'Reminders and promotions paused for your pet', 'A memory page', 'Pet-loss support resources'],
    notIncluded: [],
    sampleReport: [],
    faqs: [
      { q: 'Is this something I buy?', a: 'No. It’s care, not a product. There’s no price and nothing to add to your plan. Your Care Coordinator will talk it through with you.' },
      { q: 'What changes in the app?', a: 'Celebrations, promotions and reminders for that pet are switched off. Nothing is cancelled without you.' },
      { q: 'Who provides the veterinary care?', a: 'Independent licensed veterinarians.' },
    ],
  },
];

export const BOOKABLE_SERVICES = SERVICES.filter((s) => s.bookable);
export const serviceById = (id: string) => SERVICES.find((s) => s.id === id);

/** Demo next-visit labels, shown only when the service is in the plan. */
export const NEXT_VISIT: Partial<Record<ServiceId, string>> = {
  yard: 'Mon, Nov 30',
  litter: 'Thu, Dec 3',
  groom: 'Sat, Dec 5',
  vet: 'Sat, Dec 12',
  train: 'Wed, Dec 16',
};

export const HOW_IT_WORKS = [
  { title: 'Choose', body: 'Pick services for each pet, or start from a preset.' },
  { title: 'Schedule', body: 'Choose a first visit day and arrival window.' },
  { title: 'We visit', body: 'Your Care Pro arrives with your notes in hand.' },
  { title: 'Photo report', body: 'You get photos and notes after every visit.' },
];

/** One brand colour per bookable service, used by the plan breakdown bar and calendar dots. */
export const SERVICE_COLOR: Record<'yard' | 'litter' | 'groom' | 'vet' | 'train', string> = {
  yard: '#78927B',
  litter: '#D4A338',
  groom: '#C2415B',
  vet: '#3F5642',
  train: '#232326',
};
