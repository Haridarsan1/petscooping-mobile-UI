import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, LayoutChangeEvent, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown, runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Portal } from './overlay/SheetHost';
import { Text } from './ScaledText';
import { colors, fonts, radius, type } from '../theme';
import { haptic, spring } from '../theme/motion';
import { useReduceMotion } from '../theme/useReduceMotion';

type Props = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  /** accessibility label when there is no visible title */
  label?: string;
  /**
   * Snap points. auto: as tall as the content (never taller than 88% of the screen). half: up to 55%.
   * full: 88%. Content taller than the snap point scrolls under the fixed header.
   */
  snap?: 'auto' | 'half' | 'full';
  children: React.ReactNode;
};

export const SHEET_MAX = 0.88;
export const SHEET_HALF = 0.55;
/** Space under the last item: the safe-area inset plus this. */
export const SHEET_BOTTOM_PAD = 24;

/**
 * Bottom sheet. It is rendered through the app's SheetHost (see overlay/SheetHost.tsx), never inside the screen,
 * so it always sits above the tab bar, inside the phone frame on the web, with a scrim over everything.
 *
 * Layout: a full-screen scrim (tap to close), a sheet anchored to the bottom (max 88% of the screen), a fixed
 * opaque header (drag handle, title, close button, hairline), and a body that scrolls below the header with the
 * safe-area inset + 24 under the last item. It rises with a spring; with reduce motion it only fades. Dragging
 * the header down closes it, but the close button, the scrim and Escape (web) always work too. It is keyboard aware.
 * On the web focus moves into the sheet and is trapped there, Escape closes it, and focus goes back to the button
 * that opened it.
 */
export function BottomSheet({ visible, onClose, title, label, snap = 'auto', children }: Props) {
  if (!visible) return null;
  return <Portal layer="sheet"><Sheet onClose={onClose} title={title} label={label} snap={snap}>{children}</Sheet></Portal>;
}

const stack: { id: number; close: () => void }[] = [];
let nextId = 1;

let handoff: HTMLElement | null = null;
/** Web only: focus in, Tab trap, Escape (top sheet only) and focus back to the opener. */
function useWebDialog(panel: React.RefObject<unknown>, onClose: () => void, ready: boolean) {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });
  useEffect(() => {
    if (!ready || Platform.OS !== 'web' || typeof document === 'undefined') return;
    // a sheet opened from another sheet's button (More → Reschedule) inherits that sheet's opener, so focus still lands back on the page
    const active = document.activeElement as HTMLElement | null;
    const lost = !active || active === document.body || !document.contains(active);
    const opener = lost && handoff && document.contains(handoff) ? handoff : active;
    handoff = null;
    // the opener's ancestors, nearest first: if the opener is gone when the sheet closes (a "More" menu that closed), focus lands on the nearest one that is still there
    const ancestors: HTMLElement[] = [];
    for (let n = opener?.parentElement ?? null; n && n !== document.body; n = n.parentElement) ancestors.push(n);
    const id = nextId++;
    stack.push({ id, close: () => closeRef.current() });
    const el = panel.current as unknown as HTMLElement | null;
    const focusables = () => (el ? Array.from(el.querySelectorAll<HTMLElement>('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])')).filter((n) => !n.hasAttribute('disabled') && n.offsetParent !== null) : []);
    // the page behind goes inert in the same tick, which can drop focus, so try again once it has settled
    const focusIn = () => { if (!el || el.contains(document.activeElement)) return; el.focus({ preventScroll: true }); };
    focusIn();
    const retry = setTimeout(focusIn, 150);
    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1]?.id !== id) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeRef.current(); return; }
      if (e.key !== 'Tab' || !el) return;
      const list = focusables();
      if (!list.length) { e.preventDefault(); el.focus(); return; }
      const a = document.activeElement as HTMLElement | null;
      const i = a ? list.indexOf(a) : -1;
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); list[list.length - 1].focus(); }
      else if (!e.shiftKey && (i === list.length - 1 || i < 0)) { e.preventDefault(); list[0].focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      clearTimeout(retry);
      document.removeEventListener('keydown', onKey, true);
      const at = stack.findIndex((s) => s.id === id);
      if (at >= 0) stack.splice(at, 1);
      // Once the last sheet is gone: take inert/aria-hidden off the page first, then give focus back on the next frame.
      requestAnimationFrame(() => {
        if (stack.length > 0 || !opener || document.querySelector('#pk-overlays [role=dialog]')) return; // another sheet took over: leave the page inert
        const app = document.getElementById('pk-app');
        app?.removeAttribute('inert'); app?.removeAttribute('aria-hidden');
        const ok = (n: HTMLElement) => document.contains(n) && typeof n.focus === 'function';
        if (ok(opener)) { opener.focus({ preventScroll: true }); return; }
        let target: HTMLElement | null = null;
        {
          for (const a of ancestors) {
            if (!document.contains(a)) continue;
            target = a.matches('button,a[href],[tabindex]:not([tabindex="-1"])') ? a : a.querySelector<HTMLElement>('button:not([disabled]),[role=button],a[href],[tabindex]:not([tabindex="-1"])');
            if (target) break;
          }
        }
        target?.focus({ preventScroll: true });
      });
      handoff = opener;
      setTimeout(() => { if (handoff === opener) handoff = null; }, 400);
    };
  }, [panel, ready]);
}

