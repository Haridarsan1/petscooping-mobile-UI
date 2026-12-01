import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Easing } from 'react-native-reanimated';

/**
 * Motion tokens. Durations, springs, easing and stagger are used by every animated component so the three apps
 * move the same way. Reduce motion is handled by the components (instant or a simple fade), never here.
 */
export const duration = { fast: 150, base: 250, slow: 400 } as const;

export const spring = {
  /** quick with a visible little overshoot: press feedback, toggles */
  snappy: { damping: 13, stiffness: 420, mass: 0.7 },
  /** soft settle with a hint of bounce: sheets, screens, cards moving into place */
  gentle: { damping: 14, stiffness: 160, mass: 1 },
  /** playful overshoot: stamps, check marks, tab icons, entrances (never in farewell) */
  bouncy: { damping: 7, stiffness: 240, mass: 0.9 },
  /** big pop: celebrations, ring closing, numbers landing */
  pop: { damping: 6, stiffness: 300, mass: 0.8 },
} as const;

export const easing = {
  standard: Easing.bezier(0.2, 0, 0, 1),
  decelerate: Easing.bezier(0, 0, 0, 1),
  accelerate: Easing.bezier(0.3, 0, 1, 1),
  emphasized: Easing.bezier(0.2, 0, 0, 1.0),
} as const;

/** Delay between items in a staggered list (ms). */
export const STAGGER_STEP = 30;
/** entrance for cards that drop in, 20–40 ms apart (spring, with overshoot) */
export const PRESS_SCALE = 0.94;
export const stagger = (index: number, cap = 8) => Math.min(index, cap) * STAGGER_STEP;

const native = Platform.OS !== 'web';
const safe = (p: Promise<unknown>) => p.catch(() => {});

/** Haptic map. Every call is a no-op on the web. */
export const haptic = {
  tap: () => native && safe(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  select: () => native && safe(Haptics.selectionAsync()),
  success: () => native && safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => native && safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
} as const;
export type HapticKind = keyof typeof haptic | 'none';
export const fire = (kind: HapticKind) => {
  if (kind !== 'none') haptic[kind]();
};
