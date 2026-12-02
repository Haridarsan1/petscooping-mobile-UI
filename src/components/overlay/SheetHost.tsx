import React, { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { QuietMotion, useQuiet } from '../motion/QuietMotion';

/**
 * One place for everything that floats above a screen: bottom sheets, celebrations, toasts, photo viewers.
 *
 *   <SheetProvider>            wraps the app (PhoneFrame)
 *     <AppLayer>…screens…</AppLayer>   the part that is hidden from screen readers while an overlay is open
 *     <SheetHost />            renders every overlay, last, so it sits above the tab bar and inside the phone frame
 *   </SheetProvider>
 *
 * Anywhere in the app:
 *   <Portal layer="sheet">…</Portal>     declarative (BottomSheet, Celebration, Toast use this)
 *   const sheet = useSheet(); const id = sheet.open(<MyOverlay />); sheet.close(id);   imperative
 *
 * Overlays are never rendered inside a ScrollView or a screen's content, so a transformed or clipped parent can
 * not trap them. Layers stack: sheet < celebration < toast.
 */
export type Layer = 'sheet' | 'celebration' | 'toast';
const ORDER: Record<Layer, number> = { sheet: 0, celebration: 1, toast: 2 };

type Entry = { id: string; node: React.ReactNode; layer: Layer; seq: number };

function createStore() {
  let entries: Entry[] = [];
  let seq = 0;
  const subs = new Set<() => void>();
  const emit = () => subs.forEach((f) => f());
  return {
    get: () => entries,
    subscribe: (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; },
    set(id: string, node: React.ReactNode, layer: Layer) {
      const i = entries.findIndex((e) => e.id === id);
      if (i < 0) entries = [...entries, { id, node, layer, seq: seq++ }];
      else { entries = entries.slice(); entries[i] = { ...entries[i], node, layer }; }
      emit();
    },
    remove(id: string) {
      if (!entries.some((e) => e.id === id)) return;
      entries = entries.filter((e) => e.id !== id);
      emit();
    },
  };
}
type Store = ReturnType<typeof createStore>;
const Ctx = createContext<Store | null>(null);

export function SheetProvider({ children }: { children: React.ReactNode }) {
  const [store] = useState(createStore);
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

const useEntries = (store: Store | null) => useSyncExternalStore(store ? store.subscribe : () => () => {}, store ? store.get : () => [] as Entry[], () => [] as Entry[]);

/** Renders `children` in the host instead of in place. With no provider (tests) it renders inline. */
export function Portal({ children, layer = 'sheet' }: { children: React.ReactNode; layer?: Layer }) {
  const store = useContext(Ctx);
  const id = useId();
  const quiet = useQuiet();
  // contexts do not cross the host, so carry the one that matters (farewell's quiet motion)
  const node = quiet ? <QuietMotion>{children}</QuietMotion> : children;
  useLayoutEffect(() => { store?.set(id, node, layer); });
  useLayoutEffect(() => () => store?.remove(id), [store, id]);
  return store ? null : <>{children}</>;
}

/** Imperative API: open any element as an overlay and close it by id. */
export function useSheet() {
  const store = useContext(Ctx);
  const ids = useRef(0);
  const prefix = useId();
  const open = useCallback((node: React.ReactNode, layer: Layer = 'sheet') => {
    const id = `${prefix}-${ids.current++}`;
    store?.set(id, node, layer);
    return id;
  }, [store, prefix]);
  const update = useCallback((id: string, node: React.ReactNode, layer: Layer = 'sheet') => store?.set(id, node, layer), [store]);
  const close = useCallback((id: string) => store?.remove(id), [store]);
  return useMemo(() => ({ open, update, close }), [open, update, close]);
}

/** True while a sheet or celebration is open (toasts do not count). */
export function useOverlayOpen() {
  const store = useContext(Ctx);
  return useSyncExternalStore(store ? store.subscribe : () => () => {}, () => (store ? store.get().some((e) => e.layer !== 'toast') : false), () => false);
}

/** The screens. Hidden from assistive tech and made inert on the web while an overlay is open. */
export function AppLayer({ children }: { children: React.ReactNode }) {
  const open = useOverlayOpen();
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const el = document.getElementById('pk-app');
    if (!el) return;
    if (open) { el.setAttribute('inert', ''); el.setAttribute('aria-hidden', 'true'); }
    else { el.removeAttribute('inert'); el.removeAttribute('aria-hidden'); }
    return () => { el.removeAttribute('inert'); el.removeAttribute('aria-hidden'); };
  }, [open]);
  const hide = open ? ({ importantForAccessibility: 'no-hide-descendants', accessibilityElementsHidden: true } as const) : null;
  return <View nativeID="pk-app" style={s.app} {...hide}>{children}</View>;
}

/** Mount once, after the screens, inside the phone frame. Covers the whole frame, tab bar included. */
export function SheetHost() {
  const store = useContext(Ctx);
  const entries = useEntries(store);
  if (!entries.length) return null;
  const sorted = [...entries].sort((a, b) => ORDER[a.layer] - ORDER[b.layer] || a.seq - b.seq);
  return (
    <View pointerEvents="box-none" style={s.host} nativeID="pk-overlays">
      {sorted.map((e) => <React.Fragment key={e.id}>{e.node}</React.Fragment>)}
    </View>
  );
}

const s = StyleSheet.create({
  app: { flex: 1 },
  host: { ...StyleSheet.absoluteFill, zIndex: 1250 },
});
