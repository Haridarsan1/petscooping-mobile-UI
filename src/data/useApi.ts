import { useEffect, useState } from 'react';
import { useIsFocused } from 'expo-router';

/** Tiny async data hook for the mock API. Returns undefined until loaded; refetches when the screen regains focus. */
export function useApi<T>(load: () => Promise<T>, deps: unknown[]): T | undefined {
  const [data, setData] = useState<T | undefined>(undefined);
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    let live = true;
    load().then((v) => {
      if (live) setData(v);
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused, ...deps]);
  return data;
}
