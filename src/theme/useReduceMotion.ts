import { useReducedMotion } from 'react-native-reanimated';
import { useSettings } from '../data/settings';

/**
 * True when the device asks for reduced motion, or the user chose "Always reduce" in Profile >
 * Accessibility. Every animation must have a static fallback.
 */
export function useReduceMotion(): boolean {
  const system = useReducedMotion();
  const { motion } = useSettings();
  return system || motion === 'reduce';
}
