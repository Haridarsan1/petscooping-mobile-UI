import React, { useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../../src/components/ScaledText';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { BackButton } from '../../../src/components/BackButton';
import { QuietMotion } from '../../../src/components/motion/QuietMotion';
import { Button } from '../../../src/components/Button';
import { CheckIcon } from '../../../src/components/Icons';
import { FAREWELL } from '../../../src/data/appContent';
import { CASE_STEPS, useCases } from '../../../src/data/caseStore';
import { setFarewell } from '../../../src/data/appState';
import { petImages } from '../../../src/data/images';
import { go, useTopPad } from '../../../src/nav';
import { colors, fonts, radius } from '../../../src/theme';
import { useReduceMotion } from '../../../src/theme/useReduceMotion';

/**
 * Farewell care: a gentle, unhurried screen. Entrance animations are slow fades only. Confirming
 * plan changes switches farewell mode on for the pet (celebrations, promotions and reminders off).
 * The pet here is the design's "Pepper" demo scenario regardless of the route id.
 */
export default function Farewell() {
  return (
    <QuietMotion>
      <FarewellScreen />
    </QuietMotion>
  );
}

function FarewellScreen() {
  const top = useTopPad();
  const reduce = useReduceMotion();
  const [stage, setStage] = useState<0 | 1 | 2>(0);
  const [callback, setCallback] = useState(false);
  const planCase = useCases().find((c) => c.petId === 'pepper');
  const soft = (delay: number) => (reduce ? undefined : FadeInDown.duration(1200).delay(delay));

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={{ height: 250, overflow: 'hidden' }}>
          <Animated.View entering={reduce ? undefined : FadeIn.duration(1600)} style={[StyleSheet.absoluteFill, Platform.OS === 'web' ? ({ filter: 'saturate(.55) brightness(1.02)' } as object) : null]}>
            <Image
              source={petImages.pepper}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              accessibilityLabel="Pepper, a beagle, looking up softly"
            />
            {Platform.OS !== 'web' ? <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(243,239,233,.35)' }]} /> : null}
          </Animated.View>
          <BackButton label="Back" translucent fallback="/pets" style={{ position: 'absolute', left: 16, top: Math.max(52, top), backgroundColor: 'rgba(243,239,233,.92)' }} />
          <View style={styles.demoTag}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 11, color: colors.text2 }}>Demo scenario</Text></View>
        </View>

        <View style={styles.sheet}>
          <Animated.View entering={soft(200)} style={{ gap: 6 }}>
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: '#4E6651' }}>{FAREWELL.subtitle}</Text>
            <Text accessibilityRole="header" style={{ fontFamily: fonts.headingMedium, fontSize: 24, lineHeight: 31, color: colors.charcoal }}>We’re here with you, every step.</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 24, color: colors.text2 }}>
              There’s no rush and nothing you need to organise alone. Your Care Coordinator will guide you through what happens next.
            </Text>
          </Animated.View>

          <Animated.View entering={soft(500)} style={styles.card}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <View style={styles.cc}><Text style={{ fontFamily: fonts.bodyXBold, color: colors.sageDark }}>CC</Text></View>
              <View style={{ gap: 2, flex: 1 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>Your Care Coordinator</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Will reach out to talk it through</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label={callback ? 'Request noted' : 'Call me'} variant="dark" flex height={48} fontSize={14} disabled={callback} onPress={() => setCallback(true)} />
              <Button label="Message" variant="light" flex height={48} fontSize={14} onPress={() => go('/chat')} />
            </View>
            {callback ? (
              <Animated.Text entering={FadeIn.duration(800)} accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.sageDark }}>
                Your request is noted in this demo. In the live app your Care Coordinator will confirm a time with you.
              </Animated.Text>
            ) : null}
          </Animated.View>

          <Animated.View entering={soft(800)} style={{ gap: 10 }}>
            <Text style={styles.h2}>What happens next</Text>
            <View style={[styles.card, { paddingVertical: 6, gap: 0 }]}>
              {FAREWELL.steps.map(([t, d], i) => (
                <View key={t} style={[{ flexDirection: 'row', gap: 12, paddingVertical: 12 }, i < 3 ? { borderBottomWidth: 1, borderBottomColor: colors.border } : null]}>
                  <View style={styles.num}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.sageDark }}>{i + 1}</Text></View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{t}</Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.text3 }}>{d}</Text>
                  </View>
                </View>
              ))}
            </View>
          </Animated.View>

          <Animated.View entering={soft(1100)} style={{ gap: 10 }}>
            <Text style={styles.h2}>Already taken care of</Text>
            <View style={[styles.card, { gap: 10 }]}>
              {FAREWELL.done.map((t) => (
                <View key={t} style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ marginTop: 1 }}><CheckIcon size={18} color={colors.sage} strokeWidth={2.6} /></View>
                  <Text style={{ flex: 1, fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.charcoal }}>{t}</Text>
                </View>
              ))}
              {stage === 0 ? <Button label="Review plan changes" variant="outline" height={46} fontSize={14} style={{ borderColor: colors.sage }} textStyle={{ color: colors.sageDark }} onPress={() => setStage(1)} /> : null}
              {stage === 1 ? (
                <Animated.View entering={FadeIn.duration(800)} style={{ gap: 10, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 }}>
                  <View style={styles.change}><Text style={styles.changeTxt}>Pepper’s grooming</Text><Text style={styles.changeVal}>Pause</Text></View>
                  <View style={styles.change}><Text style={styles.changeTxt}>Pepper’s home vet care</Text><Text style={styles.changeVal}>Keep until visit</Text></View>
                  <Button label="Confirm these changes" variant="dark" height={46} fontSize={14} onPress={() => { setStage(2); setFarewell('pepper', true); }} />
                </Animated.View>
              ) : null}
              {stage === 2 ? (
                <Animated.Text entering={FadeIn.duration(800)} accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 19, color: colors.sageDark }}>
                  Sent to your Care Coordinator. They’ll confirm billing with you before anything changes.
                </Animated.Text>
              ) : null}
            </View>
          </Animated.View>

          {planCase ? (
            <Animated.View entering={soft(1300)} style={[styles.card, { gap: 8 }]} accessibilityLabel="Pepper’s care plan, updated by your Care Coordinator">
              <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>Where things are</Text>
              {CASE_STEPS.map((s) => {
                const on = !!planCase.done[s.id];
                return (
                  <View key={s.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }} accessible accessibilityLabel={`${s.label}: ${on ? 'done' : 'not yet'}`}>
                    <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? colors.sage : colors.borderStrong, backgroundColor: on ? colors.sageLight : colors.card, alignItems: 'center', justifyContent: 'center' }}>
                      {on ? <CheckIcon size={11} color={colors.sageDark} strokeWidth={3.2} /> : null}
                    </View>
                    <Text style={{ flex: 1, fontFamily: fonts.bodyMedium, fontSize: 13.5, lineHeight: 19, color: on ? colors.charcoal : colors.text3 }}>{on ? s.owner : s.label}</Text>
                  </View>
                );
              })}
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3 }}>Take all the time you need. Nothing changes without you.</Text>
            </Animated.View>
          ) : null}

          <Animated.View entering={soft(1400)} style={[styles.card, { flexDirection: 'row', gap: 14, alignItems: 'center' }]}>
            <Image
              source={petImages.pepper}
              style={[{ width: 64, height: 64, borderRadius: 18 }, Platform.OS === 'web' ? ({ filter: 'saturate(.55)' } as object) : { opacity: 0.85 }]}
              accessibilityLabel=""
            />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>Pepper’s memory page</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.text3 }}>Photos and timeline are kept. Open it whenever you’re ready.</Text>
            </View>
          </Animated.View>

          <Animated.View entering={soft(1600)} style={[styles.card, { backgroundColor: colors.sageLight, gap: 6, padding: 16 }]}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.sageDark }}>Grief is love with nowhere to go</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19.5, color: colors.sageDark }}>
              If you’d like to talk to someone, we can connect you with pet-loss support resources.
            </Text>
            <Button label="Find support" variant="ghost" height={44} fontSize={14} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} textStyle={{ color: '#4E6651' }} onPress={() => go('/chat')} />
          </Animated.View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  demoTag: { position: 'absolute', right: 16, top: 60, backgroundColor: 'rgba(243,239,233,.92)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  sheet: { marginTop: -28, backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 24, paddingHorizontal: 22, gap: 16 },
  card: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 16, gap: 12 },
  cc: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.sageLight, alignItems: 'center', justifyContent: 'center' },
  h2: { fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal },
  num: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.sageLight, alignItems: 'center', justifyContent: 'center' },
  change: { flexDirection: 'row', justifyContent: 'space-between' },
  changeTxt: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.charcoal },
  changeVal: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal },
});
