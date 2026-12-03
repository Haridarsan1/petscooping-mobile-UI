import { TODAY_ISO, addIsoDays, dm, dowOfIso, labelOfIso, shiftText } from './today';
import type {
  AddressSuggestion,
  ArrivalWindow,
  Household,
  PetProfile,
  Story,
  TodayCard,
  UpcomingVisit,
  VisitSlotDay,
} from './types';

export const DEMO_ADDRESSES: AddressSuggestion[] = [
  { line1: '1408 Bluebonnet Ln', line2: 'Austin, TX 78704' },
  { line1: '1410 Bluebonnet Ln', line2: 'Austin, TX 78704' },
  { line1: '2201 S Lamar Blvd, Apt 5', line2: 'Austin, TX 78704' },
  { line1: '512 W Mary St', line2: 'Austin, TX 78704' },
];

export const DEMO_SLOT_DAYS: VisitSlotDay[] = Array.from({ length: 6 }, (_, i) => {
  const iso = addIsoDays(TODAY_ISO, i + 1);
  return { id: `d${i + 1}`, dow: dowOfIso(iso), num: Number(iso.slice(8, 10)), label: labelOfIso(iso) };
});
export const DEMO_WINDOWS: ArrivalWindow[] = [
  { id: 'am', label: 'Morning', time: '8 – 12' },
  { id: 'pm', label: 'Afternoon', time: '12 – 5' },
];

export const DEMO_UPCOMING: UpcomingVisit[] = [
  { id: 'v1', title: 'Yard care · Bella', when: shiftText('Mon, Nov 30 · morning'), image: 'bella', ...dm(11, 30) },
  { id: 'v2', title: 'Litter care · Milo', when: shiftText('Thu, Dec 3 · 9–11 AM'), image: 'milo', ...dm(12, 3) },
  { id: 'v3', title: 'Grooming · Bella & Milo', when: shiftText('Sat, Dec 5 · afternoon'), image: 'bella', ...dm(12, 5) },
  { id: 'v4', title: 'Yard care · Bella', when: shiftText('Mon, Dec 7 · morning'), image: 'bella', ...dm(12, 7) },
  { id: 'v5', title: 'Training · Bella', when: shiftText('Wed, Dec 16 · 5 PM'), image: 'bella', ...dm(12, 16) },
];

type ProfileBase = Omit<PetProfile, 'pet'>;
export const DEMO_PROFILES: Record<string, ProfileBase> = {
  bella: {
    subtitle: 'Golden retriever · 9 months · 48 lbs',
    stageNote: 'Right now we focus on house training, first vaccines and settling in. Care adjusts automatically as Bella grows.',
    timeline: [
      { id: 'e1', tag: 'In progress', tone: 'coral', date: 'Today', title: 'Yard care visit', note: 'Your Care Pro is on the way. Live updates on Home.' },
      { id: 'e2', tag: 'Milestone', tone: 'gold', date: shiftText('Nov 25'), title: 'Bella learned “Name response”', note: 'Lesson 2 of New puppy basics completed in 4 practice sessions.' },
      { id: 'e3', tag: 'Grooming', tone: 'sage', date: shiftText('Nov 20'), title: 'Bath, brush-out and nail trim', note: 'Calm the whole session. Coat brushed and tidy.' },
      { id: 'e4', tag: 'Training', tone: 'sage', date: shiftText('Nov 14'), title: 'Trainer session 2 of 2', note: 'Great focus around treats. Homework: practice “Sit” daily.' },
      { id: 'e5', tag: 'Home vet', tone: 'sage', date: shiftText('Nov 2'), title: 'Wellness exam', note: 'Puppy vaccine series updated by an independent licensed veterinarian.' },
      { id: 'e6', tag: 'Welcome', tone: 'neutral', date: shiftText('Oct 18'), title: 'Bella joined PawKeep', note: 'Starter plan and New puppy basics path set up.' },
    ],
    temperament: [
      { label: 'Friendly with people', tone: 'sage' },
      { label: 'Jumps when excited', tone: 'gold' },
      { label: 'Food motivated', tone: 'sage' },
    ],
    careNotes: 'Side gate latch sticks, push firmly. Bella stays inside during yard visits.',
    household: [
      { name: 'Maya Rivera', role: 'Account owner' },
      { name: 'Alex Rivera', role: 'Household member' },
    ],
  },
  milo: {
    subtitle: 'Tabby · Adult',
    stageNote: 'Milo is in Adult mode: steady routines, litter care and gentle enrichment lessons.',
    timeline: [
      { id: 'm1', tag: 'Scheduled', tone: 'coral', date: shiftText('Thu, Dec 3'), title: 'Litter care visit', note: 'Weekly scoop, refill and box wash.' },
      { id: 'm2', tag: 'Litter care', tone: 'sage', date: shiftText('Nov 24'), title: 'Fresh box, happy cat', note: 'Box washed and refilled. Milo supervised from the sofa.' },
      { id: 'm3', tag: 'Welcome', tone: 'neutral', date: shiftText('Oct 18'), title: 'Milo joined PawKeep', note: 'Starter plan set up.' },
    ],
    temperament: [{ label: 'Calm', tone: 'sage' }],
    careNotes: 'No notes yet. Add anything your Care Pro should know before a visit.',
    household: [{ name: 'Maya Rivera', role: 'Account owner' }],
  },
};

