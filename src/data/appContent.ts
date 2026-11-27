/** Demonstration content for visits, health wallet, notifications and chat. */

export type VisitStep = { name: string; time: string };
export type VisitDef = {
  id: string;
  petName: string;
  petImage: 'bella' | 'milo';
  service: string;
  initialStage: number;
  steps: VisitStep[];
  heads: [string, string][];
  report: { title: string; minutes: string; summary: string; slides: string[]; badges: { label: string; path: string; color: string }[] };
  gateNote: string;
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
    steps: [
      { name: 'Scheduled', time: 'Yesterday' },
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
        { label: 'Yard cleared', path: CHECK, color: '#78927B' },
        { label: 'Gate checked', path: LOCK, color: '#232326' },
        { label: 'Bella calm', path: HEART, color: '#C2415B' },
      ],
    },
  },
  v_002: {
    id: 'v_002',
    petName: 'Milo',
    petImage: 'milo',
    service: 'Litter care · Thu, Dec 3',
    initialStage: 0,
    gateNote: 'Has your access note on file',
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
        { label: 'Box washed', path: CHECK, color: '#78927B' },
        { label: 'Litter refilled', path: LOCK, color: '#232326' },
        { label: 'Milo calm', path: HEART, color: '#C2415B' },
      ],
    },
  },
};

export const VISIT_REACTIONS = (petName: string) => [
  { id: 'heart', label: 'Love it', path: HEART, color: '#C2415B', thanks: 'Hearts sent. Your Care Pro will see them on their next stop.' },
  { id: 'paw', label: `${petName} says hi`, path: 'M6 7.5a2 2 0 1 1 0 .1zM10 4a2 2 0 1 1 0 .1zM14 4a2 2 0 1 1 0 .1zM18 7.5a2 2 0 1 1 0 .1zM12 10c-3 0-6 3.5-6 6.2 0 1.8 1.5 2.8 3 2.3 1-.3 2-.8 3-.8s2 .5 3 .8c1.5.5 3-.5 3-2.3C18 13.5 15 10 12 10z', color: '#78927B', thanks: `Paw-high-five sent from ${petName}.` },
  { id: 'star', label: 'Top job', path: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z', color: '#D4A338', thanks: 'Top job sent. Your Care Coordinator sees every thank-you.' },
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
  subtitle: 'Golden retriever · born Feb 2026',
  stats: [['48 lbs', 'Weight'], ['2 of 3', 'Vaccines current'], ['Nov 2', 'Last exam']] as [string, string][],
  vaccines: [
    { name: 'DHPP series', note: 'Completed Nov 2 · next Nov 2027', status: 'Up to date', ok: true },
    { name: 'Rabies', note: 'Booked for home vet visit Dec 12', status: 'Due Dec 12', ok: false },
    { name: 'Bordetella', note: 'Given Oct 20 · next Apr 2027', status: 'Up to date', ok: true },
  ] as Vaccine[],
  meds: [
    { id: 'heart', name: 'Heartworm prevention', note: 'Monthly · next Sun, Nov 29', aria: 'Heartworm reminder' },
    { id: 'flea', name: 'Flea & tick', note: 'Monthly · next Tue, Dec 1', aria: 'Flea and tick reminder' },
  ] as Medicine[],
  records: [
    { title: 'Wellness exam notes', note: 'Nov 2 · from an independent licensed veterinarian' },
    { title: 'Adoption record', note: 'Oct 18 · uploaded by Maya' },
  ],
};

export type NotifKind = 'van' | 'chat' | 'book' | 'shield' | 'star' | 'cloud';
export type Notif = { id: string; pet: 'bella' | 'milo'; group: 'Today' | 'Earlier'; time: string; title: string; body: string; kind: NotifKind; href: string; ring?: boolean; category: 'visit' | 'lesson' | 'health' | 'recap' | 'message' | 'info' };
export const NOTIFS: Notif[] = [
  { id: 'n1', pet: 'bella', group: 'Today', time: '10:22 AM', title: 'Your Care Pro is on the way', body: 'Yard care for Bella · about 8 minutes away.', kind: 'van', href: '/visits/v_001', ring: true, category: 'visit' },
  { id: 'n2', pet: 'bella', group: 'Today', time: '9:43 AM', title: 'New message from your trainer', body: '“Great progress on Name response this week…”', kind: 'chat', href: '/chat', category: 'message' },
  { id: 'n3', pet: 'bella', group: 'Today', time: '8:00 AM', title: 'Today’s lesson is ready', body: 'Teach “Sit” · 3 minutes · Sit Star stamp up for grabs.', kind: 'book', href: '/care/lesson/sit', category: 'lesson' },
  { id: 'n4', pet: 'milo', group: 'Earlier', time: 'Yesterday', title: 'Flea & tick due Tuesday', body: 'Log it when given to keep Milo’s Care ring full.', kind: 'shield', href: '/health', category: 'health' },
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

export type ChatRole = 'cc' | 'trainer' | 'vet';
export const CHAT_ROLES: Record<ChatRole, { initials: string; label: string; bg: string; fg: string }> = {
  cc: { initials: 'CC', label: 'Care Coordinator', bg: '#EBF3EC', fg: '#3F5642' },
  trainer: { initials: 'TR', label: 'Trainer', bg: '#FBE9EC', fg: '#A73048' },
  vet: { initials: 'VT', label: 'Independent licensed veterinarian', bg: '#FDF6E2', fg: '#7A5A0E' },
};
export type ChatKind = 'lesson' | 'slots' | 'upload';
export type ChatMsg = { id: number; from: ChatRole | 'me'; text: string; time: string; kind?: ChatKind };
export const CHAT_SEED: ChatMsg[] = [
  { id: 1, from: 'cc', text: 'Morning Maya! Bella’s yard visit is on its way. Anything I can help with today?', time: '9:41 AM' },
  { id: 2, from: 'trainer', text: 'Great progress on “Name response” this week. “Sit” is next; short sessions are perfect for her age.', time: '9:43 AM' },
];
export const CHAT_SLOTS = ['Fri, Dec 4 · 9–11 AM', 'Fri, Dec 4 · 2–4 PM', 'Sat, Dec 5 · 10–12'];
export const CHAT_QUICK: { key: string; label: string; who: ChatRole; text: string; kind: ChatKind }[] = [
  { key: 'leash', label: 'Bella pulls on the leash', who: 'trainer', text: 'Very common at her age! Stop walking the moment the leash goes tight, and move again when it’s loose. I’ve added a lesson for you.', kind: 'lesson' },
  { key: 'resched', label: 'Move Thursday’s visit', who: 'cc', text: 'Of course. Here are the next open times for Milo’s litter care. Pick one and I’ll confirm it.', kind: 'slots' },
  { key: 'skin', label: 'Red spot on Bella’s belly', who: 'vet', text: 'Thanks for flagging. An independent licensed veterinarian will review a photo. If it’s spreading fast, bleeding, or she seems unwell, please call an emergency vet now.', kind: 'upload' },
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
    'Pepper’s visits are on hold, nothing is cancelled without you',
  ],
};
