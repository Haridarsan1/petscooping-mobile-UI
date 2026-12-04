export type Species = 'dog' | 'cat';
export type LifeStage = 'young' | 'adult' | 'senior';
export type PetId = string;

export type Pet = {
  id: PetId;
  name: string;
  species: Species;
  stage: LifeStage;
  breed: string;
  /** key into the image registry */
  image: 'bella' | 'milo' | 'pepper' | 'scout' | 'rosie';
  /** soft accent color stored with the pet, so it is the same on every screen */
  accent?: 'peach' | 'sky' | 'leaf' | 'purple' | 'sunny' | 'sand';
  ageLabel?: string;
  weightLbs?: number;
  traits?: string[];
  birthYear?: number;
  birthMonth?: number;
  careNotes?: string;
  /** set once the owner has saved the Edit pet form: the profile then shows these values, not the seed text */
  edited?: boolean;
};

export type Owner = { id: string; firstName: string; lastName: string; email: string };
export type Household = { owner: Owner; pets: Pet[] };

export type CardTheme = 'dark' | 'sage' | 'gold' | 'pink';
export type TodayCard = {
  id: string;
  tag: string;
  meta: string;
  title: string;
  body: string;
  cta: string;
  /** app route */
  href: string;
  theme: CardTheme;
};

export type Rings = { learn: number; care: number; play: number };
export const PLAY_GOAL_MINUTES = 60;

export type WeekDay = { day: string; done: boolean; today: boolean };

export type Story = {
  id: string;
  label: string;
  image: Pet['image'];
  who: string;
  when: string;
  tag: string;
  title: string;
  body: string;
  alt: string;
  seen: boolean;
};

export type HomeFeed = {
  dateLabel: string;
  rings: Rings;
  cards: TodayCard[];
  week: WeekDay[];
  weekSummary: string;
  recap: { month: string; title: string; subtitle: string };
  unreadNotifications: boolean;
  unreadChat: boolean;
  unreadChatCount?: number;
};

export type TimelineEvent = {
  id: string;
  tag: string;
  tone: 'coral' | 'gold' | 'sage' | 'neutral';
  date: string;
  title: string;
  note: string;
};
export type PetProfile = {
  pet: Pet;
  subtitle: string;
  timeline: TimelineEvent[];
  temperament: { label: string; tone: 'sage' | 'gold' }[];
  careNotes: string;
  household: { name: string; role: string }[];
  stageNote: string;
};

export type NewPetInput = {
  name: string;
  species: Species;
  breed: string;
  image: Pet['image'];
  birthYear: number;
  birthMonth: number;
  weightLbs: number;
  traits: string[];
};

export type EditPetInput = {
  name: string;
  breed: string;
  image: Pet['image'];
  birthYear: number;
  birthMonth: number;
  weightLbs: number;
  traits: string[];
  careNotes: string;
};

export type AddressSuggestion = { line1: string; line2: string };
export type VisitSlotDay = { id: string; dow: string; num: number; label: string };
export type ArrivalWindow = { id: 'am' | 'pm'; label: string; time: string };
export type CheckoutSubmission = {
  address: string;
  gateCode: string;
  petsInside: boolean;
  textUpdates: boolean;
  dayId: string;
  windowId: 'am' | 'pm';
  agreedToTerms: boolean;
};
/** Without backend confirmation the only honest status is "pending". */
export type CheckoutResult = { status: 'pending'; visitSummary: string };

export type UpcomingVisit = {
  id: string;
  title: string;
  when: string;
  image: Pet['image'];
  day: number;
  month: number;
};

export type CoverageResult = { covered: boolean; city?: string };
export type StarterPlanItem = { title: string; note: string };
