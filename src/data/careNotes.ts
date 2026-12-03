import { shiftText } from './today';
import { createStore } from './createStore';
import { logEvent } from './timeline';

/** Internal notes for the care team, per household. Never shown to customers. */
export type CareNote = { id: string; household: string; text: string; by: string; at: string };
export const notesStore = createStore<{ notes: CareNote[] }>({ notes: [{ id: 'n0', household: 'rivera', text: 'Prefers messages over calls. Gate latch sticks, push firmly.', by: 'Care Coordinator', at: shiftText('Nov 18') }] });
export const resetNotes = () => notesStore.set({ notes: [{ id: 'n0', household: 'rivera', text: 'Prefers messages over calls. Gate latch sticks, push firmly.', by: 'Care Coordinator', at: shiftText('Nov 18') }] });
export const notesFor = (h: string) => notesStore.get().notes.filter((n) => n.household === h);

export function addCareNote(household: string, text: string, by: string) {
  const t = text.trim();
  if (!t) return null;
  const note: CareNote = { id: `n${notesStore.get().notes.length + 1}`, household, text: t, by, at: shiftText('Nov 27') };
  notesStore.set((s) => ({ notes: [note, ...s.notes] }));
  logEvent({ household, actor: by, kind: 'ops', text: 'Internal note added for the care team.' });
  return note;
}
