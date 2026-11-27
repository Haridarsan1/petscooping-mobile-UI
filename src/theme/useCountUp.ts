import { useEffect, useRef, useState } from 'react';
import { useReduceMotion } from './useReduceMotion';

/** Eases a displayed number toward `target` (cubic-out, 550 ms). Jumps straight there with reduce-motion. */
export function useCountUp(target: number, duration = 550): number {
  const reduce = useReduceMotion();
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduce) {
      setShown(target);
      from.current = target;
      return;
    }
    const start = Date.now();
    const origin = from.current;
    let raf: ReturnType<typeof requestAnimationFrame>;
    const step = () => {
      const k = Math.min(1, (Date.now() - start) / duration);
      const e = 1 - Math.pow(1 - k, 3);
      const v = Math.round(origin + (target - origin) * e);
      setShown(v);
      from.current = v;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, reduce]);
  return shown;
}
