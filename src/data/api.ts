import { shiftText } from './today';
import { HouseholdId } from './accounts';
import { colors } from '../theme';
import { chatStore } from './chatStore';
import { homeworkFor, isVisitDone, momentsStore, upcomingFor, vaccinesFor } from './moments';
import { coverageCity } from './coverage';
import { proRoute } from './routes';
import { dateLabel, dispatchToday, getVisit } from './schedule';
import { directoryFor } from './households';
import { SERVICES } from './servicesContent';
import { currentHouseholdId, getAccount } from './session';
import {
  DEMO_ADDRESSES,
  DEMO_CARDS,
  DEMO_HOUSEHOLDS,
  DEMO_PROFILES,
  DEMO_RINGS,
  DEMO_SLOT_DAYS,
  DEMO_STORIES,
  DEMO_STORIES_LEE,
  DEMO_WEEK,
  DEMO_WINDOWS,
} from './demo';
import { DISPATCH, ISSUES_QUEUE, STUDIO, WAITLIST } from './adminContent';
import { dashboardKpis } from './reports';
import { nextAccent } from './petAccent';
import { PRO_PROFILE, PRO_SCHEDULE, ROUTE_STOPS, StopDef } from './proContent';
import { ageText, lifeStage, monthsSince } from './petUtils';
import { ChatMsg, HEALTH, HEALTH_LEE, NOTIFS, Notif, VISITS, VisitDef } from './appContent';
import {
  BODY_PARTS,
  BODY_QUIZ,
  BodyPart,
  CARE_PATHS,
  PASSPORT_STAMPS_LEE,
  PASSPORT_STAMPS_MILO,
  PASSPORT_STAMPS_CARTER,
  RECAP_CARTER,
  RECAP_LEE,
  SENIOR_PATHS,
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
  EditPetInput,
  NewPetInput,
  Pet,
  PetProfile,
  UpcomingVisit,
  VisitSlotDay,
  PLAY_GOAL_MINUTES,
  Species,
  StarterPlanItem,
  TodayCard,
  Story,
} from './types';
import { graduatedFor } from './trainingPlans';
import { HOUSEHOLD_PETS } from './accounts';
import { derivedFromBirthday, profileSubtitle } from './petForm';
import { resetLiveNames, setLiveName } from './petNames';
import { DIRECTORY } from './households';
import { isFarewell } from './appState';

/**
 * Mock API. Every function is async and returns plain JSON-shaped objects so it can be replaced by
 * a real HTTP client without touching screens. Mutations live in module memory only.
 */
const LATENCY_MS = 60;
const wait = <T,>(v: T): Promise<T> => new Promise((res) => setTimeout(() => res(v), LATENCY_MS));

const playState: Record<string, number> = Object.fromEntries(
  Object.entries(DEMO_RINGS).map(([id, r]) => [id, r.play]),
);

const cloneHousehold = (h: Household): Household => ({ owner: { ...h.owner }, pets: h.pets.map((p) => ({ ...p })) });
const households: Record<HouseholdId, Household> = {
  rivera: cloneHousehold(DEMO_HOUSEHOLDS.rivera),
  lee: cloneHousehold(DEMO_HOUSEHOLDS.lee),
  carter: cloneHousehold(DEMO_HOUSEHOLDS.carter),
};
/** The household of the signed-in customer (Rivera when nobody, or staff, is signed in). */
const mine = () => households[currentHouseholdId()];

/** Directory pets as seeded, so "Reset demo" can undo edits. */
const DIR_SEED: Record<string, (typeof DIRECTORY)[number]['pets'][number]> = Object.fromEntries(DIRECTORY.flatMap((d) => d.pets.map((p) => [p.id, { ...p }])));

/** Restores the in-memory mock backend (household, play minutes) to its seed data. Used by "Reset demo". */
export function resetApiState() {
  for (const id of Object.keys(households) as HouseholdId[]) households[id] = cloneHousehold(DEMO_HOUSEHOLDS[id]);
  resetLiveNames();
  for (const d of DIRECTORY) d.pets = d.pets.map((p) => ({ ...(DIR_SEED[p.id] ?? p) }));
  for (const [id, r] of Object.entries(DEMO_RINGS)) playState[id] = r.play;
  for (const id of Object.keys(playState)) if (!(id in DEMO_RINGS)) delete playState[id];
}