function Sheet({ onClose, title, label, snap, children }: Omit<Props, 'visible'>) {
  const reduce = useReduceMotion();
  const insets = useSafeAreaInsets();
  const [screenH, setScreenH] = useState(0);
  const panel = useRef<React.ComponentRef<typeof View>>(null);
  useWebDialog(panel, onClose, screenH > 0);
  const y = useSharedValue(0);
  const pan = Gesture.Pan()
    .activeOffsetY(8)
    .failOffsetX([-30, 30])
    .onUpdate((e) => {
      y.value = Math.max(0, e.translationY);
    })
    .onEnd((e) => {
      if (e.translationY > 110 || e.velocityY > 900) runOnJS(onClose)();
      else y.value = reduce ? 0 : withSpring(0, spring.gentle);
    });
  const drag = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const onLayout = (e: LayoutChangeEvent) => setScreenH(e.nativeEvent.layout.height);
  const max = screenH * SHEET_MAX;
  const height = snap === 'full' ? max : undefined;
  const maxHeight = snap === 'half' ? screenH * SHEET_HALF : max;
  const web = Platform.OS === 'web';
  const dialog = web ? ({ role: 'dialog', 'aria-modal': true, 'aria-label': label ?? title ?? 'Dialog', tabIndex: -1 } as object) : null;
  const close = () => { haptic.tap(); onClose(); };
  return (
    <Animated.View entering={FadeIn.duration(reduce ? 120 : 250)} exiting={FadeOut.duration(reduce ? 80 : 200)} onLayout={onLayout} style={styles.scrim}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" tabIndex={-1} onPress={close} style={StyleSheet.absoluteFill} />
      {screenH > 0 ? (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} pointerEvents="box-none" style={styles.kav}>
          <Animated.View
            entering={reduce ? FadeIn.duration(120) : SlideInDown.springify().damping(spring.gentle.damping).stiffness(spring.gentle.stiffness + 60)}
            exiting={reduce ? FadeOut.duration(80) : SlideOutDown.duration(220)}
            style={[styles.sheet, { height, maxHeight }, reduce ? null : drag]}
          >
            <View ref={panel} accessibilityViewIsModal accessibilityLabel={label ?? title} style={styles.panel} {...dialog}>
              <GestureDetector gesture={pan}>
                <View style={styles.header} nativeID="pk-sheet-header">
                  <View style={styles.handle} />
                  <View style={styles.titleRow}>
                    <Text style={[type.h2, styles.title]} numberOfLines={3} accessibilityRole="header">{title ?? ''}</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} hitSlop={6} style={styles.closeBtn}>
                      <Text style={styles.closeX}>✕</Text>
                    </Pressable>
                  </View>
                </View>
              </GestureDetector>
              <View style={styles.hairline} />
              <ScrollView
                nativeID="pk-sheet-body"
                {...(web ? ({ dataSet: { sheetBody: '1' } } as object) : null)}
                style={[styles.body, snap === 'full' ? { flexGrow: 1 } : null]}
                contentContainerStyle={[styles.bodyContent, { paddingBottom: insets.bottom + SHEET_BOTTOM_PAD }]}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {children}
              </ScrollView>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim, justifyContent: 'flex-end' },
  kav: { justifyContent: 'flex-end', maxHeight: '100%' },
  sheet: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    backgroundColor: colors.cream,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    overflow: 'hidden',
  },
  panel: { flexShrink: 1, flexGrow: 1, minHeight: 0, backgroundColor: colors.cream, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) },
  header: { backgroundColor: colors.cream, paddingTop: 10, paddingLeft: 24, paddingRight: 12, gap: 4 },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 5, backgroundColor: colors.borderStrong },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52, paddingBottom: 4 },
  title: { flex: 1, paddingVertical: 4, fontSize: 24, lineHeight: 30 },
  closeBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  closeX: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  hairline: { height: StyleSheet.hairlineWidth, backgroundColor: colors.borderStrong },
  body: { flexGrow: 0, flexShrink: 1 },
  bodyContent: { gap: 12, paddingHorizontal: 24, paddingTop: 16 },
});
