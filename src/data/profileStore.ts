import { HouseholdId } from './accounts';
import { createStore } from './createStore';

/** Demo profile data that can change in the Profile screen. Local only; "Reset demo" restores it. */
export type Member = { id: string; name: string; email: string; role: string; status?: string };
export type Card = { id: string; label: string; primary?: boolean; pending?: boolean };

type Info = { phone: string; address: { line1: string; line2: string; note: string } };
type State = {
  info: Record<HouseholdId, Info>;
  invited: Record<HouseholdId, Member[]>;
  cards: Record<HouseholdId, Card[]>;
  dataRequested: Record<HouseholdId, boolean>;
};

export const SEED_MEMBERS: Record<HouseholdId, Member[]> = {
  rivera: [
    { id: 'maya', name: 'Maya Rivera', email: 'maya@example.com', role: 'Account owner' },
    { id: 'alex', name: 'Alex Rivera', email: 'alex@example.com', role: 'Household member' },
  ],
  lee: [{ id: 'ruth', name: 'Ruth Lee', email: 'ruth@example.com', role: 'Account owner' }],
  carter: [{ id: 'sam', name: 'Sam Carter', email: 'sam@example.com', role: 'Account owner' }],
};

const initial = (): State => ({
  info: {
    rivera: { phone: '(512) 555-0142', address: { line1: '1408 Bluebonnet Ln', line2: 'Austin, TX 78704', note: 'Side gate: push the latch firmly' } },
    lee: { phone: '(512) 555-0177', address: { line1: '2201 S Lamar Blvd, Apt 5', line2: 'Austin, TX 78704', note: 'Use the ramp at the back door' } },
    carter: { phone: '(512) 555-0163', address: { line1: '318 Lavaca St', line2: 'Austin, TX 78701', note: '' } },
  },
  invited: { rivera: [], lee: [], carter: [] },
  cards: {
    rivera: [{ id: 'c1', label: 'Demo card ending 4242', primary: true }],
    lee: [{ id: 'c1', label: 'Demo card ending 4242', primary: true }],
    carter: [],
  },
  dataRequested: { rivera: false, lee: false, carter: false },
});

export const profileStore = createStore<State>(initial());
export const resetProfile = () => profileStore.set(initial());

export const updatePhone = (h: HouseholdId, phone: string) =>
  profileStore.set((s) => ({ info: { ...s.info, [h]: { ...s.info[h], phone } } }));

export function inviteMember(h: HouseholdId, name: string, email: string, role: string) {
  const m: Member = { id: `inv-${Date.now()}`, name: name.trim(), email: email.trim(), role, status: 'Invite sent · demo' };
  profileStore.set((s) => ({ invited: { ...s.invited, [h]: [...s.invited[h], m] } }));
  return m;
}

/** A card added in the demo is never "added": it stays pending until a backend would confirm it. */
export function addDemoCard(h: HouseholdId) {
  profileStore.set((s) => ({ cards: { ...s.cards, [h]: [...s.cards[h], { id: `c${s.cards[h].length + 1}`, label: 'New card', pending: true }] } }));
}

export const requestDataCopy = (h: HouseholdId) => profileStore.set((s) => ({ dataRequested: { ...s.dataRequested, [h]: true } }));