/** Adds vet-recorded vaccines and notes (cross-role moment) to a seeded health wallet. */
function withVetRecords(base: typeof HEALTH, petId: string): typeof HEALTH {
  const added = vaccinesFor(petId);
  const notes = momentsStore.get().vetNotes.filter((n) => n.petId === petId);
  if (!added.length && !notes.length) return base;
  const names = added.map((v) => v.name);
  const vaccines = base.vaccines.map((v) => {
    const hit = added.find((a) => v.name.toLowerCase().startsWith(a.name.toLowerCase()));
    return hit ? { name: v.name, note: `Given ${hit.given} · by an independent licensed veterinarian`, status: 'Up to date', ok: true } : v;
  });
  for (const a of added) {
    if (!base.vaccines.some((v) => v.name.toLowerCase().startsWith(a.name.toLowerCase()))) {
      vaccines.push({ name: a.name, note: `Given ${a.given} · by an independent licensed veterinarian`, status: 'Up to date', ok: true });
    }
  }
  const current = vaccines.filter((v) => v.ok).length;
  const stats = base.stats.map(([v, l]) => (l === 'Vaccines current' ? ([`${current} of ${vaccines.length}`, l] as [string, string]) : ([v, l] as [string, string])));
  const records = [
    ...notes.map((n) => ({ title: 'Home vet visit notes', note: `${n.time} · ${n.text} · from an independent licensed veterinarian` })),
    ...base.records,
  ];
  void names;
  return { ...base, vaccines, stats, records };
}

/** A report card for a finished visit, built from the schedule and the service's sample report copy. */
function pastVisitDef(opsId: string): VisitDef | null {
  const v = getVisit(opsId);
  if (!v || v.status !== 'done') return null;
  const dir = directoryFor(v.household);
  const pet = dir?.pets.find((p) => p.id === v.petId);
  const svc = SERVICES.find((x) => x.id === v.service)!;
  const name = pet?.name ?? v.who.split(' · ')[0];
  const done = ['Scheduled', 'On the way', 'Arrived', 'In progress', 'Completed'].map((n) => ({ name: n, time: n === 'Completed' ? `${v.time}` : '' }));
  return {
    id: `pv_${opsId}`, petName: name, petImage: pet?.image ?? 'bella', service: `${svc.name} · ${dateLabel(v.date)}`, initialStage: 4,
    gateNote: 'Report from a finished visit', proId: v.proId, steps: done,
    heads: [['Scheduled', ''], ['On the way', ''], ['Arrived', ''], ['In progress', ''], ['All done', `${svc.name} on ${dateLabel(v.date)}`]],
    report: { title: `${name}’s ${svc.name.toLowerCase()} report`, minutes: v.time, summary: svc.sampleReport.join(' '), slides: ['Photo · after (sample)'], badges: [{ label: 'Visit done', path: 'M5 12.5l4.5 4.5L19 7.5', color: colors.sage }] },
  };
}

/** When a Care Pro completes Bella's yard visit, Home's live card becomes a completed one. */
function withCompletedVisit(card: TodayCard): TodayCard {
  if (card.href !== '/visits/v_001') return card;
  const status = isVisitDone('v_001') ? 'done' : getVisit('s2')?.status ?? 'onway';
  if (status === 'done') return { ...card, tag: 'Completed', meta: 'Yard care', title: 'Bella’s yard is fresh', body: 'Your Care Pro finished. Your report card is ready.', cta: 'See report' };
  if (status === 'scheduled') return { ...card, tag: 'Today', meta: 'Yard care · 10:30', title: 'Yard care this morning', body: 'Your Care Pro arrives around 10:30 AM. You’ll get an update when they set off.', cta: 'View visit' };
  if (status === 'soon') return { ...card, tag: 'On the way soon', meta: 'Yard care · 10:30', title: 'Your Care Pro has started their route', body: 'Bella’s visit is next on the route. We’ll tell you when they leave.', cta: 'View visit' };
  if (status === 'arrived') return { ...card, tag: 'Live now', title: 'Your Care Pro has arrived', body: 'Checked in at your home. Your photo report comes when they’re done.' };
  return card;
}

