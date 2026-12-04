import { resetTips } from './tips';
import { resetSelectedPet } from './selectedPet';
import { resetCareLog } from './careLog';
import { resetRecords } from './petRecords';
import { resetTraining } from './trainingPlans';
import { resetApiState } from './api';
import { farewellStore, notifInitial, notifStore } from './appState';
import { resetChat } from './chatStore';
import { createStore } from './createStore';
import { resetMoments } from './moments';
import { resetProfile } from './profileStore';
import { resetSchedule } from './schedule';
import { resetStaff } from './staff';
import { resetTimeline } from './timeline';
import { resetClock } from './clockStore';
import { resetCoverage } from './coverage';
import { resetDraft } from './pricingDraft';
import { resetCases } from './caseStore';
import { resetNotes } from './careNotes';
import { resetProOps } from './proOps';
import { resetWellness } from './wellness';
import { resetRequests } from './requests';
import { assignStore, planStore } from './planStore';
import { proInitial, proStore } from './proStore';
import { resetSession } from './session';
import { resetBooking } from './booking';
import { resetPros } from './pros';
import { resetPrograms } from './programs';
import { resetComplaints } from './payouts';
import { resetPartners } from './partners';

/**
 * Demo mode: the guided tour and the presenter tools share this one store.
 * Navigation lives in ./demoActions so this module stays free of router imports (and easy to test).
 */
export const demoStore = createStore<{ tourActive: boolean; tourStep: number }>({ tourActive: false, tourStep: 0 });

export const demoMode = {
  get: demoStore.get,
  use: demoStore.use,
  startTour: () => demoStore.set({ tourActive: true, tourStep: 0 }),
  setStep: (tourStep: number) => demoStore.set({ tourStep }),
  endTour: () => demoStore.set({ tourActive: false }),
};

/**
 * Restores everything the demo can change to its original seed data: the household (added pets) and
 * play minutes, each household's plan, pet assignments, notifications, farewell mode, the Care Pro's day,
 * the cross-role moments (completed visits, vaccines, homework, storm mode), chat threads, and signs
 * everyone out (including "welcome back").
 * Lesson progress, passport stamp animations and the live-visit stage live inside their screens, so
 * they restart when the demo navigates back to the welcome screen (see resetDemoAndGo).
 */
export function resetDemo() {
  resetApiState();
  planStore.reset();
  assignStore.set({ excluded: {} });
  notifStore.set(notifInitial());
  farewellStore.set({ pets: {} });
  proStore.set(proInitial());
  resetMoments();
  resetChat();
  resetProfile();
  resetSchedule();
  resetStaff();
  resetTimeline();
  resetClock();
  resetCoverage();
  resetDraft();
  resetCases();
  resetNotes();
  resetRequests();
  resetProOps();
  resetWellness();
  resetTips();
  resetSelectedPet();
  resetRecords();
  resetCareLog();
  resetTraining();
  resetSession();
  resetBooking();
  resetPros();
  resetPrograms();
  resetComplaints();
  resetPartners();
  demoStore.set({ tourActive: false, tourStep: 0 });
}
