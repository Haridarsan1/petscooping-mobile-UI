import {
  DEMO_ADDRESSES,
  DEMO_CARDS,
  DEMO_HOUSEHOLD,
  DEMO_PROFILES,
  DEMO_RINGS,
  DEMO_SLOT_DAYS,
  DEMO_STORIES,
  DEMO_UPCOMING,
  DEMO_WEEK,
  DEMO_WINDOWS,
  DEMO_ZIPS,
} from './demo';
import { DISPATCH, ISSUES_QUEUE, KPIS, STUDIO, WAITLIST } from './adminContent';
import { PRO_PROFILE, PRO_SCHEDULE, ROUTE_STOPS, StopDef } from './proContent';
import { ageText, lifeStage, monthsSince } from './petUtils';
import { CHAT_SEED, ChatMsg, HEALTH, NOTIFS, Notif, VISITS, VisitDef } from './appContent';
import {
  BODY_PARTS,
  BODY_QUIZ,
  BodyPart,
  CARE_PATHS,
  CarePath,
  LESSONS,
  LessonContent,
  PASSPORT_STAMPS,
  RECAP,
  StampDef,
  SwipeQuizCard,
} from './careContent';
import {
  AddressSuggestion,
  ArrivalWindow,
  CheckoutResult,
  CheckoutSubmission,
  CoverageResult,
  HomeFeed,
  Household,
  LifeStage,
  NewPetInput,
  Pet,
  PetProfile,
  UpcomingVisit,
  VisitSlotDay,
  PLAY_GOAL_MINUTES,
  Species,
  StarterPlanItem,
  Story,
} from './types';

/**
 * Mock API. Every function is async and returns plain JSON-shaped objects so it can be replaced by
 * a real HTTP client without touching screens. Mutations live in module memory only.
 */
const LATENCY_MS = 60;
const wait = <T,>(v: T): Promise<T> => new Promise((res) => setTimeout(() => res(v), LATENCY_MS));

const playState: Record<string, number> = Object.fromEntries(
  Object.entries(DEMO_RINGS).map(([id, r]) => [id, r.play]),
);

const household: Household = {
  owner: { ...DEMO_HOUSEHOLD.owner },
  pets: DEMO_HOUSEHOLD.pets.map((p) => ({ ...p })),
};

