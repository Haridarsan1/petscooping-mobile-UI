import { colors } from './index';

/**
 * One color per daily care action, read by Home's Today taps, the Pets quick log and the log screens:
 * Fed sunny, Walked leaf, Water sky, Meds purple.
 */
export type CareAction = 'feed' | 'walk' | 'water' | 'meds';
export const CARE_COLORS: Record<CareAction, { tint: string; ink: string }> = {
  feed: { tint: colors.sunnyTint, ink: colors.sunnyInk },
  walk: { tint: colors.leafTint, ink: colors.leafInk },
  water: { tint: colors.skyTint, ink: colors.skyInk },
  meds: { tint: colors.purpleTint, ink: colors.purpleInk },
};
