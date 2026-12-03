import { HOUSEHOLD_PETS, type HouseholdId } from './accounts';
import { fmtMin } from './careCore';
import { addEntry, logMedicine, nowMinutes, todayItems, canLogCare } from './careLog';
import { isFarewell } from './appState';
import { petName } from './petRecords';

/**
 * Due-meal and due-medicine reminders that can be answered in one tap ("Fed ✓" / "Given ✓"). They are not stored:
 * they come from the owner's routine and the vet's schedule as they are right now, so a logged item disappears.
 * A tap writes a normal log entry whose source reads "Logged from notification".
 */
export const NOTIFICATION_SOURCE = 'Notification';
export type QuickLogNotif = { id: string; petId: string; kind: 'feed' | 'med'; itemId: string; time: string; title: string; body: string; action: 'Fed ✓' | 'Given ✓' };

export function quickLogsFor(household: HouseholdId): QuickLogNotif[] {
  const out: QuickLogNotif[] = [];
  for (const petId of HOUSEHOLD_PETS[household]) {
    if (isFarewell(petId)) continue;
    const items = todayItems(petId).filter((i) => !i.entry && (i.kind === 'med' || (i.kind === 'feed' && (i.status === 'late' || (i.minutes !== null && i.minutes <= nowMinutes() + 60)))));
    const meal = items.find((i) => i.kind === 'feed');
    const list = [...(meal ? [meal] : []), ...items.filter((i) => i.kind === 'med')];
    for (const i of list) {
      out.push(i.kind === 'med'
        ? { id: `q-${petId}-${i.id}`, petId, kind: 'med', itemId: i.id, time: 'Now', title: `${i.label} for ${petName(petId)}`, body: 'From your vet’s schedule. Tap when it’s given.', action: 'Given ✓' }
        : { id: `q-${petId}-${i.id}`, petId, kind: 'feed', itemId: i.id, time: i.minutes === null ? 'Now' : fmtMin(i.minutes), title: `${petName(petId)}’s meal is due`, body: 'Tap when you’ve fed them.', action: 'Fed ✓' });
    }
  }
  return out;
}

/** Logs the item the notification is about, with the notification as the source. Returns false when it cannot (no permission, or already logged). */
export function answerQuickLog(q: QuickLogNotif): boolean {
  if (!canLogCare()) return false;
  if (q.kind === 'med') return !!logMedicine(q.itemId.replace(/^med:/, ''), q.petId, { via: NOTIFICATION_SOURCE });
  addEntry({ petId: q.petId, kind: 'feed', slot: q.itemId, via: NOTIFICATION_SOURCE });
  return true;
}
