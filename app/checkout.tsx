import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../src/components/motion/AnimatedPressable';
import { Text } from '../src/components/ScaledText';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  SlideInDown,
  SlideInLeft,
  SlideInRight,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { Celebration } from '../src/components/juicy/Celebration';
import { BackButton } from '../src/components/BackButton';
import { Button } from '../src/components/Button';
import { AppleIcon, CheckIcon, ChevronRight, PinIcon } from '../src/components/Icons';
import { Switch } from '../src/components/Switch';
import { api } from '../src/data/api';
import { petImages } from '../src/data/images';
import { usePlan } from '../src/data/planStore';
import { AddressSuggestion, ArrivalWindow, VisitSlotDay } from '../src/data/types';
import { useApi } from '../src/data/useApi';
import { DEMO_PRICING_NOTE, quotePlan } from '../src/pricing';
import { go, useTopPad } from '../src/nav';
import { colors, fonts, radius, type } from '../src/theme';
import { useReduceMotion } from '../src/theme/useReduceMotion';
import { useTourTarget } from '../src/components/demo/useTourTarget';
import { Badge } from '../src/components/Badge';
import { Chip } from '../src/components/Chip';

const BAR_LABELS = ['Address', 'Access', 'Visit', 'Pay'];

export default function Checkout() {
  const top = useTopPad();
  const reduce = useReduceMotion();
  const [plan] = usePlan();
  const quote = quotePlan(plan);
  const slots = useApi<{ days: VisitSlotDay[]; windows: ArrivalWindow[] }>(() => api.getVisitSlots(), []);

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [addr, setAddr] = useState('');
  const [picked, setPicked] = useState<AddressSuggestion | null>(null);
  const [sugg, setSugg] = useState<AddressSuggestion[]>([]);
  const [gate, setGate] = useState('');
  const [inside, setInside] = useState(true);
  const [sms, setSms] = useState(true);
  const [dayId, setDayId] = useState('d1');
  const [winId, setWinId] = useState<'am' | 'pm'>('am');
  const [agreed, setAgreed] = useState(false);
  const [wallet, setWallet] = useState<'closed' | 'idle' | 'busy'>('closed');
  const tourFooter = useTourTarget('checkout-footer');
  const [pending, setPending] = useState<string | null>(null);
  const [party, setParty] = useState(true);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  useEffect(() => {
    if (picked) return;
    let live = true;
    api.searchAddresses(addr).then((r) => live && setSugg(r));
    return () => { live = false; };
  }, [addr, picked]);

  const day = slots?.days.find((d) => d.id === dayId);
  const win = slots?.windows.find((w) => w.id === winId);
  const visitSummary = day && win ? `${day.label} · ${win.label.toLowerCase()}` : '';
  const blocked = step === 0 && !picked;
  const go2 = (n: number) => { setDir(n > step ? 1 : -1); setStep(n); };
  const enter = reduce ? undefined : dir === 1 ? SlideInRight.duration(450) : SlideInLeft.duration(450);

  const confirmPay = async () => {
    setWallet('busy');
    const res = await api.submitCheckout({ address: addr, gateCode: gate, petsInside: inside, textUpdates: sms, dayId, windowId: winId, agreedToTerms: agreed });
    if (!alive.current) return;
    setWallet('closed');
    setPending(res.visitSummary);
  };

  if (pending !== null) {
    return (
      <Animated.View entering={FadeIn.duration(400)} style={[styles.root, { paddingTop: top + 48, paddingHorizontal: 24, paddingBottom: 32, alignItems: 'center', gap: 16 }]}>
        <Celebration visible={party} tone="sky" title="Request received!" stamp="First visit · pending" subtitle="Payment stays pending until your care team confirms." onContinue={() => setParty(false)} />
        <View style={styles.sandBox}><Sand reduce={reduce} /></View>
        <Text accessibilityRole="header" style={[type.h1, { fontSize: 24 }]}>Request received</Text>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 23, color: colors.text2, textAlign: 'center' }}>
          We’ll text you once your payment is approved and Bella’s first visit is confirmed.
        </Text>
        <View style={styles.pendingCard}>
          <Row label="Payment" value="Pending" valueColor={colors.goldDark} border />
          <Row label="First visit" value={pending} border />
          <Row label="Care Pro" value="Assigned after confirmation" valueColor={colors.text3} />
        </View>
        <View style={{ marginTop: 'auto', width: '100%' }}>
          <Button label="Go to Home" onPress={() => go('/')} />
        </View>
      </Animated.View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
      <View style={[styles.header, { top }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <BackButton onPress={() => (step > 0 ? go2(step - 1) : go('/plan'))} fallback="/plan" />
          <Text accessibilityRole="header" style={{ flex: 1, fontFamily: fonts.heading, fontSize: 19, color: colors.charcoal }}>Checkout</Text>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.text3 }}>Step {step + 1} of 4</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {BAR_LABELS.map((l, i) => (
            <View key={l} accessibilityLabel={`${l}${i <= step ? ', reached' : ''}`} style={{ flex: 1, height: 6, borderRadius: 6, backgroundColor: i <= step ? colors.coralFill : colors.border }} />
          ))}
        </View>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" style={{ marginTop: top + 84 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 140 }}>
        <Animated.View key={step} entering={enter} style={{ gap: 12 }}>
          {step === 0 && (
            <>
              <Text accessibilityRole="header" style={type.h1}>Where do we visit?</Text>
              <Text style={styles.label}>Home address</Text>
              <TextInput
                accessibilityLabel="Home address"
                value={addr}
                onChangeText={(t) => { setAddr(t); setPicked(null); }}
                autoCorrect={false}
                placeholder="Start typing your street"
                placeholderTextColor={colors.placeholder}
                style={styles.input}
              />
              {!picked && sugg.length > 0 && (
                <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170)} style={styles.suggBox}>
                  {sugg.map((g) => (
                    <Pressable
                      key={g.line1}
                      accessibilityRole="button"
                      accessibilityLabel={`${g.line1}, ${g.line2}`}
                      onPress={() => { setAddr(`${g.line1}, ${g.line2}`); setPicked(g); Haptics.selectionAsync().catch(() => {}); }}
                      style={styles.sugg}
                    >
                      <PinIcon size={16} />
                      <View style={{ gap: 1 }}>
                        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{g.line1}</Text>
                        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{g.line2}</Text>
                      </View>
                    </Pressable>
                  ))}
                </Animated.View>
              )}
              {picked && <MapPreview reduce={reduce} />}
            </>
          )}

          {step === 1 && (
            <>
              <Text accessibilityRole="header" style={type.h1}>How do we get in?</Text>
              <Text style={styles.label}>Gate or lockbox code (optional)</Text>
              <TextInput
                accessibilityLabel="Gate or lockbox code"
                value={gate}
                onChangeText={(t) => setGate(t.replace(/\D/g, '').slice(0, 8))}
                keyboardType="number-pad"
                maxLength={8}
                style={[styles.input, { fontFamily: fonts.heading, fontSize: 20, letterSpacing: 6 }]}
              />
              <View style={styles.secure}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.sageDark} strokeWidth={2} strokeLinecap="round">
                  <Rect x={5} y={11} width={14} height={9} rx={2} />
                  <Path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </Svg>
                <Text style={{ flex: 1, fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.sageDark }}>
                  Encrypted. Your Care Pro sees it only during the visit, and every view is logged.
                </Text>
              </View>
              <Text style={styles.label}>Notes for your Care Pro</Text>
              <TextInput accessibilityLabel="Notes for your Care Pro" value="Side gate latch sticks, push firmly" editable={false} style={[styles.input, { height: 52, fontFamily: fonts.bodyMedium, fontSize: 16 }]} />
              <Toggle label="Pets stay inside during yard visits" value={inside} onChange={setInside} />
              <Toggle label="Text me when my Care Pro is on the way" value={sms} onChange={setSms} />
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Text updates need your OK; reply STOP any time.</Text>
            </>
          )}

          {step === 2 && (
            <>
              <Text accessibilityRole="header" style={type.h1}>Pick a first visit</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4, paddingTop: 4 }}>
                {slots?.days.map((d) => {
                  const on = d.id === dayId;
                  return (
                    <Pressable
                      key={d.id}
                      accessibilityRole="button"
                      accessibilityLabel={d.label}
                      accessibilityState={{ selected: on }}
                      onPress={() => { setDayId(d.id); Haptics.selectionAsync().catch(() => {}); }}
                      style={[styles.dayBtn, { borderColor: on ? colors.charcoal : colors.border, backgroundColor: on ? colors.inverse : colors.card, transform: [{ translateY: on ? -3 : 0 }] }]}
                    >
                      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: on ? colors.onFill : colors.charcoal }}>{d.dow}</Text>
                      <Text style={{ fontFamily: fonts.heading, fontSize: 20, color: on ? colors.onFill : colors.charcoal }}>{d.num}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <Text style={styles.label}>Arrival window</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {slots?.windows.map((w) => {
                  const on = w.id === winId;
                  return (
                    <Pressable
                      key={w.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${w.label}, ${w.time}`}
                      accessibilityState={{ selected: on }}
                      onPress={() => setWinId(w.id)}
                      style={[styles.winBtn, { borderColor: on ? colors.charcoal : colors.border, backgroundColor: on ? colors.inverse : colors.card }]}
                    >
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: on ? colors.onFill : colors.charcoal }}>{w.label}</Text>
                      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: on ? colors.onFill : colors.charcoal, opacity: 0.8 }}>{w.time}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={styles.visitCard}>
                <Image source={petImages.bella} style={{ width: 46, height: 46, borderRadius: 14 }} accessibilityLabel="" />
                <View style={{ gap: 2, flex: 1 }}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>First yard visit for Bella</Text>
                  <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3 }}>{visitSummary}</Text>
                </View>
              </View>
            </>
          )}

          {step === 3 && (
            <>
              <Text accessibilityRole="header" style={type.h1}>Review and pay</Text>
              <View style={styles.reviewBox}>
                {quote.lines.map((l) => (
                  <View key={l.key} style={styles.reviewLine}>
                    <Text style={{ flex: 1, fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.charcoal }}>{l.name} · {l.detail.toLowerCase()}</Text>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>${l.amount}</Text>
                  </View>
                ))}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 14, paddingBottom: 10 }}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>Monthly total</Text>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>${quote.total}</Text>
                </View>
              </View>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 }}>
                {DEMO_PRICING_NOTE} Billing terms, timing and cancellation policy come from PawKeep’s approved service agreement. You can cancel online at any time from Manage plan.
              </Text>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: agreed }}
                accessibilityLabel="I agree to the service terms and privacy policy, and to automatic monthly renewal until I cancel."
                onPress={() => setAgreed(!agreed)}
                style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', minHeight: 44 }}
              >
                <View style={[styles.check, { borderColor: agreed ? colors.sage : colors.borderStrong, backgroundColor: agreed ? colors.sage : colors.card }]}>
                  {agreed ? <CheckIcon size={14} color={colors.onFill} strokeWidth={3.4} /> : null}
                </View>
                <Text style={{ flex: 1, fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.charcoal }}>
                  I agree to the service terms and privacy policy, and to automatic monthly renewal until I cancel.
                </Text>
              </Pressable>
            </>
          )}
        </Animated.View>
      </ScrollView>

      <View {...tourFooter} style={styles.footer}>
        {step < 3 ? (
          <Button
            label="Continue"
            disabled={blocked}
            onPress={() => go2(step + 1)}
            style={blocked ? { backgroundColor: colors.border } : null}
            textStyle={blocked ? { color: colors.text3 } : null}
          />
        ) : (
          <Button label="Pay" variant="black" height={56} radius={16} fontSize={17} disabled={!agreed} left={<AppleIcon size={18} />} onPress={() => setWallet('idle')} />
        )}
      </View>

      {wallet !== 'closed' && (
        <Animated.View entering={FadeIn.duration(250)} style={styles.walletScrim} accessibilityViewIsModal>
          <Animated.View entering={SlideInDown.duration(450)} style={styles.wallet}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>Wallet · demo</Text>
              <Chip label="Cancel" onPress={() => { if (wallet !== 'busy') setWallet('closed'); }} style={{ opacity: wallet === 'busy' ? 0.5 : 1 }} />
            </View>
            <View style={styles.cardRow}>
              <View style={{ width: 48, height: 32, borderRadius: 6, backgroundColor: colors.inverse }} />
              <View>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>Card ending 4242</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Test card for demo</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text3 }}>Pay PawKeep</Text>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>${quote.total} / month</Text>
            </View>
            {wallet === 'idle' ? (
              <Button label="Confirm with side button" variant="dark" height={56} radius={16} fontSize={16} left={<NudgeArrow reduce={reduce} />} onPress={confirmPay} />
            ) : (
              <View style={{ height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }} accessibilityLiveRegion="polite">
                <Spinner reduce={reduce} />
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>Sending to PawKeep…</Text>
              </View>
            )}
          </Animated.View>
        </Animated.View>
      )}
    </KeyboardAvoidingView>
  );
}

function Row({ label, value, valueColor, border }: { label: string; value: string; valueColor?: string; border?: boolean }) {
  return (
    <View style={[{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, gap: 12 }, border ? { borderBottomWidth: 1, borderBottomColor: colors.border } : null]}>
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.charcoal }}>{label}</Text>
      <Text style={{ flexShrink: 1, textAlign: 'right', fontFamily: fonts.bodyXBold, fontSize: 15, color: valueColor ?? colors.charcoal }}>{value}</Text>
    </View>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.toggle}>
      <Text style={{ flex: 1, fontFamily: fonts.bodyBold, fontSize: 15, color: colors.charcoal }}>{label}</Text>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={label} />
    </View>
  );
}

function MapPreview({ reduce }: { reduce: boolean }) {
  const drop = useSharedValue(reduce ? 1 : 0);
  const ripple = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    drop.value = withTiming(1, { duration: 600 });
    ripple.value = withDelay(500, withRepeat(withTiming(1, { duration: 1600 }), -1));
  }, [reduce, drop, ripple]);
  const pin = useAnimatedStyle(() => ({ opacity: Math.min(1, drop.value * 1.6), transform: [{ translateY: -40 * (1 - drop.value) }] }));
  const rip = useAnimatedStyle(() => ({ opacity: 0.6 * (1 - ripple.value), transform: [{ scale: 0.4 + 2.2 * ripple.value }] }));
  return (
    <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170)} style={styles.map} accessibilityLabel="Map preview of your address, in PawKeep coverage" accessible>
      <Svg viewBox="0 0 350 150" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
        <G stroke={colors.mapRoad} strokeWidth={12} fill="none" strokeLinecap="round">
          <Path d="M-10 50H360" />
          <Path d="M-10 112H360" />
          <Path d="M120 -10V160" />
          <Path d="M250 -10V160" />
        </G>
        <Rect x={140} y={66} width={92} height={32} rx={8} fill={colors.mapGreen} />
      </Svg>
      <Animated.View style={[styles.ripple, rip]} />
      <Animated.View style={[{ position: 'absolute', left: 158, top: 40 }, pin]}>
        <Svg width={34} height={34} viewBox="0 0 24 24" fill={colors.coral} stroke={colors.onFill} strokeWidth={1.5}>
          <Path d="M12 22s-7-6.4-7-12a7 7 0 0 1 14 0c0 5.6-7 12-7 12z" />
          <Circle cx={12} cy={10} r={2.6} fill={colors.onFill} />
        </Svg>
      </Animated.View>
      <Badge label="In coverage · Austin, TX (demo)" tone="sage" style={styles.coverage} />
    </Animated.View>
  );
}

function Sand({ reduce }: { reduce: boolean }) {
  const r = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    r.value = withRepeat(withSequence(withTiming(0, { duration: 1080 }), withTiming(180, { duration: 240 }), withTiming(180, { duration: 1080 })), -1);
  }, [reduce, r]);
  const s = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return (
    <Animated.View style={s}>
      <Svg width={44} height={44} viewBox="0 0 24 24" fill="none" stroke={colors.goldDark} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9" />
      </Svg>
    </Animated.View>
  );
}

function Spinner({ reduce }: { reduce: boolean }) {
  const r = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    r.value = withRepeat(withTiming(360, { duration: 800, easing: Easing.linear }), -1);
  }, [reduce, r]);
  const s = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return <Animated.View style={[{ width: 22, height: 22, borderRadius: 11, borderWidth: 3, borderColor: colors.border, borderTopColor: colors.charcoal }, s]} />;
}

function NudgeArrow({ reduce }: { reduce: boolean }) {
  const x = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    x.value = withRepeat(withTiming(5, { duration: 500 }), -1, true);
  }, [reduce, x]);
  const s = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <Animated.View style={s}>
      <ChevronRight size={18} color={colors.onFill} strokeWidth={2.4} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  header: { position: 'absolute', left: 20, right: 20, gap: 12, zIndex: 2 },
  label: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal },
  input: { height: 54, borderRadius: 16, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card, paddingHorizontal: 16, fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.charcoal },
  suggBox: { backgroundColor: colors.card, borderRadius: 16, overflow: 'hidden' },
  sugg: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  map: { height: 150, borderRadius: 20, backgroundColor: colors.mapBg, overflow: 'hidden' },
  ripple: { position: 'absolute', left: 165, top: 62, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.coralFill },
  coverage: { position: 'absolute', left: 12, bottom: 10 },
  secure: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.sageLight, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12 },
  toggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, backgroundColor: colors.card, borderRadius: 16, paddingVertical: 6, paddingHorizontal: 14, minHeight: 56 },
  dayBtn: { width: 60, height: 76, borderRadius: 18, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', gap: 2 },
  winBtn: { flex: 1, height: 64, borderRadius: 16, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', gap: 2 },
  visitCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 14, flexDirection: 'row', gap: 12, alignItems: 'center' },
  reviewBox: { backgroundColor: colors.card, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6 },
  reviewLine: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.border },
  check: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 30 },
  walletScrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,.45)', justifyContent: 'flex-end', zIndex: 20 },
  wallet: { margin: 8, backgroundColor: colors.card, borderRadius: 30, paddingTop: 18, paddingHorizontal: 20, paddingBottom: 22, gap: 12 },
  cancel: { minHeight: 44, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.surface, justifyContent: 'center' },
  cardRow: { flexDirection: 'row', gap: 12, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 12 },
  sandBox: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.goldTint, alignItems: 'center', justifyContent: 'center' },
  pendingCard: { width: '100%', backgroundColor: colors.card, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6 },
});
