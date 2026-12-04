import type { HouseholdId } from './accounts';
import { dm, shiftText } from './today';
import { healthHref } from './healthLinks';
import { colors } from '../theme';
/** Demonstration content for visits, health wallet, notifications and chat. */

export type VisitStep = { name: string; time: string };
export type VisitDef = {
  id: string;
  petName: string;
  petImage: 'bella' | 'milo' | 'pepper' | 'scout' | 'rosie';
  service: string;
  initialStage: number;
  steps: VisitStep[];
  heads: [string, string][];
  report: { title: string; minutes: string; summary: string; slides: string[]; badges: { label: string; path: string; color: string }[] };
  gateNote: string;
  /** the Care team ID doing the visit (shown with the Verified badge) */
  proId?: string;
};

const HEART = 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z';
const CHECK = 'M5 12.5l4.5 4.5L19 7.5';
const LOCK = 'M6 11V8a6 6 0 0 1 12 0v3M5 11h14v9H5z';

export const VISITS: Record<string, VisitDef> = {
  v_001: {
    id: 'v_001',
    petName: 'Bella',
    petImage: 'bella',
    service: 'Yard care · Today',
    initialStage: 1,
    gateNote: 'Has your gate note: push latch firmly',
    proId: 'pro-a07',
    steps: [
      { name: 'Scheduled', time: '' },
      { name: 'On the way', time: '10:22 AM' },
      { name: 'Arrived', time: '10:31 AM' },
      { name: 'Cleaning the yard', time: '10:33 AM' },
      { name: 'Completed', time: '10:52 AM' },
    ],
    heads: [
      ['Scheduled', 'Arriving around 10:30 AM'],
      ['On the way', 'About 8 minutes away'],
      ['Arrived', 'Checked in at your home'],
      ['In progress', 'Cleaning the back lawn and side yard'],
      ['All done', 'Gate closed and photo confirmed'],
    ],
    report: {
      title: 'Bella’s yard is fresh',
      minutes: '21 min',
      summary: 'Back lawn and side yard cleared. Side gate latched; pushed firmly as noted. Bella stayed inside and watched from the window.',
      slides: ['Photo · yard after', 'Photo · gate closed', 'Photo · Bella at the window'],
      badges: [
        { label: 'Yard cleared', path: CHECK, color: colors.sage },
        { label: 'Gate checked', path: LOCK, color: colors.charcoal },
        { label: 'Bella calm', path: HEART, color: colors.coral },
      ],
    },
  },
  v_002: {
    id: 'v_002',
    petName: 'Milo',
    petImage: 'milo',
    service: shiftText('Litter care · Thu, Dec 3'),
    initialStage: 0,
    gateNote: 'Has your access note on file',
    proId: 'pro-a07',
    steps: [
      { name: 'Scheduled', time: 'Booked' },
      { name: 'On the way', time: '9:05 AM' },
      { name: 'Arrived', time: '9:14 AM' },
      { name: 'Caring for the litter box', time: '9:16 AM' },
      { name: 'Completed', time: '9:34 AM' },
    ],
    heads: [
      ['Scheduled', 'Arriving between 9 and 11 AM'],
      ['On the way', 'About 8 minutes away'],
      ['Arrived', 'Checked in at your home'],
      ['In progress', 'Scooping, refilling and washing the box'],
      ['All done', 'Box washed and refilled'],
    ],
    report: {
      title: 'Milo’s box is fresh',
      minutes: '18 min',
      summary: 'Litter scooped, box washed and refilled. Milo supervised from the sofa.',
      slides: ['Photo · box after', 'Photo · Milo on the sofa'],
      badges: [
        { label: 'Box washed', path: CHECK, color: colors.sage },
        { label: 'Litter refilled', path: LOCK, color: colors.charcoal },
        { label: 'Milo calm', path: HEART, color: colors.coral },
      ],
    },
  },
};