/** Demo household. Every value here is demonstration data. */
export const DEMO_HOUSEHOLD: Household = {
  owner: { id: 'own_001', firstName: 'Maya', lastName: 'Rivera', email: 'maya@example.com' },
  pets: [
    { id: 'bella', name: 'Bella', species: 'dog', stage: 'young', breed: 'Golden retriever', image: 'bella', ageLabel: '9 months' },
    { id: 'milo', name: 'Milo', species: 'cat', stage: 'adult', breed: 'Tabby', image: 'milo' },
  ],
};

/** Demo coverage. Not real service areas. */
export const DEMO_ZIPS: Record<string, string> = {
  '78701': 'Austin, TX',
  '78704': 'Austin, TX',
  '80202': 'Denver, CO',
  '98101': 'Seattle, WA',
  '94103': 'San Francisco, CA',
  '60601': 'Chicago, IL',
  '30309': 'Atlanta, GA',
  '75201': 'Dallas, TX',
  '28202': 'Charlotte, NC',
  '85004': 'Phoenix, AZ',
};

export const DEMO_RINGS: Record<string, { learn: number; care: number; play: number }> = {
  bella: { learn: 0.6, care: 0.85, play: 0.4 },
  milo: { learn: 0.3, care: 0.7, play: 0.25 },
};

export const DEMO_CARDS: Record<string, TodayCard[]> = {
  bella: [
    { id: 'b1', tag: 'Live now', meta: 'Yard care', title: 'Your Care Pro is 8 min away', body: 'Follow along on the map and get a photo report when it’s done.', cta: 'Track visit', href: '/visits/v_001', theme: 'dark' },
    { id: 'b2', tag: 'Lesson · 3 min', meta: '3 of 8', title: 'Teach “Sit” today', body: 'Animated steps, a quick check, then practice together.', cta: 'Start lesson', href: '/care/lesson/sit', theme: 'sage' },
    { id: 'b3', tag: 'Reminder', meta: shiftText('Sun, Nov 29'), title: 'Heartworm reminder', body: 'From your vet’s schedule. Log it when given and Bella’s Care ring fills.', cta: 'Open wallet', href: '/health', theme: 'gold' },
    { id: 'b4', tag: 'Did you know', meta: 'Puppy tip', title: 'Short sessions win', body: 'Two-minute training bursts keep puppies keen and learning faster.', cta: 'More tips', href: '/care/lesson/sit', theme: 'pink' },
  ],
  milo: [
    { id: 'm1', tag: 'Scheduled', meta: shiftText('Thu, Dec 3'), title: 'Litter care visit', body: 'Weekly scoop, refill and box wash. We’ll text you when we’re on the way.', cta: 'View visit', href: '/visits/v_002', theme: 'dark' },
    { id: 'm2', tag: 'Lesson · 4 min', meta: '2 of 5', title: 'Reading tail signals', body: 'Swipe through real cat poses and learn what Milo is telling you.', cta: 'Start lesson', href: '/care/body-language', theme: 'sage' },
    { id: 'm3', tag: 'Reminder', meta: shiftText('Tue, Dec 1'), title: 'Flea & tick reminder', body: 'From your vet’s schedule. Log it when given to keep Milo’s Care ring full.', cta: 'Open wallet', href: '/health', theme: 'gold' },
  ],
};

