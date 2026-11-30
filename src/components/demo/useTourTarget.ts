import { useEffect, useRef } from 'react';
import type { View } from 'react-native';

export type ViewHandle = React.ElementRef<typeof View>;
type TargetRef = React.RefObject<ViewHandle | null>;
const targets = new Map<string, TargetRef>();

export const getTourTarget = (id: string) => targets.get(id)?.current ?? null;

/**
 * Marks an element as a tour target. Spread the result onto a View (no wrapper, so layout is untouched):
 *   const t = useTourTarget('plan-total');  <View {...t} />
 * For an Animated.View use `ref={t.ref as never}`.
 */
export function useTourTarget(id: string) {
  const ref = useRef<ViewHandle>(null);
  useEffect(() => {
    targets.set(id, ref);
    return () => {
      if (targets.get(id) === ref) targets.delete(id);
    };
  }, [id]);
  return { ref, collapsable: false } as const;
}
