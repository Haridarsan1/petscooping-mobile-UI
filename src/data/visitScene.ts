/**
 * What the visit screen draws for each stage of a visit. The stage itself comes from the schedule (so the Care Pro's
 * actions and the demo clock move it): 0 scheduled, 1 on the way, 2 arrived, 3 cleaning, 4 completed.
 */
export type SceneKind = 'yard' | 'groom' | 'map';
export const sceneFor = (service: string): SceneKind => (/yard/i.test(service) ? 'yard' : /groom/i.test(service) ? 'groom' : 'map');

export const YARD_ZONES = 4;
/** How many of the four yard zones are clean at a stage. */
export const zonesClean = (stage: number): number => [0, 0, 1, 3, YARD_ZONES][Math.max(0, Math.min(4, stage))];

export const GROOM_STEPS = ['bath', 'brush', 'nails', 'ears'] as const;
export type GroomStep = (typeof GROOM_STEPS)[number];
/** How many of bath, brush, nails and ears are ticked off at a stage. */
export const groomDone = (stage: number): number => [0, 0, 1, 3, GROOM_STEPS.length][Math.max(0, Math.min(4, stage))];
/** Where the van is, 0 at the far end of the road to 1 at the gate. */
export const vanPosition = (stage: number): number => [0, 0.45, 1, 1, 1][Math.max(0, Math.min(4, stage))];