export const api = {
  async getHousehold(): Promise<Household> {
    return wait({ owner: household.owner, pets: [...household.pets] });
  },

  async getPetProfile(petId: string): Promise<PetProfile | null> {
    const pet = household.pets.find((p) => p.id === petId);
    if (!pet) return wait(null);
    const base = DEMO_PROFILES[petId];
    if (base) return wait({ ...base, pet });
    return wait({
      pet,
      subtitle: [pet.breed, pet.ageLabel, pet.weightLbs ? `${pet.weightLbs} lbs` : null].filter(Boolean).join(' · '),
      timeline: [
        { id: 'w', tag: 'Welcome', tone: 'neutral', date: 'Today', title: `${pet.name} joined PawKeep`, note: 'Passport created. Add services whenever you are ready.' },
      ],
      temperament: (pet.traits ?? []).map((t) => ({ label: t, tone: 'sage' as const })),
      careNotes: 'No notes yet. Add anything your Care Pro should know before a visit.',
      household: [{ name: `${household.owner.firstName} ${household.owner.lastName}`, role: 'Account owner' }],
      stageNote: `We’ll start in ${pet.stage === 'young' ? 'New pet' : pet.stage === 'senior' ? 'Senior' : 'Adult'} mode, with lessons to match.`,
    });
  },

  async addPet(input: NewPetInput): Promise<Pet> {
    const months = monthsSince(input.birthYear, input.birthMonth);
    const pet: Pet = {
      id: `pet_${household.pets.length + 1}_${input.name.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      name: input.name,
      species: input.species,
      stage: lifeStage(months, input.species),
      breed: input.breed,
      image: input.image,
      ageLabel: ageText(months),
      weightLbs: input.weightLbs,
      traits: input.traits,
    };
    household.pets.push(pet);
    return wait(pet);
  },

  async searchAddresses(query: string): Promise<AddressSuggestion[]> {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return wait([]);
    const words = q.split(/\s+/);
    return wait(
      DEMO_ADDRESSES.filter(
        (a) => `${a.line1} ${a.line2}`.toLowerCase().includes(q) || words.every((w) => a.line1.toLowerCase().includes(w)),
      ).slice(0, 3),
    );
  },

  async getVisitSlots(): Promise<{ days: VisitSlotDay[]; windows: ArrivalWindow[] }> {
    return wait({ days: DEMO_SLOT_DAYS, windows: DEMO_WINDOWS });
  },

  /** Never reports success: the backend must confirm payment and the first visit. */
  async submitCheckout(input: CheckoutSubmission): Promise<CheckoutResult> {
    const day = DEMO_SLOT_DAYS.find((d) => d.id === input.dayId);
    const win = DEMO_WINDOWS.find((w) => w.id === input.windowId);
    return new Promise((res) =>
      setTimeout(() => res({ status: 'pending', visitSummary: `${day?.label ?? ''} · ${win?.label.toLowerCase() ?? ''}` }), 1600),
    );
  },

  async getRoute(): Promise<{ stops: StopDef[]; profile: typeof PRO_PROFILE; schedule: typeof PRO_SCHEDULE }> {
    return wait({ stops: ROUTE_STOPS, profile: PRO_PROFILE, schedule: PRO_SCHEDULE });
  },

  /** Submits the photo report and notes for a visit. The backend then notifies the household. */
  async completeVisit(stopId: string): Promise<{ status: 'submitted'; stopId: string }> {
    return wait({ status: 'submitted', stopId });
  },

  async getAdminDashboard() {
    return wait({ dispatch: DISPATCH, kpis: KPIS, issues: ISSUES_QUEUE, waitlist: WAITLIST });
  },

  async getLessonStudio() {
    return wait(STUDIO);
  },

  async getVisit(id: string): Promise<VisitDef | null> {
    return wait(VISITS[id] ?? null);
  },

  async getHealthWallet(): Promise<typeof HEALTH> {
    return wait(HEALTH);
  },

  async getNotifications(): Promise<Notif[]> {
    return wait(NOTIFS);
  },

  async getChatThread(): Promise<ChatMsg[]> {
    return wait(CHAT_SEED);
  },

  async getCarePaths(): Promise<CarePath[]> {
    return wait(CARE_PATHS);
  },

  async getLesson(slug: string): Promise<LessonContent | null> {
    return wait(LESSONS[slug] ?? null);
  },

  async getBodyLanguage(): Promise<{ parts: BodyPart[]; quiz: SwipeQuizCard[] }> {
    return wait({ parts: BODY_PARTS, quiz: BODY_QUIZ });
  },

  async getPassport(): Promise<{ stamps: StampDef[]; recap: typeof RECAP }> {
    return wait({ stamps: PASSPORT_STAMPS, recap: RECAP });
  },

  /** Property-manager inquiry. The only promise is that the team follows up; no prices or terms are given. */
  async submitPropertyInquiry(input: { property: string; units: string; zip: string; contact: string }): Promise<{ status: 'received' }> {
    void input;
    return wait({ status: 'received' });
  },

  async getUpcomingVisits(): Promise<UpcomingVisit[]> {
    return wait(DEMO_UPCOMING);
  },

  async getHomeFeed(petId: string): Promise<HomeFeed> {
    const base = DEMO_RINGS[petId] ?? DEMO_RINGS.bella;
    const pet = household.pets.find((p) => p.id === petId) ?? household.pets[0];
    const done = DEMO_WEEK.filter((d) => d.done).length;
    return wait({
      dateLabel: 'Friday, Nov 27',
      rings: { learn: base.learn, care: base.care, play: playState[petId] ?? base.play },
      cards: DEMO_CARDS[petId] ?? [],
      week: DEMO_WEEK,
      weekSummary: `${done} of 5 care days this week`,
      recap: {
        month: 'NOV',
        title: `${pet.name}’s November recap is ready`,
        subtitle: '3 new passport stamps · tap to watch',
      },
      unreadNotifications: true,
      unreadChat: true,
    });
  },

  async getStories(): Promise<Story[]> {
    return wait(DEMO_STORIES);
  },

  /** Adds minutes of play; returns the new ring value (0..1) and whether it just closed. */
  async logPlay(petId: string, minutes = 15): Promise<{ play: number; closed: boolean }> {
    const before = playState[petId] ?? 0;
    const after = Math.min(1, before + minutes / PLAY_GOAL_MINUTES);
    playState[petId] = after;
    return wait({ play: after, closed: after >= 1 && before < 1 });
  },

  async checkCoverage(zip: string): Promise<CoverageResult> {
    const city = DEMO_ZIPS[zip];
    return wait(city ? { covered: true, city } : { covered: false });
  },

  async getStarterPlan(species: Species, stage: LifeStage): Promise<StarterPlanItem[]> {
    const dog = species === 'dog';
    return wait([
      dog
        ? { title: 'Yard waste removal', note: 'Once a week · gate photo every visit' }
        : { title: 'Litter box care', note: 'Once a week · box wash included' },
      { title: 'Grooming at home', note: 'Once a month · no car rides' },
      stage === 'young'
        ? { title: `${dog ? 'New puppy' : 'New kitten'} basics`, note: 'Free animated lessons · first one unlocked' }
        : stage === 'senior'
          ? { title: 'Senior comfort path', note: 'Gentle care lessons and wellness check-ins' }
          : { title: 'Everyday manners path', note: 'Free animated lessons · first one unlocked' },
    ]);
  },
};

export type Api = typeof api;
