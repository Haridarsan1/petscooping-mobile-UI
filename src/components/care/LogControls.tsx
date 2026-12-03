import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { BowlEmpty, Illustration, IllustrationName } from '../illustrations';
import { Button } from '../Button';
import { Text } from '../ScaledText';
import { Chip } from '../Chip';
import { fmtMin, itemSourceLine } from './sourceText';
import { useT } from '../../data/i18n';
import { colors, fonts } from '../../theme';
import { haptic, spring } from '../../theme/motion';
import { useReduceMotion } from '../../theme/useReduceMotion';

export { itemSourceLine };

/** A value with its source one tap away: "Set by you", "From your vet", "Logged by Alex · 7:42 AM". */
export function SourceTap({ children, source, style }: { children: React.ReactNode; source: string; style?: object }) {
  const [open, setOpen] = useState(false);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${typeof children === 'string' ? children : ''} Source`} accessibilityState={{ expanded: open }} onPress={() => setOpen((o) => !o)} style={[{ minHeight: 44, justifyContent: 'center', alignItems: 'center' }, style]}>
      <Text style={styles.srcMain}>{children} <Text style={{ color: colors.text3 }}>ⓘ</Text></Text>
      {open ? <Text accessibilityLiveRegion="polite" style={styles.srcLine}>{source}</Text> : null}
    </Pressable>
  );
}

/** Round − and + buttons around a big readout. Every number the owner enters goes through one of these. */
export function Stepper({ label, value, onMinus, onPlus, minusLabel, plusLabel, big, plusOff }: { label: string; value: string; onMinus: () => void; onPlus: () => void; minusLabel: string; plusLabel: string; big?: boolean; plusOff?: boolean }) {
  const t = useT();
  return (
    <View style={styles.stepper} accessible={false}>
      <Pressable accessibilityRole="button" accessibilityLabel={t(minusLabel)} onPress={onMinus} style={styles.round}><Text style={styles.sign}>−</Text></Pressable>
      <Text accessibilityLabel={`${t(label)} ${value}`} accessibilityLiveRegion="polite" style={[styles.readout, big ? { fontSize: 34 } : null]}>{value}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={t(plusLabel)} accessibilityState={{ disabled: !!plusOff }} onPress={plusOff ? undefined : onPlus} style={[styles.round, plusOff ? { opacity: 0.35 } : null]}><Text style={styles.sign}>+</Text></Pressable>
    </View>
  );
}

/** When it happened: defaults to now, 5-minute steps, never later than the demo clock. */
export function WhenRow({ at, onChange, max }: { at: number; onChange: (m: number) => void; max: number }) {
  const t = useT();
  return (
    <View style={{ alignItems: 'center', gap: 2 }}>
      <Stepper label="Time" value={fmtMin(at)} minusLabel="5 minutes earlier" plusLabel="5 minutes later" onMinus={() => onChange(Math.max(0, at - 5))} onPlus={() => onChange(Math.min(max, at + 5))} plusOff={at >= max} />
      {at !== max ? <Pressable accessibilityRole="button" accessibilityLabel={t('Set the time to now')} onPress={() => onChange(max)} style={styles.nowBtn}><Text style={styles.nowTxt}>{t('Now')}</Text></Pressable> : null}
    </View>
  );
}

/** Who did it: the people in the household, you first by default. */
export function WhoRow({ members, by, onChange }: { members: string[]; by: string; onChange: (n: string) => void }) {
  if (members.length < 2) return null;
  return (
    <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
      {members.map((m) => <Chip key={m} label={m} selected={by === m} onPress={() => onChange(m)} />)}
    </View>
  );
}

export type Option<T extends string> = { id: T; label: string; art: IllustrationName; dim?: number };
/** Big picture buttons, one chosen at a time. A tap bounces the pick. */
export function ChoiceRow<T extends string>({ options, value, onChange, size = 56 }: { options: Option<T>[]; value: T | null; onChange: (v: T) => void; size?: number }) {
  const t = useT();
  return (
    <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center', alignSelf: 'stretch' }}>
      {options.map((o) => <Choice key={o.id} o={o} on={value === o.id} size={size} label={t(o.label)} onPress={() => onChange(o.id)} />)}
    </View>
  );
}
function Choice<T extends string>({ o, on, size, label, onPress }: { o: Option<T>; on: boolean; size: number; label: string; onPress: () => void }) {
  const reduce = useReduceMotion();
  const k = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: k.value }] }));
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      onPress={() => { haptic.tap(); if (!reduce) k.value = withSequence(withSpring(1.12, spring.bouncy), withSpring(1, spring.bouncy)); onPress(); }}
      style={[styles.choice, on ? styles.choiceOn : null]}
    >
      <Animated.View style={style}>
        {o.art === 'bowl' ? <View style={{ width: size, height: size }}><BowlEmpty size={size} /><View style={[StyleSheet.absoluteFill, { opacity: o.dim ?? 1 }]}><Illustration name="bowl" size={size} /></View></View> : <Illustration name={o.art} size={size} />}
      </Animated.View>
      <Text style={[styles.choiceTxt, on ? { color: colors.charcoal } : null]}>{label}</Text>
    </Pressable>
  );
}

/** Minutes by real timer or by hand. The timer counts real seconds; Stop gives whole minutes (at least 1). */
export function DurationInput({ onChange }: { onChange: (min: number | null, timer: boolean) => void }) {
  const t = useT();
  const [mode, setMode] = useState<'timer' | 'manual'>('timer');
  const [secs, setSecs] = useState(0);
  const [running, setRunning] = useState(false);
  const [manual, setManual] = useState<number | null>(null);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => { if (tick.current) clearInterval(tick.current); }, []);
  const start = () => { haptic.tap(); setRunning(true); onChange(null, true); tick.current = setInterval(() => setSecs((s) => s + 1), 1000); };
  const stop = () => {
    if (tick.current) clearInterval(tick.current);
    setRunning(false);
    haptic.success();
    onChange(Math.max(1, Math.round(secs / 60)), true);
  };
  const mm = Math.floor(secs / 60);
  const ss = String(secs % 60).padStart(2, '0');
  const switchTo = (m: 'timer' | 'manual') => { if (running) return; setMode(m); setSecs(0); setManual(null); onChange(null, m === 'timer'); };
  return (
    <View style={{ alignItems: 'center', gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label={t('Timer')} selected={mode === 'timer'} onPress={() => switchTo('timer')} />
        <Chip label={t('Minutes')} selected={mode === 'manual'} onPress={() => switchTo('manual')} />
      </View>
      {mode === 'timer' ? (
        <>
          <Text style={styles.timer}>{mm}:{ss}</Text>
          {running ? <Button label={t('Stop')} variant="dark" height={52} onPress={stop} /> : <Button label={secs > 0 ? t('Start again') : t('Start')} variant="green" height={52} onPress={() => { setSecs(0); start(); }} />}
        </>
      ) : (
        <Stepper
          label="Minutes" big value={manual === null ? '—' : `${manual} min`} minusLabel="5 fewer minutes" plusLabel="5 more minutes"
          onMinus={() => { const v = Math.max(1, (manual ?? 5) - 5); setManual(v); onChange(v, false); }}
          onPlus={() => { const v = Math.min(480, (manual ?? 0) + 5); setManual(v); onChange(v, false); }}
        />
      )}
    </View>
  );
}

/** The one warning before a second feeding: names who fed and when, and asks. */
export function DuplicateNotice({ text, onLog, onCancel }: { text: string; onLog: () => void; onCancel: () => void }) {
  const t = useT();
  return (
    <View accessibilityRole="alert" style={styles.dup}>
      <Illustration name="bowl" size={72} />
      <Text style={styles.dupTxt}>{text}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label={t('Cancel')} variant="light" height={48} flex onPress={onCancel} />
        <Button label={t('Log another')} variant="primary" height={48} flex onPress={onLog} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  round: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.card, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  sign: { fontFamily: fonts.heading, fontSize: 26, color: colors.charcoal, lineHeight: 30 },
  readout: { fontFamily: fonts.heading, fontSize: 26, color: colors.charcoal, minWidth: 112, textAlign: 'center' },
  nowBtn: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center' },
  nowTxt: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.coral },
  choice: { flex: 1, maxWidth: 96, minWidth: 76, paddingVertical: 10, borderRadius: 22, borderWidth: 3, borderColor: colors.border, backgroundColor: colors.card, alignItems: 'center', gap: 4, minHeight: 44 },
  choiceOn: { borderColor: colors.leaf, backgroundColor: colors.leafTint },
  choiceTxt: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.text2, textAlign: 'center' },
  srcMain: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text2, textAlign: 'center' },
  srcLine: { fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.leafInk, textAlign: 'center' },
  timer: { fontFamily: fonts.heading, fontSize: 52, color: colors.charcoal },
  dup: { alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: 24, padding: 18, borderWidth: 2, borderColor: colors.gold },
  dupTxt: { fontFamily: fonts.bodyXBold, fontSize: 18, lineHeight: 24, color: colors.charcoal, textAlign: 'center' },
});