export const api = {
  async getHousehold(): Promise<Household> {
    const h = mine();
    return wait({ owner: h.owner, pets: [...h.pets] });
  },

  async getPetProfile(petId: string): Promise<PetProfile | null> {
    const household = mine();
    const pet = household.pets.find((p) => p.id === petId);
    if (!pet) return wait(null);
    const base = DEMO_PROFILES[petId];
    if (base && pet.edited) {
      return wait({
        ...base,
        pet,
        subtitle: profileSubtitle(pet),
        temperament: (pet.traits ?? []).map((t) => ({ label: t, tone: 'sage' as const })),
        careNotes: pet.careNotes?.trim() || 'No notes yet. Add anything your Care Pro should know before a visit.',
      });
    }
    if (base) return wait({ ...base, pet });
    return wait({
      pet,
      subtitle: [pet.breed, pet.ageLabel, pet.weightLbs ? `${pet.weightLbs} lbs` : null].filter(Boolean).join(' · '),
      timeline: [
        { id: 'w', tag: 'Welcome', tone: 'neutral', date: 'Today', title: `${pet.name} joined PawKeep`, note: 'Passport created. Add services whenever you are ready.' },
      ],
      temperament: (pet.traits ?? []).map((t) => ({ label: t, tone: 'sage' as const })),
      careNotes: pet.careNotes?.trim() || 'No notes yet. Add anything your Care Pro should know before a visit.',
      household: [{ name: `${household.owner.firstName} ${household.owner.lastName}`, role: 'Account owner' }],
      stageNote: `We’ll start in ${pet.stage === 'young' ? 'New pet' : pet.stage === 'senior' ? 'Senior' : 'Adult'} mode, with lessons to match.`,
    });
  },

  /** Removes a pet from the signed-in household (demo only; "Reset demo" brings it back). */
  async removePet(petId: string): Promise<{ removed: boolean }> {
    const h = mine();
    const before = h.pets.length;
    h.pets = h.pets.filter((p) => p.id !== petId);
    return wait({ removed: h.pets.length < before });
  },

  /**
   * Saves the Edit pet form. In farewell mode only the photo and care notes change. The pet stays in the same slot, so
   * Home, Pets, Health, records, the admin directory and notifications all show the new values.
   */
  async updatePet(petId: string, input: EditPetInput): Promise<Pet | null> {
    const h = mine();
    const i = h.pets.findIndex((p) => p.id === petId);
    if (i < 0) return wait(null);
    const old = h.pets[i];
    const quiet = isFarewell(petId);
    const next: Pet = quiet
      ? { ...old, image: input.image, careNotes: input.careNotes.trim(), edited: true }
      : {
          ...old,
          name: input.name.trim(),
          breed: input.breed,
          image: input.image,
          weightLbs: input.weightLbs,
          traits: input.traits,
          careNotes: input.careNotes.trim(),
          birthYear: input.birthYear,
          birthMonth: input.birthMonth,
          ...(({ ageLabel, stage }) => ({ ageLabel, stage }))(derivedFromBirthday(input.birthYear, input.birthMonth, old.species)),
          edited: true,
        };
    h.pets = h.pets.map((p, j) => (j === i ? next : p));
    setLiveName(petId, next.name);
    for (const d of DIRECTORY) d.pets = d.pets.map((p) => (p.id === petId ? { ...p, name: next.name, breed: next.breed, image: next.image, stage: next.stage } : p));
    return wait(next);
  },

  async addPet(input: NewPetInput): Promise<Pet> {
    const months = monthsSince(input.birthYear, input.birthMonth);
    const pet: Pet = {
      id: `pet_${mine().pets.length + 1}_${input.name.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      name: input.name,
      species: input.species,
      stage: lifeStage(months, input.species),
      breed: input.breed,
      image: input.image,
      accent: nextAccent(mine().pets.length),
      ageLabel: ageText(months),
      weightLbs: input.weightLbs,
      traits: input.traits,
    };
    mine().pets.push(pet);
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

  /** The signed-in Pro's route for today, from the shared schedule (Pro A-07 when nobody is signed in). */
  async getRoute(): Promise<{ stops: StopDef[]; profile: typeof PRO_PROFILE; schedule: typeof PRO_SCHEDULE }> {
    const me = getAccount();
    const proId = me?.app === 'pro' ? me.id : 'pro-a07';
    return wait({ stops: proRoute(proId), profile: PRO_PROFILE, schedule: PRO_SCHEDULE });
  },

  /** Submits the photo report and notes for a visit. The backend then notifies the household. */
  async completeVisit(stopId: string): Promise<{ status: 'submitted'; stopId: string }> {
    return wait({ status: 'submitted', stopId });
  },

  async getAdminDashboard() {
    return wait({ dispatch: dispatchToday(), kpis: dashboardKpis(), issues: ISSUES_QUEUE, waitlist: WAITLIST });
  },

  async getLessonStudio() {
    return wait(STUDIO);
  },

  /** A visit report card. Past visits (pv_<visit id>) are built from the shared schedule. */
  async getVisit(id: string): Promise<VisitDef | null> {
    if (id.startsWith('pv_')) return wait(pastVisitDef(id.slice(3)));
    return wait(VISITS[id] ?? null);
  },

  /** Health wallet for the signed-in household's first pet, including records added by the vet. */
  async getHealthWallet(): Promise<typeof HEALTH> {
    if (currentHouseholdId() === 'lee') return wait(withVetRecords(HEALTH_LEE, 'pepper'));
    return wait(withVetRecords(HEALTH, 'bella'));
  },

  async getNotifications(): Promise<Notif[]> {
    return wait(NOTIFS);
  },

  async getChatThread(): Promise<ChatMsg[]> {
    return wait([...chatStore.get().threads[currentHouseholdId()]]);
  },

  async getCarePaths(): Promise<CarePath[]> {
    const hh = currentHouseholdId();
    if (hh === 'carter') {
      // a fresh start: nothing is done yet, so finished lessons show as next and there is no progress to show
      return wait(CARE_PATHS.map((p) => ({ ...p, lessons: p.lessons.map((l) => ({ ...l, meta: l.meta.split(' · ')[0], state: l.state === 'done' ? 'next' as const : l.state })) })));
    }
    return wait(hh === 'lee' ? SENIOR_PATHS : CARE_PATHS);
  },

  async getLesson(slug: string): Promise<LessonContent | null> {
    return wait(LESSONS[slug] ?? null);
  },

  async getBodyLanguage(): Promise<{ parts: BodyPart[]; quiz: SwipeQuizCard[] }> {
    return wait({ parts: BODY_PARTS, quiz: BODY_QUIZ });
  },

  async getPassport(petId?: string): Promise<{ stamps: StampDef[]; recap: typeof RECAP }> {
    const hh = currentHouseholdId();
    const lee = hh === 'lee';
    const grads: StampDef[] = HOUSEHOLD_PETS[currentHouseholdId()].flatMap(graduatedFor).map((m, i) => ({ id: `grad-${m.id}`, title: m.title.slice(0, 18), date: shiftText('Nov 27'), hint: 'Graduated', earned: true, color: colors.coral, rot: i % 2 ? 5 : -5, how: `Graduated by the trainer: ${m.title}.` }));
    if (hh === 'carter') return wait({ stamps: [...PASSPORT_STAMPS_CARTER, ...grads], recap: RECAP_CARTER });
    if (petId === 'milo') return wait({ stamps: PASSPORT_STAMPS_MILO, recap: { ...RECAP, petName: 'Milo', visits: 2, visitBreakdown: '2 litter care visits, each with a photo report.', minutes: 0, lessons: 0, topSkill: 'relaxed brush time', newStamps: [{ label: ['FIRST', 'LITTER'], color: colors.coral, rot: -8 }], next: 'Next up: a home wellness exam.' } });
    return wait(lee ? { stamps: [...PASSPORT_STAMPS_LEE, ...grads], recap: RECAP_LEE } : { stamps: [...PASSPORT_STAMPS, ...grads], recap: RECAP });
  },

  /** Property-manager inquiry. The only promise is that the team follows up; no prices or terms are given. */
  async submitPropertyInquiry(input: { property: string; units: string; zip: string; contact: string }): Promise<{ status: 'received' }> {
    void input;
    return wait({ status: 'received' });
  },

  async getUpcomingVisits(): Promise<UpcomingVisit[]> {
    return wait(upcomingFor(currentHouseholdId()));
  },

  async getHomeFeed(petId: string): Promise<HomeFeed> {
    const base = DEMO_RINGS[petId] ?? DEMO_RINGS.bella;
    const household = mine();
    const pet = household.pets.find((p) => p.id === petId) ?? household.pets[0];
    const lee = currentHouseholdId() === 'lee';
    const done = DEMO_WEEK.filter((d) => d.done).length;
    return wait({
      dateLabel: shiftText('Friday, Nov 27'),
      rings: { learn: base.learn, care: base.care, play: playState[petId] ?? base.play },
      cards: (DEMO_CARDS[petId] ?? []).map((c) => withCompletedVisit(c)),
      week: DEMO_WEEK,
      weekSummary: `${done} of 5 care days this week`,
      recap: {
        month: 'NOV',
        title: `${pet.name}’s November recap is ready`,
        subtitle: '3 new passport stamps · tap to watch',
      },
      unreadNotifications: true,
      unreadChat: chatStore.get().unread[currentHouseholdId()] > 0,
      unreadChatCount: chatStore.get().unread[currentHouseholdId()],
    });
  },

  async getStories(): Promise<Story[]> {
    const hh = currentHouseholdId();
    return wait(hh === 'carter' ? [] : hh === 'lee' ? DEMO_STORIES_LEE : DEMO_STORIES);
  },

  /** Adds minutes of play; returns the new ring value (0..1) and whether it just closed. */
  async logPlay(petId: string, minutes = 15): Promise<{ play: number; closed: boolean }> {
    const before = playState[petId] ?? 0;
    const after = Math.min(1, before + minutes / PLAY_GOAL_MINUTES);
    playState[petId] = after;
    return wait({ play: after, closed: after >= 1 && before < 1 });
  },

  async checkCoverage(zip: string): Promise<CoverageResult> {
    const city = coverageCity(zip);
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