export const DEMO_STORIES: Story[] = [
  { id: 's1', label: 'Tip of the week', image: 'rosie', who: 'PawKeep Care', when: 'This week', tag: 'Winter care tip', title: 'Wipe paws after walks', body: 'Salted winter sidewalks can irritate paws. A quick wipe at the door helps.', alt: 'Corgi puppy looking up', seen: false },
  { id: 's2', label: 'Lesson win', image: 'bella', who: 'Bella', when: shiftText('Nov 25'), tag: 'Milestone', title: 'Bella learned her name', body: 'Name response mastered in 4 short sessions. Passport stamp earned.', alt: 'Bella the puppy', seen: false },
  { id: 's3', label: 'Milo', image: 'milo', who: 'Milo', when: shiftText('Nov 24'), tag: 'Litter care', title: 'Fresh box, happy cat', body: 'Box washed and refilled. Milo supervised from the sofa.', alt: 'Milo the cat on a sofa', seen: true },
];

/** Mon..Sun; Friday is "today". Rest days count, so the rhythm never resets. */
export const DEMO_WEEK = [
  { day: 'M', done: true, today: false },
  { day: 'T', done: true, today: false },
  { day: 'W', done: false, today: false },
  { day: 'T', done: true, today: false },
  { day: 'F', done: true, today: true },
  { day: 'S', done: false, today: false },
  { day: 'S', done: false, today: false },
];

/** The household's demo ZIP (the demo address is in Austin). Coverage is read from DEMO_ZIPS. */
export const DEMO_HOME_ZIP = '78704';

/* ------------------------------- Lee household ------------------------------- */

/** Ruth Lee's household: one senior beagle. The farewell scenario belongs to this household. */
export const DEMO_LEE_HOUSEHOLD: Household = {
  owner: { id: 'own_002', firstName: 'Ruth', lastName: 'Lee', email: 'ruth@example.com' },
  pets: [
    { id: 'pepper', name: 'Pepper', species: 'dog', stage: 'senior', breed: 'Beagle', image: 'pepper', ageLabel: '14 years', weightLbs: 24 },
  ],
};

/** Sam Carter, a new owner: one 4-month-old puppy, nothing set up yet. Birthday is relative to today so the age is always right. */
const JUNO_BORN = addIsoDays(TODAY_ISO, -122);
export const DEMO_CARTER_HOUSEHOLD: Household = {
  owner: { id: 'own_003', firstName: 'Sam', lastName: 'Carter', email: 'sam@example.com' },
  pets: [
    { id: 'juno', name: 'Juno', species: 'dog', stage: 'young', breed: 'Australian shepherd', image: 'scout', ageLabel: '4 months', birthYear: Number(JUNO_BORN.slice(0, 4)), birthMonth: Number(JUNO_BORN.slice(5, 7)) },
  ],
};

export type DemoHouseholdId = 'rivera' | 'lee' | 'carter';
export const DEMO_HOUSEHOLDS: Record<DemoHouseholdId, Household> = { rivera: DEMO_HOUSEHOLD, lee: DEMO_LEE_HOUSEHOLD, carter: DEMO_CARTER_HOUSEHOLD };