export const VISIT_REACTIONS = (petName: string) => [
  { id: 'heart', label: 'Love it', path: HEART, color: colors.coral, thanks: 'Hearts sent. Your Care Pro will see them on their next stop.' },
  { id: 'paw', label: `${petName} says hi`, path: 'M6 7.5a2 2 0 1 1 0 .1zM10 4a2 2 0 1 1 0 .1zM14 4a2 2 0 1 1 0 .1zM18 7.5a2 2 0 1 1 0 .1zM12 10c-3 0-6 3.5-6 6.2 0 1.8 1.5 2.8 3 2.3 1-.3 2-.8 3-.8s2 .5 3 .8c1.5.5 3-.5 3-2.3C18 13.5 15 10 12 10z', color: colors.sage, thanks: `Paw-high-five sent from ${petName}.` },
  { id: 'star', label: 'Top job', path: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z', color: colors.gold, thanks: 'Top job sent. Your Care Coordinator sees every thank-you.' },
];

export type LockStage = { title: string; eta: string; sub: string; pos: number; clock: string; island: string };
export const LOCK_STAGES: LockStage[] = [
  { title: 'On the way', eta: '8 min', sub: 'Your Care Pro has your gate note.', pos: 18, clock: '10:22', island: '8 min' },
  { title: 'Almost there', eta: '2 min', sub: 'Turning onto Bluebonnet Ln.', pos: 72, clock: '10:29', island: '2 min' },
  { title: 'Cleaning the yard', eta: 'Here', sub: 'Checked in at 10:31 AM · Bella stays inside.', pos: 100, clock: '10:38', island: 'In yard' },
  { title: 'All done', eta: 'Done', sub: 'Gate closed and photographed at 10:52 AM.', pos: 100, clock: '10:52', island: 'Done' },
];

export type Vaccine = { name: string; note: string; status: string; ok: boolean };
export type Medicine = { id: 'heart' | 'flea'; name: string; note: string; aria: string };
export const HEALTH = {
  petName: 'Bella',
  petImage: 'bella' as 'bella' | 'pepper',
  subtitle: 'Golden retriever · born Feb 2026',
  stats: [['48 lbs', 'Weight'], ['2 of 3', 'Vaccines current'], [shiftText('Nov 2'), 'Last exam']] as [string, string][],
  vaccines: [
    { name: 'DHPP series', note: shiftText('Completed Nov 2 · next Nov 2027'), status: 'Up to date', ok: true },
    { name: 'Rabies', note: shiftText('Booked for home vet visit Dec 12'), status: shiftText('Due Dec 12'), ok: false },
    { name: 'Bordetella', note: shiftText('Given Oct 20 · next Apr 2027'), status: 'Up to date', ok: true },
  ] as Vaccine[],
  meds: [
    { id: 'heart', name: 'Heartworm prevention', note: shiftText('Monthly · next Fri, Nov 27'), aria: 'Heartworm reminder' },
    { id: 'flea', name: 'Flea & tick', note: shiftText('Monthly · next Tue, Dec 1'), aria: 'Flea and tick reminder' },
  ] as Medicine[],
  records: [
    { title: 'Wellness exam notes', note: shiftText('Nov 2 · from an independent licensed veterinarian') },
    { title: 'Adoption record', note: shiftText('Oct 18 · uploaded by Maya') },
  ],
};

export type NotifKind = 'van' | 'chat' | 'book' | 'shield' | 'star' | 'cloud';
export type Notif = { id: string; pet: string; household?: HouseholdId; group: 'Today' | 'Earlier'; time: string; title: string; body: string; kind: NotifKind; href: string; ring?: boolean; category: 'visit' | 'lesson' | 'health' | 'recap' | 'message' | 'info' };
export const NOTIFS: Notif[] = [
  { id: 'n1', pet: 'bella', group: 'Today', time: '10:22 AM', title: 'Your Care Pro is on the way', body: 'Yard care for Bella · about 8 minutes away.', kind: 'van', href: '/visits/v_001', ring: true, category: 'visit' },
  { id: 'n2', pet: 'bella', group: 'Today', time: '9:43 AM', title: 'New message from your trainer', body: '“Great progress on Name response this week…”', kind: 'chat', href: '/chat', category: 'message' },
  { id: 'n3', pet: 'bella', group: 'Today', time: '8:00 AM', title: 'Today’s lesson is ready', body: 'Teach “Sit” · 3 minutes · Sit Star stamp up for grabs.', kind: 'book', href: '/care/lesson/sit', category: 'lesson' },
  { id: 'n4', pet: 'milo', group: 'Earlier', time: 'Yesterday', title: 'Flea & tick reminder, Tuesday', body: 'From your vet’s schedule. Log it when given.', kind: 'shield', href: healthHref('milo', 'meds'), category: 'health' },
  { id: 'n5', pet: 'bella', group: 'Earlier', time: 'Wed', title: 'Bella’s November recap is ready', body: '9 visits, 41 practice minutes and 3 new stamps.', kind: 'star', href: '/recap', category: 'recap' },
  { id: 'n6', pet: 'milo', group: 'Earlier', time: 'Tue', title: 'Rain expected Thursday', body: 'Litter care is indoors, so Milo’s visit is unchanged.', kind: 'cloud', href: '/plan/manage', category: 'info' },
];

export const NOTIF_PREFS: [keyof import('./appState').NotifPrefs, string, string][] = [
  ['visit', 'Visit updates', 'On the way, arrived, report ready'],
  ['lesson', 'Lesson nudges', 'One gentle reminder a day, max'],
  ['health', 'Health reminders', 'Vaccines and medicines'],
  ['recap', 'Recaps and stamps', 'Monthly recap, new stamps'],
  ['quiet', 'Quiet hours', '10 PM – 7 AM, visit alerts only'],
  ['sms', 'Text messages', 'Visit updates by SMS'],
  ['promo', 'Offers and news', 'Off unless you turn it on'],
];

export type ChatRole = 'cc' | 'trainer' | 'vet' | 'pro';
export const CHAT_ROLES: Record<ChatRole, { initials: string; label: string; bg: string; fg: string }> = {
  cc: { initials: 'CC', label: 'Care Coordinator', bg: colors.sageLight, fg: colors.sageDark },
  trainer: { initials: 'TR', label: 'Trainer', bg: colors.pinkTint, fg: colors.coralPressed },
  vet: { initials: 'VT', label: 'Independent licensed veterinarian', bg: colors.goldTint, fg: colors.goldDark },
  pro: { initials: 'CP', label: 'Care Pro', bg: colors.pinkTint, fg: colors.coralPressed },
};
export type ChatKind = 'lesson' | 'slots' | 'upload';
export type ChatMsg = { id: number; from: ChatRole | 'me'; text: string; time: string; kind?: ChatKind; /** staff ID shown instead of the role label, e.g. "Pro A-07" */ by?: string };
export const CHAT_SEED: ChatMsg[] = [
  { id: 1, from: 'cc', text: 'Morning Maya! Bella’s yard visit is on its way. Anything I can help with today?', time: '9:41 AM' },
  { id: 2, from: 'trainer', text: 'Great progress on “Name response” this week. “Sit” is next; short sessions are perfect for her age.', time: '9:43 AM' },
];
export const CHAT_SLOTS = [shiftText('Fri, Dec 4 · 9–11 AM'), shiftText('Fri, Dec 4 · 2–4 PM'), shiftText('Sat, Dec 5 · 10–12')];
export const CHAT_QUICK: { key: string; label: string; who: ChatRole; text: string; kind: ChatKind }[] = [
  { key: 'leash', label: 'Bella pulls on the leash', who: 'trainer', text: 'Very common at her age! Stop walking the moment the leash goes tight, and move again when it’s loose. I’ve added a lesson for you.', kind: 'lesson' },
  { key: 'resched', label: 'Move Thursday’s visit', who: 'cc', text: 'Of course. Here are the next open times for Milo’s litter care. Pick one and I’ll confirm it.', kind: 'slots' },
  { key: 'skin', label: 'Red spot on Bella’s belly', who: 'vet', text: 'Thanks for flagging. An independent licensed veterinarian will review a photo. If it’s spreading fast, bleeding, or she seems unwell, please call an emergency vet now.', kind: 'upload' },
];

export const CHAT_QUICK_LEE: typeof CHAT_QUICK = [
  { key: 'stiff', label: 'Pepper seems stiff today', who: 'vet', text: shiftText('Thanks for flagging. Stiffness is common in senior dogs. An independent licensed veterinarian can look at it at the Dec 8 check-in. If she seems in pain or won’t stand, call an emergency vet now.'), kind: 'upload' },
  { key: 'groom', label: 'Make grooming gentler', who: 'cc', text: 'Of course. I’ve noted shorter sessions, warm towels and no dryer for Pepper’s next groom.', kind: 'slots' },
  { key: 'play', label: 'Gentle play ideas', who: 'trainer', text: 'Short, slow and low is the rule. I’ve added a gentle-play lesson for you.', kind: 'lesson' },
];

export const FAREWELL = {
  petName: 'Pepper',
  subtitle: 'Pepper · beagle · 14 years',
  steps: [
    ['Talk it through', 'Share Pepper’s needs and your wishes, at your pace.'],
    ['A gentle visit at home', 'Arranged with an independent licensed veterinarian.'],
    ['Aftercare, explained simply', 'We walk you through the options so you can choose calmly.'],
    ['Remembering Pepper', 'A memory page and grief support, whenever you want them.'],
  ] as [string, string][],
  done: [
    'Reminders and messages about Pepper are paused',
    'Celebrations in the app are off for 30 days',
    'Pepper’s visits are on hold, nothing is canceled without you',
  ],
};

/* ------------------------------- Lee household ------------------------------- */

/** Nothing has happened yet in Sam's first week, so the notification list is empty (the screen shows a friendly empty state). */
export const NOTIFS_CARTER: Notif[] = [];

export const NOTIFS_LEE: Notif[] = [
  { id: 'ln1', pet: 'pepper', household: 'lee', group: 'Today', time: '8:00 AM', title: 'Today’s lesson is ready', body: 'Gentle play for older legs · 4 minutes.', kind: 'book', href: '/care/lesson/gentle-play', category: 'lesson' },
  { id: 'ln2', pet: 'pepper', household: 'lee', group: 'Earlier', time: 'Yesterday', title: shiftText('Wellness check-in on Dec 8'), body: 'A home visit with an independent licensed veterinarian. Tap to see what to prepare.', kind: 'shield', href: healthHref('pepper'), category: 'health' },
  { id: 'ln3', pet: 'pepper', household: 'lee', group: 'Earlier', time: 'Tue', title: 'Gentler grooming booked', body: shiftText('Pepper’s grooming on Sat, Dec 5 uses warm towels and no dryer.'), kind: 'book', href: '/services/groom', category: 'info' },
];

/** Sam Carter's first week: one friendly hello from the Care Coordinator, nothing else. */
export const CHAT_SEED_CARTER: ChatMsg[] = [
  { id: 1, from: 'cc', text: 'Hi Sam, welcome to PawKeep! Your first visit for Juno is being scheduled. Ask me anything while you wait.', time: '9:00 AM' },
];

export const CHAT_SEED_LEE: ChatMsg[] = [
  { id: 1, from: 'cc', text: 'Good morning Ruth. Pepper’s comfort plan is all set. Anything I can help with today?', time: '9:20 AM' },
  { id: 2, from: 'vet', text: shiftText('Pepper’s wellness check-in is on Dec 8. An independent licensed veterinarian will visit at home, so note anything new about appetite, sleep or stiffness.'), time: '9:24 AM' },
];

export const HEALTH_LEE: typeof HEALTH = {
  petName: 'Pepper',
  petImage: 'pepper',
  subtitle: 'Beagle · Senior · 14 years',
  stats: [['24 lbs', 'Weight'], ['3 of 3', 'Vaccines current'], [shiftText('Jun 9'), 'Last exam']] as [string, string][],
  vaccines: [
    { name: 'DHPP', note: shiftText('Given Jun 9 · next Jun 2027'), status: 'Up to date', ok: true },
    { name: 'Rabies', note: shiftText('Given Jun 9 · next Jun 2027'), status: 'Up to date', ok: true },
    { name: 'Bordetella', note: shiftText('Given Jun 9 · next Dec 2027'), status: 'Up to date', ok: true },
  ] as Vaccine[],
  meds: [
    { id: 'heart', name: 'Heartworm prevention', note: shiftText('Monthly · next Fri, Nov 27'), aria: 'Heartworm reminder' },
    { id: 'flea', name: 'Joint supplement', note: 'Daily with dinner', aria: 'Joint supplement reminder' },
  ] as Medicine[],
  records: [
    { title: 'Senior wellness exam notes', note: shiftText('Jun 9 · from an independent licensed veterinarian') },
    { title: 'Wellness check-in reminder', note: shiftText('Dec 8 · home visit with an independent licensed veterinarian') },
  ],
};
