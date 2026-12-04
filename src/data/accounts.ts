import type { Pet } from './types';
import { colors } from '../theme';

/**
 * Demo accounts. Everything here is local demo data: no real people, passwords, keys or network calls.
 * Staff appear as roles or IDs only (never invented names).
 */
export type Role = 'owner' | 'member' | 'pro' | 'trainer' | 'vet' | 'coordinator' | 'admin' | 'bizowner' | 'finance' | 'partner';
export type AppKind = 'customer' | 'pro' | 'admin' | 'partner';
export type HouseholdId = 'rivera' | 'lee' | 'carter';
export type AccountId = 'maya' | 'alex' | 'ruth' | 'sam' | 'pro-a07' | 'groomer-g02' | 'pro-n01' | 'trainer-t01' | 'vet-v03' | 'coordinator' | 'admin' | 'bizowner' | 'finance' | 'partner-store';

export type Permission =
  // customers
  | 'plan.view' | 'plan.edit' | 'visits.view' | 'lessons.view' | 'chat.use' | 'health.view'
  | 'payment.manage' | 'pets.add' | 'pets.edit' | 'pets.remove' | 'members.invite' | 'account.delete' | 'farewell.manage'
  // Care Pro
  | 'route.view' | 'visit.complete'
  // trainer
  | 'training.view' | 'training.notes' | 'homework.assign'
  // independent licensed vet
  | 'vet.view' | 'vet.notes' | 'vaccine.add'
  // PawKeep team
  | 'admin.access' | 'dispatch.view' | 'inbox.view' | 'chat.reply' | 'issues.manage' | 'farewell.cases'
  | 'storm.toggle' | 'pricing.edit' | 'areas.edit' | 'lessons.edit'
  | 'customers.view' | 'customers.message' | 'customers.note' | 'customers.reschedule' | 'schedule.view' | 'schedule.reassign' | 'staff.view' | 'staff.invite' | 'reports.view'
  // customer extras
  | 'visits.manage' | 'visits.rate' | 'wellness.checkin'
  // everyday care: anyone in the household can log; only the owner changes the routine
  | 'care.log' | 'routine.edit'
  // records, documents and verification
  | 'documents.manage' | 'vet.chart' | 'training.plan' | 'verification.view' | 'verification.approve'
  // applying to join, and programs (a trainer or vet creates one; Operations reviews it)
  | 'apply.submit' | 'programs.create' | 'programs.review'
  // money and partners (Owner and Finance only), and a partner store's own screen
  | 'money.view' | 'partners.view' | 'partner.store';

export type Avatar =
  | { kind: 'pet'; image: Pet['image'] }
  | { kind: 'initials'; text: string; bg: string; fg: string };

export type AccountGroup = 'Customers' | 'Care team' | 'PawKeep team' | 'Partners';

export type Account = {
  id: AccountId;
  role: Role;
  app: AppKind;
  group: AccountGroup;
  /** display name for customers, role or ID for staff */
  name: string;
  firstName: string;
  /** short role label for badges */
  roleLabel: string;
  /** one line on what this role sees */
  blurb: string;
  email?: string;
  avatar: Avatar;
  householdId?: HouseholdId;
  /** a partner-store account sees only this partner's signups and rewards */
  partnerId?: string;
  /** where this role lands after signing in */
  home: string;
  permissions: Permission[];
};

const CUSTOMER_VIEW: Permission[] = ['plan.view', 'visits.view', 'lessons.view', 'chat.use', 'health.view', 'visits.rate', 'wellness.checkin', 'care.log'];
const CUSTOMER_OWNER: Permission[] = [
  ...CUSTOMER_VIEW, 'visits.manage', 'visits.rate', 'wellness.checkin', 'plan.edit', 'payment.manage', 'pets.add', 'pets.edit', 'pets.remove', 'members.invite', 'account.delete', 'farewell.manage', 'documents.manage', 'routine.edit',
];

