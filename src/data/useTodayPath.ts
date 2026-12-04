import { useHouseholdId } from './session';
import { momentsStore } from './moments';
import { lessonFinished, careLogStore, routineOf, useTodayItems } from './careLog';
import { farewellStore } from './appState';
import { recordsStore } from './petRecords';
import { sameDate, scheduleStore, TODAY } from './schedule';
import { buildPath, PathNode } from './todayPath';
import { lessonsHref } from './healthLinks';
import type { Item } from './careCore';
import type { Pet } from './types';

/** Today's path for one pet, live from the care log, the owner's routine, the vet's medicine records and the schedule. */
export function useTodayPath(pet: Pick<Pet, 'id' | 'species'> | undefined): { nodes: PathNode[]; items: Item[] } {
  const household = useHouseholdId();
  const items = useTodayItems(pet?.id ?? '');
  recordsStore.use();
  const { visits } = scheduleStore.use();
  const hw = momentsStore.use().homework.filter((h) => h.household === household)[0];
  const { pets: farewell } = farewellStore.use();
  const log = careLogStore.use();
  if (!pet) return { nodes: [], items: [] };
  const today = visits.find((v) => v.household === household && v.petId === pet.id && sameDate(v.date, TODAY));
  const nodes = buildPath({
    petId: pet.id,
    farewell: !!farewell[pet.id],
    routine: routineOf(pet.id, log),
    items,
    lessonDone: Object.keys(log.lessons).length > 0,
    lessonHref: lessonsHref(pet.id),
    visit: today ? { id: today.customerVisitId ?? today.id, done: today.status === 'done' } : null,
    homework: hw ? { slug: hw.slug, done: lessonFinished(hw.slug) } : null,
  });
  return { nodes, items: farewell[pet.id] ? [] : items };
}
