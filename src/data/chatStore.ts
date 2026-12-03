import { HouseholdId } from './accounts';
import { CHAT_SEED, CHAT_SEED_LEE, CHAT_SEED_CARTER, ChatMsg } from './appContent';
import { clockLabel } from './clockStore';
import { createStore } from './createStore';
import { pushNotif } from './notifFeed';
import { HOUSEHOLD_PETS } from './accounts';
import { logEvent } from './timeline';

/**
 * Household chat threads, shared by customers, the Care Coordinator and Care Pros. Households without a
 * demo account get a thread the first time a Pro messages them, so the coordinator inbox still shows it.
 */
type State = { threads: Record<string, ChatMsg[]>; unread: Record<string, number> };

const initial = (): State => ({
  threads: { rivera: CHAT_SEED.map((m) => ({ ...m })), lee: CHAT_SEED_LEE.map((m) => ({ ...m })), carter: CHAT_SEED_CARTER.map((m) => ({ ...m })) },
  // the seeded messages from the care team start unread, as the Home chat dot always showed
  unread: { rivera: 1, lee: 1, carter: 0 },
});
export const chatStore = createStore<State>(initial());
export const resetChat = () => chatStore.set(initial());

export const threadOf = (h: string): ChatMsg[] => chatStore.get().threads[h] ?? [];
export const unreadOf = (h: string): number => chatStore.get().unread[h] ?? 0;
const nextId = (h: string) => threadOf(h).reduce((m, x) => Math.max(m, x.id), 0) + 1;
const hasAccount = (h: string): h is HouseholdId => h === 'rivera' || h === 'lee' || h === 'carter';

/** A message from the customer (read by the care team). */
export function sendFromCustomer(h: string, text: string, time = clockLabel()): ChatMsg {
  const msg: ChatMsg = { id: nextId(h), from: 'me', text, time };
  chatStore.set((s) => ({ threads: { ...s.threads, [h]: [...(s.threads[h] ?? []), msg] } }));
  return msg;
}

/** An automatic or staff reply from a care-team role. Not unread: the customer is looking at it. */
export function appendReply(h: string, msg: Omit<ChatMsg, 'id'>): ChatMsg {
  const full: ChatMsg = { ...msg, id: nextId(h) };
  chatStore.set((s) => ({ threads: { ...s.threads, [h]: [...(s.threads[h] ?? []), full] } }));
  return full;
}

function notifyUnread(h: string, msg: ChatMsg, title: string) {
  chatStore.set((s) => ({ unread: { ...s.unread, [h]: (s.unread[h] ?? 0) + 1 } }));
  if (!hasAccount(h)) return;
  pushNotif({
    id: `n-chat-${h}-${msg.id}`, pet: HOUSEHOLD_PETS[h][0], household: h, group: 'Today',
    title, body: `“${msg.text.length > 70 ? msg.text.slice(0, 67) + '…' : msg.text}”`, kind: 'chat', href: '/chat', category: 'message',
  });
}

/** The Care Coordinator replies from the admin inbox: posts as Care Coordinator and marks it unread. */
export function coordinatorReply(h: string, text: string) {
  const t = text.trim();
  if (!t) return null;
  const msg = appendReply(h, { from: 'cc', text: t, time: clockLabel() });
  notifyUnread(h, msg, 'New message from your Care Coordinator');
  logEvent({ household: h, actor: 'Care Coordinator', kind: 'chat', text: 'Replied in the household chat.' });
  return msg;
}

/** A Care Pro's quick message from a visit: posts into the household chat as the Pro's ID and marks it unread. */
export function proMessage(h: string, proLabel: string, text: string) {
  const msg = appendReply(h, { from: 'pro', by: proLabel, text, time: clockLabel() });
  notifyUnread(h, msg, `Message from ${proLabel}`);
  logEvent({ household: h, actor: proLabel, kind: 'chat', text: `Quick message: “${text}”` });
  return msg;
}

export const markChatRead = (h: string) => chatStore.set((s) => ({ unread: { ...s.unread, [h]: 0 } }));
export const useChat = () => chatStore.use();
