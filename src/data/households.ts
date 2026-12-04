import { PlanInput, DEFAULT_PLAN } from '../pricing';
import type { Pet } from './types';
import { shiftText } from './today';

/**
 * The customer directory: ONE source for household names, pets, addresses and plans. Rivera and Lee have
 * demo accounts (their live data comes from the api and stores); the others are example customers that
 * appear on the dispatch board, so they are named by surname only (no invented first names).
 */
export type HouseholdKey = 'rivera' | 'lee' | 'carter' | 'nguyen' | 'patel' | 'okafor' | 'chen' | 'lopez' | 'brooks' | 'kim';
export type DirPet = { id: string; name: string; species: 'dog' | 'cat'; stage: Pet['stage']; breed: string; image?: Pet['image']; accent?: Pet['accent']; note?: string };
export type Directory = {
  key: HouseholdKey;
  label: string;
  surname: string;
  accountOwner: string;
  hasAccount: boolean;
  pets: DirPet[];
  plan: PlanInput;
  address: string;
  zip: string;
  since: string;
};

const P = (o: Partial<PlanInput>): PlanInput => ({ dogs: 0, cats: 0, yard: 0, litter: 0, groom: 0, vet: false, train: false, ...o });

export const DIRECTORY: Directory[] = [
  { key: 'rivera', label: 'Rivera household', surname: 'Rivera', accountOwner: 'Maya Rivera', hasAccount: true, address: '1408 Bluebonnet Ln, Austin, TX', zip: '78704', since: 'Oct 18',
    pets: [
      { id: 'bella', name: 'Bella', species: 'dog', stage: 'young', breed: 'Golden retriever', image: 'bella', accent: 'peach' },
      { id: 'milo', name: 'Milo', species: 'cat', stage: 'adult', breed: 'Tabby', image: 'milo', accent: 'sky' },
    ], plan: { ...DEFAULT_PLAN } },
  { key: 'lee', label: 'Lee household', surname: 'Lee', accountOwner: 'Ruth Lee', hasAccount: true, address: '2201 S Lamar Blvd, Apt 5, Austin, TX', zip: '78704', since: 'Mar 2',
    pets: [{ id: 'pepper', name: 'Pepper', species: 'dog', stage: 'senior', breed: 'Beagle', image: 'pepper', accent: 'sand' }],
    plan: P({ dogs: 1, yard: 1, groom: 1, vet: true }) },
  { key: 'carter', label: 'Carter household', surname: 'Carter', accountOwner: 'Sam Carter', hasAccount: true, address: '318 Lavaca St, Austin, TX', zip: '78701', since: shiftText('Nov 24'),
    pets: [{ id: 'juno', name: 'Juno', species: 'dog', stage: 'young', breed: 'Australian shepherd', image: 'scout', accent: 'purple' }],
    plan: P({ dogs: 1, yard: 1 }) },
  { key: 'nguyen', label: 'Nguyen household', surname: 'Nguyen', accountOwner: 'Account owner (Nguyen)', hasAccount: false, address: '812 Pecan St, Austin, TX', zip: '78701', since: 'Aug 9',
    pets: [{ id: 'scout', name: 'Scout', species: 'dog', stage: 'adult', breed: 'Australian shepherd', image: 'scout', accent: 'leaf', note: 'Escape risk' }], plan: P({ dogs: 1, yard: 2, train: true }) },
  { key: 'patel', label: 'Patel household', surname: 'Patel', accountOwner: 'Account owner (Patel)', hasAccount: false, address: '77 Oak Hill Dr, Austin, TX', zip: '78704', since: 'Sep 1',
    pets: [{ id: 'rosie', name: 'Rosie', species: 'dog', stage: 'adult', breed: 'Corgi', image: 'rosie', accent: 'sunny', note: 'Nervous with dryers' }], plan: P({ dogs: 1, groom: 2 }) },
  { key: 'okafor', label: 'Okafor household', surname: 'Okafor', accountOwner: 'Account owner (Okafor)', hasAccount: false, address: '30 Zilker Pl, Austin, TX', zip: '78704', since: 'Jun 14',
    pets: [1, 2, 3].map((n) => ({ id: `okafor-dog${n}`, name: `Dog ${n}`, species: 'dog' as const, stage: 'adult' as const, breed: 'Mixed' })), plan: P({ dogs: 3, yard: 3 }) },
  { key: 'chen', label: 'Chen household', surname: 'Chen', accountOwner: 'Account owner (Chen)', hasAccount: false, address: '5 Barton Springs Rd, Austin, TX', zip: '78704', since: 'Jul 22',
    pets: [1, 2].map((n) => ({ id: `chen-cat${n}`, name: `Cat ${n}`, species: 'cat' as const, stage: 'adult' as const, breed: 'Domestic shorthair' })), plan: P({ cats: 2, litter: 2 }) },
  { key: 'lopez', label: 'Lopez household', surname: 'Lopez', accountOwner: 'Account owner (Lopez)', hasAccount: false, address: '14 Congress Ave, Austin, TX', zip: '78701', since: 'Oct 3',
    pets: [1, 2].map((n) => ({ id: `lopez-cat${n}`, name: `Cat ${n}`, species: 'cat' as const, stage: 'adult' as const, breed: 'Domestic shorthair' })), plan: P({ cats: 2, litter: 3 }) },
  { key: 'brooks', label: 'Brooks household', surname: 'Brooks', accountOwner: 'Account owner (Brooks)', hasAccount: false, address: '9 Duval St, Austin, TX', zip: '78701', since: 'May 30',
    pets: [{ id: 'luna', name: 'Luna', species: 'dog', stage: 'adult', breed: 'Labrador mix' }], plan: P({ dogs: 1, train: true, yard: 1 }) },
  { key: 'kim', label: 'Kim household', surname: 'Kim', accountOwner: 'Account owner (Kim)', hasAccount: false, address: '602 Rainey St, Austin, TX', zip: '78701', since: 'Apr 11',
    pets: [{ id: 'mochi', name: 'Mochi', species: 'cat', stage: 'adult', breed: 'Domestic shorthair' }], plan: P({ cats: 1, litter: 2, vet: true }) },
];

export const directoryFor = (key: string): Directory | undefined => DIRECTORY.find((d) => d.key === key);
export const householdLabel = (key: string) => directoryFor(key)?.label ?? key;
