/** Demonstration admin data. Staff appear as IDs only; no invented names or credentials. */
export type DispatchKind = 'issue' | 'done' | 'live' | 'sched';
export type DispatchRow = { time: string; household: string; service: string; pro: string; status: string; kind: DispatchKind };

export const DISPATCH: DispatchRow[] = [
  { time: '9:00', household: 'Nguyen · Scout', service: 'Yard care', pro: 'Pro A-07', status: 'Issue reported', kind: 'issue' },
  { time: '9:30', household: 'Lopez · 2 cats', service: 'Litter box care', pro: 'Pro B-02', status: 'Completed', kind: 'done' },
  { time: '10:30', household: 'Rivera · Bella', service: 'Yard care', pro: 'Pro A-07', status: 'On the way', kind: 'live' },
  { time: '10:45', household: 'Brooks · Luna', service: 'Training', pro: 'Trainer T-01', status: 'In session', kind: 'live' },
  { time: '11:45', household: 'Patel · Rosie', service: 'Grooming', pro: 'Pro A-07', status: 'Scheduled', kind: 'sched' },
  { time: '1:00', household: 'Kim · Mochi', service: 'Home vet (independent)', pro: 'Independent vet V-03', status: 'Scheduled', kind: 'sched' },
  { time: '1:30', household: 'Okafor · 3 dogs', service: 'Yard care', pro: 'Pro A-07', status: 'Scheduled', kind: 'sched' },
];

export const KPIS = [
  { label: 'Visits today', value: '42', note: '17 completed so far' },
  { label: 'Live right now', value: '6', note: 'Care Pros on route' },
  { label: 'Open issues', value: '3', note: '1 needs a call' },
  { label: 'Lessons finished this week', value: '318', note: 'across 140 households' },
];

export const ISSUES_QUEUE = [
  { title: 'Gate open on arrival', body: 'Nguyen · reported 9:12 AM · Scout safe inside', foot: 'Coordinator calling owner', urgent: true },
  { title: 'Reschedule request', body: 'Patel · grooming moved to Dec 4', foot: '', urgent: false },
  { title: 'Low rating follow-up', body: 'Chen · 3 of 5 · litter care', foot: '', urgent: false },
];

export const WAITLIST = [
  ['78745 · Austin', 24],
  ['78664 · Round Rock', 19],
  ['78613 · Cedar Park', 15],
] as [string, number][];

export const ADMIN_NAV: { id: string; label: string; href?: string; badge?: { n: number; bg: string } }[] = [
  { id: 'dash', label: 'Dashboard', href: '/admin' },
  { id: 'customers', label: 'Customers' },
  { id: 'scheduling', label: 'Scheduling' },
  { id: 'staff', label: 'Staff & partners' },
  { id: 'areas', label: 'Service areas' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'issues', label: 'Issues', badge: { n: 3, bg: '#C2415B' } },
  { id: 'farewell', label: 'Farewell cases', badge: { n: 1, bg: '#78927B' } },
  { id: 'lessons', label: 'Lesson studio', href: '/admin/lessons' },
  { id: 'community', label: 'Community leads' },
];

export type Overlay = 'nose' | 'path' | 'pulse' | 'beat' | 'none';
export const OVERLAY_NAMES: Record<Overlay, string> = { nose: 'Focus ring', path: 'Hand path', pulse: 'Reward pulse', beat: 'Timing beat', none: 'None' };
export const STUDIO = {
  path: 'New puppy basics',
  lesson: 'Teach “Sit”',
  list: [
    ['1 · Name response', 'Live'],
    ['2 · House training', 'Live'],
    ['4 · Crate comfort', 'Draft'],
    ['5 · First leash walks', 'Draft'],
  ] as [string, string][],
  titles: ['Hold a treat at her nose', 'Move it slowly up and back', 'Reward the moment she sits', 'Keep sessions short and happy'],
  captions: ['Treat right at her nose', 'Slowly up and back', 'She sits, say “Yes!”, then treat', 'Two minutes, three times a day'],
  initialOverlays: ['nose', 'path', 'beat', 'none'] as Overlay[],
};