DEMO_PROFILES.pepper = {
  subtitle: 'Beagle · Senior · 14 years · 24 lbs',
  stageNote: 'Senior mode: gentle routines, comfort lessons and wellness check-ins. Care adjusts as Pepper’s needs change.',
  timeline: [
    { id: 'p1', tag: 'Scheduled', tone: 'coral', date: shiftText('Dec 8'), title: 'Wellness check-in', note: 'A home visit with an independent licensed veterinarian. Share anything you’ve noticed.' },
    { id: 'p2', tag: 'Lesson', tone: 'gold', date: shiftText('Nov 24'), title: 'Comfortable resting spots', note: 'Lesson 1 of Senior comfort completed.' },
    { id: 'p3', tag: 'Grooming', tone: 'sage', date: shiftText('Nov 18'), title: 'Gentle bath and brush', note: 'Shorter session, warm towels, no dryer. Pepper stayed relaxed.' },
    { id: 'p4', tag: 'Home vet', tone: 'sage', date: shiftText('Jun 9'), title: 'Senior wellness exam', note: 'Notes shared by an independent licensed veterinarian.' },
    { id: 'p5', tag: 'Welcome', tone: 'neutral', date: shiftText('Mar 2'), title: 'Pepper joined PawKeep', note: 'Senior comfort path and gentler grooming set up.' },
  ],
  temperament: [
    { label: 'Gentle with people', tone: 'sage' },
    { label: 'Stiff on stairs', tone: 'gold' },
    { label: 'Hard of hearing', tone: 'gold' },
  ],
  careNotes: 'Use the ramp at the back door. Approach from the front so Pepper isn’t startled. Short, gentle sessions only.',
  household: [{ name: 'Ruth Lee', role: 'Account owner' }],
};

DEMO_RINGS.pepper = { learn: 0.4, care: 0.9, play: 0.2 };

DEMO_CARDS.pepper = [
  { id: 'p0', tag: 'Weekly check-in', meta: '1 minute', title: 'How is Pepper this week?', body: 'Four gentle questions about moving, eating, resting and comfort. Your care team sees your answers.', cta: 'Start check-in', href: '/wellness', theme: 'sage' },
  { id: 'p1', tag: 'Reminder', meta: shiftText('Tue, Dec 8'), title: 'Wellness check-in coming up', body: 'A home visit with an independent licensed veterinarian. Note anything new about appetite, sleep or stiffness.', cta: 'Open wallet', href: '/health', theme: 'gold' },
  { id: 'p2', tag: 'Lesson · 4 min', meta: '2 of 5', title: 'Gentle play for older legs', body: 'Short, low-impact play that keeps Pepper moving and comfortable.', cta: 'Start lesson', href: '/care/lesson/gentle-play', theme: 'sage' },
  { id: 'p3', tag: 'Grooming', meta: shiftText('Sat, Dec 5'), title: 'Gentler grooming for Pepper', body: 'Shorter sessions, warm towels and no dryer, so grooming stays calm.', cta: 'See grooming', href: '/services/groom', theme: 'pink' },
  { id: 'p4', tag: 'Did you know', meta: 'Senior tip', title: 'Warm beds help stiff joints', body: 'A thick, warm bed away from drafts makes mornings easier for older dogs.', cta: 'More tips', href: '/care/lesson/gentle-play', theme: 'dark' },
];

export const DEMO_STORIES_LEE: Story[] = [
  { id: 'ls1', label: 'Tip of the week', image: 'rosie', who: 'PawKeep Care', when: 'This week', tag: 'Winter care tip', title: 'Wipe paws after walks', body: 'Salted winter sidewalks can irritate paws. A quick wipe at the door helps.', alt: 'Corgi puppy looking up', seen: false },
  { id: 'ls2', label: 'Pepper', image: 'pepper', who: 'Pepper', when: shiftText('Nov 24'), tag: 'Senior comfort', title: 'A cozy spot found', body: 'Comfortable resting spots lesson done. Pepper approved the new bed.', alt: 'Pepper, a beagle, looking up softly', seen: false },
];

export const DEMO_UPCOMING_LEE: UpcomingVisit[] = [
  { id: 'l1', title: 'Yard care · Pepper', when: shiftText('Mon, Nov 30 · morning'), image: 'pepper', ...dm(11, 30) },
  { id: 'l2', title: 'Grooming · Pepper', when: shiftText('Sat, Dec 5 · morning'), image: 'pepper', ...dm(12, 5) },
  { id: 'l3', title: 'Wellness check-in · Pepper', when: shiftText('Tue, Dec 8 · afternoon'), image: 'pepper', ...dm(12, 8) },
];
