import type { Pet } from './types';

/**
 * Demonstration staff-app content. Staff appear as roles or IDs only (e.g. "Pro A-07"); no invented
 * staff names or credentials. Household surnames are demo customers.
 */
export type StopTask = { id: string; name: string; hint: string; photo: boolean };
export type StopDef = {
  id: string;
  time: string;
  service: string;
  who: string;
  image?: Pet['image'];
  count?: string;
  flags: string[];
  /** driving estimate shown while this stop is next */
  eta: string;
  petLine: string;
  petTags: { label: string; tone: 'gold' | 'sage' }[];
  accessLabel: string;
  accessCode: string;
  accessNote: string;
  tasks: StopTask[];
  household: string;
};

const photoTask = (id: string, name: string): StopTask => ({ id, name, hint: 'Required · tap to take', photo: true });

export const ROUTE_STOPS: StopDef[] = [
  {
    id: 's1', time: '9:00', service: 'Yard care', who: 'Scout · Nguyen household · 1 dog', image: 'scout', flags: ['Escape risk'], eta: '',
    petLine: 'Scout · Australian shepherd', petTags: [{ label: 'Escape risk', tone: 'gold' }], household: 'Nguyen',
    accessLabel: 'Back gate keypad', accessCode: '2086', accessNote: 'Check the latch twice on the way out.',
    tasks: [],
  },
  {
    id: 's2', time: '10:30', service: 'Yard care', who: 'Bella · Rivera household · 1 dog', image: 'bella', flags: ['Gate latch sticks'], eta: '8 min away',
    petLine: 'Bella · golden retriever, 9 mo', petTags: [{ label: 'Jumps when excited', tone: 'gold' }, { label: 'Stays inside', tone: 'sage' }], household: 'Rivera',
    accessLabel: 'Side gate keypad', accessCode: '4719', accessNote: 'Latch sticks, push firmly. Hidden again at check-out. Views are logged.',
    tasks: [
      { id: 'walk', name: 'Walk the full yard', hint: 'Front, back and side yard', photo: false },
      { id: 'bag', name: 'Collect and bag waste', hint: 'Take it off-site', photo: false },
      photoTask('yard', 'Photo: yard after'),
      photoTask('gate', 'Photo: gate closed'),
    ],
  },
  {
    id: 's3', time: '11:45', service: 'Grooming', who: 'Rosie · Patel household · 1 dog', image: 'rosie', flags: ['Nervous with dryers'], eta: '12 min drive',
    petLine: 'Rosie · corgi', petTags: [{ label: 'Nervous with dryers', tone: 'gold' }], household: 'Patel',
    accessLabel: 'Front door lockbox', accessCode: '3350', accessNote: 'Use the towel-dry option first. Hidden again at check-out. Views are logged.',
    tasks: [
      { id: 'calm', name: 'Let Rosie settle', hint: 'Short sniff and treat first', photo: false },
      { id: 'bath', name: 'Bath and towel dry', hint: 'Low-noise dryer only', photo: false },
      photoTask('after', 'Photo: freshly groomed'),
      photoTask('area', 'Photo: area left tidy'),
    ],
  },
  {
    id: 's4', time: '1:30', service: 'Yard care', who: 'Okafor household · 3 dogs', count: '3 dogs', flags: [], eta: '15 min drive',
    petLine: 'Three dogs', petTags: [{ label: 'Stay inside', tone: 'sage' }], household: 'Okafor',
    accessLabel: 'Side gate keypad', accessCode: '7712', accessNote: 'Hidden again at check-out. Views are logged.',
    tasks: [
      { id: 'walk', name: 'Walk the full yard', hint: 'Front and back yard', photo: false },
      { id: 'bag', name: 'Collect and bag waste', hint: 'Take it off-site', photo: false },
      photoTask('yard', 'Photo: yard after'),
      photoTask('gate', 'Photo: gate closed'),
    ],
  },
  {
    id: 's5', time: '3:00', service: 'Litter box care', who: 'Chen household · 2 cats', count: '2 cats', flags: ['Cats hide, do not chase'], eta: '10 min drive',
    petLine: 'Two cats', petTags: [{ label: 'Cats hide, do not chase', tone: 'gold' }], household: 'Chen',
    accessLabel: 'Front door lockbox', accessCode: '1904', accessNote: 'Close the door behind you. Hidden again at check-out. Views are logged.',
    tasks: [
      { id: 'scoop', name: 'Scoop both boxes', hint: 'Bag and take off-site', photo: false },
      { id: 'wash', name: 'Wash and refill', hint: 'Unscented soap only', photo: false },
      photoTask('boxes', 'Photo: boxes after'),
      photoTask('door', 'Photo: door locked'),
    ],
  },
];

export const ISSUE_OPTIONS = ['Gate open on arrival', 'Pet seems unwell', 'Can’t get in'];

export const PRO_PROFILE = { id: 'Pro A-07', route: 'Austin south route', hours: 'about 5 hours' };

export const PRO_SCHEDULE = [
  ['Mon', 5], ['Tue', 6], ['Wed', 4], ['Thu', 6], ['Fri', 5],
] as [string, number][];
