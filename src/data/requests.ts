import { HouseholdId, HOUSEHOLD_OWNER } from './accounts';
import { createStore } from './createStore';
import { pushNotif } from './notifFeed';
import { logEvent } from './timeline';

/** A household member asks the account owner to do something they are not allowed to do. */
export type Request = { id: string; household: HouseholdId; from: string; action: string; at: string };
export const requestStore = createStore<{ requests: Request[] }>({ requests: [] });
export const resetRequests = () => requestStore.set({ requests: [] });

export function sendRequest(household: HouseholdId, fromName: string, action: string): Request {
  const r: Request = { id: `req-${requestStore.get().requests.length + 1}`, household, from: fromName, action, at: 'Just now' };
  requestStore.set((s) => ({ requests: [r, ...s.requests] }));
  pushNotif({
    id: `n-${r.id}`, pet: household === 'lee' ? 'pepper' : 'bella', household, group: 'Today',
    title: `${fromName} sent you a request`, body: `${fromName} would like you to: ${action}. Only you, the account owner, can do this.`,
    kind: 'chat', href: '/profile', category: 'message',
  });
  logEvent({ household, actor: fromName, kind: 'request', text: `Asked ${HOUSEHOLD_OWNER[household]} to: ${action}.` });
  return r;
}