export const ACCOUNTS: Account[] = [
  {
    id: 'maya', role: 'owner', app: 'customer', group: 'Customers', name: 'Maya Rivera', firstName: 'Maya', roleLabel: 'Owner',
    blurb: 'Rivera household: Bella the puppy and Milo the cat. Full control of plan, payment and pets.',
    email: 'maya@example.com', avatar: { kind: 'pet', image: 'bella' }, householdId: 'rivera', home: '/', permissions: CUSTOMER_OWNER,
  },
  {
    id: 'alex', role: 'member', app: 'customer', group: 'Customers', name: 'Alex Rivera', firstName: 'Alex', roleLabel: 'Household member',
    blurb: 'Same Rivera household. Can view the plan, visits, lessons and chat, but not change plan, payment or pets.',
    email: 'alex@example.com', avatar: { kind: 'initials', text: 'AR', bg: colors.sageLight, fg: colors.sageDark }, householdId: 'rivera', home: '/', permissions: CUSTOMER_VIEW,
  },
  {
    id: 'ruth', role: 'owner', app: 'customer', group: 'Customers', name: 'Ruth Lee', firstName: 'Ruth', roleLabel: 'Owner',
    blurb: 'Lee household: Pepper, a senior beagle. Senior comfort lessons, wellness check-ins and the farewell scenario.',
    email: 'ruth@example.com', avatar: { kind: 'pet', image: 'pepper' }, householdId: 'lee', home: '/', permissions: CUSTOMER_OWNER,
  },
  {
    id: 'sam', role: 'owner', app: 'customer', group: 'Customers', name: 'Sam Carter', firstName: 'Sam', roleLabel: 'New owner',
    blurb: 'Carter household: Juno, a new puppy. Nothing set up yet, so you see the empty first week: first visit pending, a 3-step checklist and friendly empty states.',
    email: 'sam@example.com', avatar: { kind: 'initials', text: 'SC', bg: colors.goldTint, fg: colors.goldDark }, householdId: 'carter', home: '/', permissions: CUSTOMER_OWNER,
  },
  {
    id: 'pro-a07', role: 'pro', app: 'pro', group: 'Care team', name: 'Pro A-07', firstName: 'Pro A-07', roleLabel: 'Care Pro',
    blurb: 'Today’s route: check in, unlock gate notes, photo checklist and complete visits.',
    avatar: { kind: 'initials', text: 'A7', bg: colors.pinkTint, fg: colors.coralPressed }, home: '/pro', permissions: ['route.view', 'visit.complete'],
  },
  {
    id: 'groomer-g02', role: 'pro', app: 'pro', group: 'Care team', name: 'Groomer G-02', firstName: 'Groomer G-02', roleLabel: 'Independent groomer',
    blurb: 'An independent groomer: grooming visits on the route, certificates (Texas does not license groomers) and a weekly payout at 75% of the session price, held 48 hours after each visit.',
    avatar: { kind: 'initials', text: 'G2', bg: colors.skyTint, fg: colors.skyInk }, home: '/pro', permissions: ['route.view', 'visit.complete'],
  },
  {
    id: 'pro-n01', role: 'pro', app: 'pro', group: 'Care team', name: 'Pro N-01', firstName: 'Pro N-01', roleLabel: 'New applicant',
    blurb: 'A new groomer, trainer or vet applying to join: eight steps from application to going live. Everything is simulated.',
    avatar: { kind: 'initials', text: 'N1', bg: colors.surface, fg: colors.text2 }, home: '/pro/apply', permissions: ['apply.submit'],
  },
  {
    id: 'trainer-t01', role: 'trainer', app: 'pro', group: 'Care team', name: 'Trainer T-01', firstName: 'Trainer T-01', roleLabel: 'Trainer',
    blurb: 'Today’s training sessions: add notes and assign a homework lesson to the owner.',
    avatar: { kind: 'initials', text: 'T1', bg: colors.goldTint, fg: colors.goldDark }, home: '/pro', permissions: ['training.view', 'training.notes', 'homework.assign', 'training.plan', 'programs.create'],
  },
  {
    id: 'vet-v03', role: 'vet', app: 'pro', group: 'Care team', name: 'Independent vet V-03', firstName: 'Vet V-03', roleLabel: 'Independent licensed vet',
    blurb: 'Home vet visits: add visit notes and vaccine records. Independent licensed veterinarians provide the clinical care.',
    avatar: { kind: 'initials', text: 'V3', bg: colors.sageLight, fg: colors.sageDark }, home: '/pro', permissions: ['vet.view', 'vet.notes', 'vaccine.add', 'vet.chart', 'programs.create'],
  },
  {
    id: 'coordinator', role: 'coordinator', app: 'admin', group: 'PawKeep team', name: 'Care Coordinator', firstName: 'Care Coordinator', roleLabel: 'Coordinator',
    blurb: 'Inbox of household chats, issues and farewell cases. Pricing and service areas are locked.',
    avatar: { kind: 'initials', text: 'CC', bg: colors.sageLight, fg: colors.sageDark }, home: '/admin/inbox',
    permissions: ['admin.access', 'dispatch.view', 'inbox.view', 'chat.reply', 'issues.manage', 'farewell.cases', 'customers.view', 'customers.message', 'customers.note', 'customers.reschedule', 'schedule.view', 'staff.view', 'reports.view', 'verification.view'],
  },
  {
    id: 'admin', role: 'admin', app: 'admin', group: 'PawKeep team', name: 'Operations admin', firstName: 'Operations admin', roleLabel: 'Admin',
    blurb: 'Full operations panel: dispatch, storm mode, pricing, service areas, lesson studio and the inbox, plus Partners (read-only; Money stays with Owner and Finance).',
    avatar: { kind: 'initials', text: 'OP', bg: colors.pink, fg: colors.coralPressed }, home: '/admin',
    permissions: ['partners.view', 'admin.access', 'dispatch.view', 'inbox.view', 'chat.reply', 'issues.manage', 'farewell.cases', 'storm.toggle', 'pricing.edit', 'areas.edit', 'lessons.edit', 'customers.view', 'customers.message', 'customers.note', 'customers.reschedule', 'schedule.view', 'schedule.reassign', 'staff.view', 'staff.invite', 'reports.view', 'verification.view', 'verification.approve', 'programs.review'],
  },
];

