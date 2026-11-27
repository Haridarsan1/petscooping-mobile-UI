import { useReducedMotion } from 'react-native-reanimated';

/** True when the device asks for reduced motion; every animation must have a static fallback. */
export function useReduceMotion(): boolean {
  return useReducedMotion();
}
