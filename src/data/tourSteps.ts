import { DEFAULT_PLAN_TOTAL } from '../pricing';
import type { AccountId } from './accounts';

/** The guided tour: about ten stops, each on a route, optionally pointing at a target element. */
export type TourStep = {
  id: string;
  route: string;
  /** id passed to useTourTarget on the screen; omitted means a centered card */
  target?: string;
  /** demo account the stop runs as; the tour switches to it through session.switchAccount */
  account?: AccountId;
  title: string;
  body: string;
};

export const TOUR_STEPS: TourStep[] = [
  { id: 'welcome', route: '/welcome', title: 'Welcome to PawKeep', body: 'A pet-care app: services at home, lessons, and a photo report after every visit. All data and prices here are a demonstration.' },
  { id: 'home', route: '/', account: 'maya', target: 'home-next-visit', title: 'Home', body: 'Your next visit, what is due today and one-tap logging for meals, water, walks and meds. Switch pets from the name at the top. Appearance and language are in Account.' },
  { id: 'services', route: '/services', account: 'maya', target: 'services-plan', title: 'Services hub', body: 'Every service in one place. The plan pill updates live. Demonstration pricing.' },
  { id: 'detail', route: '/services/yard', account: 'maya', target: 'add-to-plan', title: 'Add a service', body: 'Pick an option and pets, then Add to plan. Try it: the total changes everywhere.' },
  { id: 'plan', route: '/plan', account: 'maya', target: 'plan-total', title: 'Your plan', body: `One pricing engine feeds every screen. The default demo plan totals $${DEFAULT_PLAN_TOTAL} a month.` },
  { id: 'checkout', route: '/checkout', account: 'maya', target: 'checkout-footer', title: 'Checkout stays honest', body: 'Payment is never shown as successful here. After Pay, the app says “pending” until a backend confirms.' },
  { id: 'lesson', route: '/care/lesson/sit', account: 'maya', target: 'lesson-demo', title: 'Care lessons', body: 'Short animated lessons with Pip’s tips, a quick check with a “Spot on!” banner, and hold-to-log practice. Every animation has a still fallback. Pip and sound can be switched off in Account.' },
  { id: 'visit', route: '/visits/v_001', account: 'maya', target: 'visit-steps', title: 'Live visit', body: 'Track the visit and see the report card. Use “simulate next update” to move it along.' },
  { id: 'petid', route: '/pets/bella', account: 'maya', target: 'pet-id', title: 'Pet ID and records', body: 'Flip the Pet ID: microchip, license and rabies on the front, vet and allergies on the back. Health and Documents are one tap away. All demo values, nothing here is medical advice.' },
  { id: 'vet-vaccine', route: '/pro/patient/bella', account: 'vet-v03', target: 'record-vaccine', title: 'Vet records a vaccine', body: 'An independent licensed vet records Bella’s rabies vaccine. Maya’s wallet, the license check, Needs attention and Ops compliance all update. Certificates say DEMO · not valid.' },
  { id: 'passport', route: '/passport', account: 'maya', target: 'passport-recap', title: 'Passport and recap', body: 'Stamps are earned for real milestones: a first visit report, a finished lesson. The monthly recap tells the story. The passport lives in each pet’s profile.' },
  { id: 'visits', route: '/visits', account: 'maya', title: 'Visits', body: 'A calendar with every visit, upcoming and past. Swipe a visit: left to skip, right to reschedule (buttons work too). Either becomes “pending confirmation”, and past visits open their report card.' },
  { id: 'staff', route: '/pro', account: 'pro-a07', title: 'Care Pro', body: 'Switched to Care Pro A-07: a route progress ring, reorder stops, hold to check in, quick messages, directions, earnings and an end-of-day summary. Trainers and independent vets have their own days.' },
  { id: 'schedule', route: '/admin/schedule', account: 'admin', title: 'Ops: schedule', body: 'Drag a visit to another Pro or day (Undo appears after). Press ⌘K or Ctrl+K anywhere in Ops to search. The Pro’s route and the customer’s visit time change, and the customer gets one notification.' },
  { id: 'customer', route: '/admin/customers/rivera', account: 'admin', title: 'Ops: one customer page', body: 'Members, pets, plan, visits, chat, issues, notes and a timeline of everything that happened, including moments from other roles.' },
  { id: 'reports', route: '/admin/reports', account: 'admin', title: 'Ops: reports', body: 'Figures computed from the demo schedule. Every number is labeled Demo data. Use Switch account or the scenarios in the presenter panel to see more.' },
];
