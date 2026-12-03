import { deepShift } from './today';
import { TODAY_ISO, daysUntil, profileOf, symptomsOf, vaccineStatus, vaccinesOf, weightsOf, ItemStatus, fmtDate, medsOf, docsOf, statusOf } from './petRecords';

/**
 * Body map: six tappable spots on the pet photo, each with a status dot. A dot is only ever grey ("no record yet"),
 * green (a vet entered a check or an in-range weight) or gold ("you logged something, tell the care team"). There is
 * never a red or "unhealthy" state and nothing here diagnoses anything; worrying items route to the care team.
 * ALL DEMO DATA: the vet checks below are seed records standing in for what a vet would enter.
 */
export type Spot = 'ears' | 'eyes' | 'teeth' | 'paws' | 'coat' | 'weight';
export const SPOTS: Spot[] = ['ears', 'eyes', 'teeth', 'paws', 'coat', 'weight'];
export const SPOT_LABEL: Record<Spot, string> = { ears: 'Ears', eyes: 'Eyes', teeth: 'Teeth', paws: 'Paws', coat: 'Coat', weight: 'Weight' };
export type SpotStatus = 'ok' | 'watch' | 'none';

/** Seed vet checks (demo): who looked, and when. */
export const SPOT_CHECKS: Record<string, Partial<Record<Spot, { on: string; by: string }>>> = deepShift({
  bella: { ears: { on: '2026-11-02', by: 'Vet V-03' }, teeth: { on: '2026-11-02', by: 'Vet V-03' }, eyes: { on: '2026-11-02', by: 'Vet V-03' } },
  milo: { ears: { on: '2026-10-15', by: 'Vet V-03' }, teeth: { on: '2026-10-15', by: 'Vet V-03' } },
  pepper: { teeth: { on: '2026-11-10', by: 'Vet V-03' }, paws: { on: '2026-11-10', by: 'Vet V-03' } },
});
/** The symptom-log kinds the owner can pick that point at a spot on the body. */
export const SYMPTOM_SPOT: Record<string, Spot> = { Itching: 'coat', Limping: 'paws' };
const RECENT_DAYS = 7;

export type SpotInfo = { spot: Spot; status: SpotStatus; line: string };

export function spotInfo(petId: string, spot: Spot): SpotInfo {
  const logged = symptomsOf(petId).filter((s) => daysUntil(TODAY_ISO, s.on) <= RECENT_DAYS && s.kinds.some((k) => SYMPTOM_SPOT[k] === spot));
  if (logged.length) return { spot, status: 'watch', line: `You logged this ${fmtDate(logged[logged.length - 1].on)}` };
  if (spot === 'weight') {
    const w = weightsOf(petId);
    const last = w[w.length - 1];
    const range = profileOf(petId)?.healthyRange;
    if (!last) return { spot, status: 'none', line: 'No weigh-in yet' };
    if (!range) return { spot, status: 'none', line: `${last.lbs} lbs · no vet range yet` };
    const inside = last.lbs >= range.min && last.lbs <= range.max;
    return { spot, status: inside ? 'ok' : 'watch', line: `${last.lbs} lbs · vet range ${range.min}–${range.max}` };
  }
  const c = SPOT_CHECKS[petId]?.[spot];
  if (c) return { spot, status: 'ok', line: `Checked ${fmtDate(c.on)} · ${c.by}` };
  return { spot, status: 'none', line: 'No record yet' };
}
export const spotsFor = (petId: string): SpotInfo[] => SPOTS.map((s) => spotInfo(petId, s));

/** Vaccine stamps: green up to date, gold due soon, grey for anything else (lapsed or not recorded). */
export type StampTone = 'green' | 'gold' | 'grey';
const TONE: Record<ItemStatus, StampTone> = { ok: 'green', soon: 'gold', overdue: 'grey', expired: 'grey' };
export const vaccineStamps = (petId: string) => vaccinesOf(petId).map((v) => ({ id: v.id, name: v.name, tone: TONE[vaccineStatus(v)] }));

export type ShieldItem = { id: string; label: string; ok: boolean; /** what the status is measured against */ detail: string; source: string };
/** Exactly what the shield counts: each vaccine and medicine refill from the vet's records, and each document that has an expiry date. */
export function shieldItems(petId: string): ShieldItem[] {
  const out: ShieldItem[] = [];
  for (const v of vaccinesOf(petId)) out.push({ id: v.id, label: v.name, ok: vaccineStatus(v) === 'ok', detail: v.nextDue ? `Next due ${fmtDate(v.nextDue)}` : 'No due date from the vet', source: 'From your vet' });
  for (const m of medsOf(petId)) out.push({ id: m.id, label: `${m.name} refill`, ok: statusOf(m.refillOn) === 'ok', detail: `Refill by ${fmtDate(m.refillOn)}`, source: 'From your vet' });
  for (const d of docsOf(petId)) if (d.expiresOn) out.push({ id: d.id, label: d.title, ok: statusOf(d.expiresOn, 'expiry') === 'ok', detail: `Expires ${fmtDate(d.expiresOn)}`, source: d.addedBy === 'vet-v03' ? 'From your vet' : `Added by ${d.addedBy}` });
  return out;
}

/** Health shield: how many of those items are up to date, as a 0..1 fill. */
export function shieldFill(petId: string): { ok: number; total: number; fill: number } {
  const items = shieldItems(petId);
  const ok = items.filter((x) => x.ok).length;
  return { ok, total: items.length, fill: items.length ? ok / items.length : 0 };
}
