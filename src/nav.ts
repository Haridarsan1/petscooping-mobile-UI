import { router } from 'expo-router';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Navigate by path string. Typed-routes cannot know every demo path, so the cast lives in one place. */
export const go = (path: string) => router.push(path as never);
export const replace = (path: string) => router.replace(path as never);
export const back = (fallback = '/') => (router.canGoBack() ? router.back() : router.replace(fallback as never));

/** Top padding: 52 px in the design, or the real safe-area inset on phones with a notch. */
export function useTopPad(extra = 0): number {
  const insets = useSafeAreaInsets();
  return Math.max(52, Platform.OS === 'web' ? 0 : insets.top + 12) + extra;
}
