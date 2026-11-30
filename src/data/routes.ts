import { ROUTE_STOPS, StopDef, StopTask } from './proContent';
import { directoryFor } from './households';
import { OpsVisit, getVisit, routeFor, serviceName } from './schedule';
import { TODAY } from './schedule';

const photo = (id: string, name: string): StopTask => ({ id, name, hint: 'Required · tap to take', photo: true });
const TASKS: Record<string, StopTask[]> = {
  yard: [{ id: 'walk', name: 'Walk the full yard', hint: 'Front, back and side yard', photo: false }, { id: 'bag', name: 'Collect and bag waste', hint: 'Take it off-site', photo: false }, photo('yard', 'Photo: yard after'), photo('gate', 'Photo: gate closed')],
  litter: [{ id: 'scoop', name: 'Scoop the boxes', hint: 'Bag and take off-site', photo: false }, { id: 'wash', name: 'Wash and refill', hint: 'Unscented soap only', photo: false }, photo('boxes', 'Photo: boxes after'), photo('door', 'Photo: door locked')],
  groom: [{ id: 'calm', name: 'Let the pet settle', hint: 'Short sniff and treat first', photo: false }, { id: 'bath', name: 'Bath and towel dry', hint: 'Low-noise dryer only', photo: false }, photo('after', 'Photo: freshly groomed'), photo('area', 'Photo: area left tidy')],
  vet: [], train: [],
};

/** The route card for a visit: the curated stop when there is one, else a generic stop built from the visit. */
export function stopDefFor(v: OpsVisit): StopDef {
  const known = ROUTE_STOPS.find((s) => s.id === v.id);
  if (known) return { ...known, time: v.time };
  const dir = directoryFor(v.household);
  return {
    id: v.id, time: v.time, service: serviceName(v.service), who: v.who, image: dir?.pets.find((p) => p.id === v.petId)?.image, flags: [], eta: '12 min drive',
    petLine: v.who.split(' · ')[0], petTags: [], accessLabel: 'Front door lockbox', accessCode: '5521', accessNote: 'Hidden again at check-out. Views are logged.',
    tasks: TASKS[v.service] ?? [], household: dir?.surname ?? v.household,
  };
}

/** A Pro's stops for today, from the shared schedule. */
export const proRoute = (proId: string): StopDef[] => routeFor(proId, TODAY).map(stopDefFor);
export const stopById = (id: string): StopDef | undefined => {
  const v = getVisit(id);
  return v ? stopDefFor(v) : ROUTE_STOPS.find((s) => s.id === id);
};