export const ADMIN_BASE: Permission[] = ['admin.access', 'dispatch.view', 'customers.view', 'schedule.view', 'staff.view', 'reports.view', 'verification.view'];
ACCOUNTS.push(
  {
    id: 'bizowner', role: 'bizowner', app: 'admin', group: 'PawKeep team', name: 'Owner', firstName: 'Owner', roleLabel: 'Owner',
    blurb: 'The business owner: everything Operations sees, plus Money (how each payment is split) and Partners. Only Owner and Finance see Money.',
    avatar: { kind: 'initials', text: 'OW', bg: colors.goldTint, fg: colors.goldDark }, home: '/admin',
    permissions: [...ADMIN_BASE, 'money.view', 'partners.view'],
  },
  {
    id: 'finance', role: 'finance', app: 'admin', group: 'PawKeep team', name: 'Finance', firstName: 'Finance', roleLabel: 'Finance',
    blurb: 'Finance: the Money page (month summary and the split of every payment) and Partners. Everything is demo data and nothing moves money.',
    avatar: { kind: 'initials', text: 'FN', bg: colors.sageLight, fg: colors.sageDark }, home: '/admin/money',
    permissions: ['admin.access', 'reports.view', 'customers.view', 'money.view', 'partners.view'],
  },
);

ACCOUNTS.push({
  id: 'partner-store', role: 'partner', app: 'partner', group: 'Partners', name: 'Partner store', firstName: 'Partner store', roleLabel: 'Partner store',
  blurb: 'A demo pet shop (Acme Demo Pet Shop): one read-only screen with its own signups and rewards. No customer names, no pricing, no admin tools.',
  avatar: { kind: 'initials', text: 'PS', bg: colors.surface, fg: colors.text2 }, home: '/partner', partnerId: 'acme', permissions: ['partner.store'],
});

export const ACCOUNT_GROUPS: AccountGroup[] = ['Customers', 'Care team', 'PawKeep team', 'Partners'];
export const accountById = (id: string | null | undefined): Account | null => ACCOUNTS.find((a) => a.id === id) ?? null;

/** Pets by household, so staff and admin screens can show pet and household names. */
export const HOUSEHOLD_LABEL: Record<HouseholdId, string> = { rivera: 'Rivera household', lee: 'Lee household', carter: 'Carter household' };
export const HOUSEHOLD_PETS: Record<HouseholdId, string[]> = { rivera: ['bella', 'milo'], lee: ['pepper'], carter: ['juno'] };

/** First name of each household's account owner, for "Ask Maya, the account owner". */
export const HOUSEHOLD_OWNER: Record<HouseholdId, string> = { rivera: 'Maya', lee: 'Ruth', carter: 'Sam' };
export const askOwner = (h: HouseholdId) => `Ask ${HOUSEHOLD_OWNER[h]}, the account owner`;
