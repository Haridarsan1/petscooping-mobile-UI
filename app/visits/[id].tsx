import React, { useEffect, useRef, useState } from 'react';
import { ScreenSkeleton } from '../../src/components/ScreenSkeleton';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { Text } from '../../src/components/ScaledText';
import Animated, {
  FadeInDown,
  ZoomIn,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { BackButton } from '../../src/components/BackButton';
import { Button } from '../../src/components/Button';
import { ChatIcon } from '../../src/components/Icons';
import { VISIT_REACTIONS, VisitDef } from '../../src/data/appContent';
import { api } from '../../src/data/api';
import { useApi } from '../../src/data/useApi';
import { go, useTopPad } from '../../src/nav';
import { chunky, colors, fonts, radius, type } from '../../src/theme';
import { useLoop } from '../../src/theme/useLoop';
import { useReduceMotion } from '../../src/theme/useReduceMotion';
import { isVisitDone } from '../../src/data/moments';
import { Image } from 'expo-image';
import { questEvent } from '../../src/data/quests';
import { HeroEnter } from '../../src/components/motion/HeroEnter';
import { Celebration } from '../../src/components/juicy/Celebration';
import { PhotoViewer, ViewerPhoto } from '../../src/components/motion/PhotoViewer';
import { petImages, serviceImages } from '../../src/data/images';
import { thankPro } from '../../src/data/proOps';
import { customerVisitStage } from '../../src/data/schedule';
import { useTourTarget } from '../../src/components/demo/useTourTarget';
import { BeforeAfter, GroomScene, YardScene } from '../../src/components/care/VisitScene';
import { sceneFor } from '../../src/data/visitScene';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const ROUTE = 'M40 90H250V210H290';
const SEGS: [number, number, number, number][] = [[40, 90, 250, 90], [250, 90, 250, 210], [250, 210, 290, 210]];
const TOTAL = 210 + 120 + 40;
function along(t: number) {
  'worklet';
  let d = t * TOTAL;
  const lens = [210, 120, 40];
  for (let i = 0; i < 3; i++) {
    if (d <= lens[i] || i === 2) {
      const k = Math.min(1, d / lens[i]);
      const s = SEGS[i];
      return { x: s[0] + (s[2] - s[0]) * k, y: s[1] + (s[3] - s[1]) * k };
    }
    d -= lens[i];
  }
  return { x: 290, y: 210 };
}

const GRADS: [string, string][] = [[colors.mapGreen, colors.sage], [colors.borderStrong, colors.text3], [colors.pink, colors.coral]];

export default function VisitRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const visit = useApi<VisitDef | null>(() => api.getVisit(String(id)), [id]);
  const top = useTopPad();
  if (visit === undefined) return <ScreenSkeleton variant="detail" />;
  if (visit === null) {
    return (
      <View style={[styles.root, { paddingTop: top, paddingHorizontal: 24, gap: 12 }]}>
        <BackButton fallback="/" />
        <Text accessibilityRole="header" style={type.h1}>Visit not found</Text>
      </View>
    );
  }
  return <HeroEnter><Visit visit={visit} top={top} /></HeroEnter>;
}

function Visit({ visit, top }: { visit: VisitDef; top: number }) {
  const reduce = useReduceMotion();
  const tourSteps = useTourTarget('visit-steps');
  // A Care Pro finishing this visit (cross-role moment) shows it as Completed with its report.
  const [stage, setStage] = useState(isVisitDone(visit.id) ? 4 : customerVisitStage(visit.id) ?? visit.initialStage);
  const [slide, setSlide] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null);
  const [react, setReact] = useState<string | null>(null);
  const [flyer, setFlyer] = useState(0);
  const flyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (flyTimer.current) clearTimeout(flyTimer.current); }, []);

  const [headline, subline] = visit.heads[stage];
  const reactions = VISIT_REACTIONS(visit.petName);
  const cur = reactions.find((r) => r.id === react);
  const complete = stage === 4;
  const scene = sceneFor(visit.service);
  const [partyReport, setPartyReport] = useState(false);
  useEffect(() => { questEvent('report'); }, []);

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {scene === 'yard' ? <YardScene stage={stage} /> : scene === 'groom' ? <GroomScene stage={stage} /> : <MapView moving={stage === 1} reduce={reduce} />}
        <BackButton label="Back to Home" fallback="/" style={{ position: 'absolute', left: 16, top: Math.max(52, top - 0) }} />

        <View style={styles.sheet}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ gap: 4, flex: 1 }}>
              <Text style={styles.eyebrow}>{visit.service}</Text>
              <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[type.h1, { fontSize: 24 }]}>{headline}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text3 }}>{subline}</Text>
            </View>
            <Beat reduce={reduce} />
          </View>

          <View {...tourSteps} style={[styles.steps, chunky]}>
            {visit.steps.map((s, i) => {
              const done = i < stage;
              const now = i === stage;
              const last = i === visit.steps.length - 1;
              return (
                <View key={s.name} style={{ flexDirection: 'row', gap: 14 }}>
                  <View style={{ alignItems: 'center', width: 22 }}>
                    <View
                      style={[
                        styles.stepDot,
                        done ? { backgroundColor: colors.sage } : now ? { backgroundColor: colors.card, borderWidth: 5, borderColor: colors.coral, transform: [{ scale: 1.15 }] } : { backgroundColor: colors.card, borderWidth: 2, borderColor: colors.borderStrong },
                      ]}
                    />
                    {!last ? <View style={{ width: 2, flex: 1, minHeight: 14, backgroundColor: done ? colors.sage : colors.border }} /> : null}
                  </View>
                  <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 14 }}>
                    <Text style={{ fontFamily: now ? fonts.bodyXBold : fonts.bodySemi, fontSize: 16, color: i <= stage ? colors.charcoal : colors.text3 }}>{s.name}</Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3 }}>{i <= stage ? s.time : ''}</Text>
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.pro}>
            <View style={styles.proAvatar}><Text style={{ fontFamily: fonts.bodyXBold, color: colors.coralPressed }}>CP</Text></View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>Your Care Pro</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3 }}>{visit.gateNote}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Message your Care Pro" onPress={() => go('/chat')} style={styles.msgBtn}>
              <ChatIcon size={18} />
            </Pressable>
          </View>

          {complete ? (
            <ReportCard
              visit={visit}
              onPhoto={(i) => setViewer(i)}
              slide={slide}
              setSlide={setSlide}
              reduce={reduce}
              reactions={reactions}
              react={react}
              flyer={flyer}
              cur={cur?.id ?? null}
              onReact={(id) => {
                setReact(id);
                thankPro(visit.id, id, reactions.find((r) => r.id === id)?.label ?? id); // credited to the Pro (end-of-day summary)
                setFlyer((f) => f + 1);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                if (flyTimer.current) clearTimeout(flyTimer.current);
                flyTimer.current = setTimeout(() => setFlyer(0), 1300);
              }}
            />
          ) : null}

          {stage < 4 ? <Button label="Demo: simulate next update" variant="outline" height={52} fontSize={15} style={{ borderStyle: 'dashed', borderColor: colors.borderStrong }} textStyle={{ color: colors.text2 }} onPress={() => { const n = Math.min(4, stage + 1); setStage(n); if (n === 4) setPartyReport(true); }} /> : null}
          <Button label="See it on the lock screen" variant="dark" height={48} fontSize={15} onPress={() => go('/demo/lock-screen')} />
        </View>
      </ScrollView>
      <Celebration visible={partyReport} tone="leaf" title="Report arrived!" subtitle={`${visit.petName}’s visit report and photos are ready.`} onContinue={() => setPartyReport(false)} />
      {viewer !== null ? <PhotoViewer photos={samplePhotos(visit)} start={viewer} onClose={() => setViewer(null)} /> : null}
    </View>
  );
}

function Beat({ reduce }: { reduce: boolean }) {
  const p = useLoop(1500, 0);
  const ring = useAnimatedStyle(() => ({ opacity: 0.6 * (1 - p.value), transform: [{ scale: 1 + 0.9 * p.value }] }));
  return (
    <View style={{ width: 14, height: 14, marginTop: 8 }} accessibilityElementsHidden>
      {reduce ? null : <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 7, backgroundColor: colors.coralFill }, ring]} />}
      <View style={[StyleSheet.absoluteFill, { borderRadius: 7, backgroundColor: colors.coralFill }]} />
    </View>
  );
}

function MapView({ moving, reduce }: { moving: boolean; reduce: boolean }) {
  const march = useLoop(800, 0);
  const travel = useLoop(7000, 0);
  const dash = useAnimatedProps(() => ({ strokeDashoffset: -24 * march.value }));
  const halo = useAnimatedProps(() => { const p = along(travel.value); return { cx: p.x, cy: p.y }; });
  const dot = useAnimatedProps(() => { const p = along(travel.value); return { cx: p.x, cy: p.y }; });
  return (
    <View style={{ height: 300, backgroundColor: colors.mapBg, overflow: 'hidden' }}>
      <Svg viewBox="0 0 390 300" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill} accessibilityLabel="Map showing your Care Pro’s route to your home">
        <G stroke={colors.mapRoad} strokeWidth={14} fill="none" strokeLinecap="round">
          <Path d="M-10 90H400" /><Path d="M-10 210H400" /><Path d="M90 -10V310" /><Path d="M250 -10V310" /><Path d="M330 -10V310" />
        </G>
        <G fill={colors.mapBlock}>
          <Rect x={108} y={108} width={124} height={84} rx={10} /><Rect x={268} y={108} width={44} height={84} rx={10} />
          <Rect x={108} y={228} width={124} height={70} rx={10} /><Rect x={-10} y={108} width={82} height={84} rx={10} />
        </G>
        <Rect x={268} y={228} width={44} height={60} rx={10} fill={colors.mapGreen} />
        <AnimatedPath d={ROUTE} fill="none" stroke={colors.coral} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="10 14" animatedProps={reduce ? undefined : dash} />
        <G transform="translate(290 218)">
          <Circle r={22} fill={colors.coral} opacity={0.18} />
          <Circle r={12} fill={colors.coral} />
          <Path d="M-5 -1L0 -6L5 -1V5H-5z" fill={colors.onFill} />
        </G>
        {moving ? (
          <>
            <AnimatedCircle r={16} fill={colors.inverse} opacity={0.2} animatedProps={halo} />
            <AnimatedCircle r={10} fill={colors.inverse} stroke={colors.onFill} strokeWidth={3} animatedProps={dot} />
          </>
        ) : null}
      </Svg>
    </View>
  );
}

/** Sample report photos (the demo has no real visit photos): the pet plus a photo for the service. */
function samplePhotos(visit: VisitDef): ViewerPhoto[] {
  const svc = /yard/i.test(visit.service) ? serviceImages.yardAfter : /litter/i.test(visit.service) ? serviceImages.litter : /groom/i.test(visit.service) ? serviceImages.groomDog : serviceImages.vet;
  return [{ source: petImages[visit.petImage], caption: `${visit.petName} (sample photo)` }, { source: svc, caption: `${visit.service.split(' · ')[0]} (sample photo)` }];
}

function ReportCard({ visit, slide, setSlide, reduce, reactions, react, flyer, cur, onReact, onPhoto }: {
  visit: VisitDef; slide: number; setSlide: (n: number) => void; reduce: boolean; reactions: ReturnType<typeof VISIT_REACTIONS>; react: string | null; flyer: number; cur: string | null; onReact: (id: string) => void; onPhoto: (i: number) => void;
}) {
  const r = visit.report;
  const [info, setInfo] = useState(false);
  const [w, setW] = useState(0);
  const x = useSharedValue(0);
  useEffect(() => {
    x.value = reduce ? -slide * w : withTiming(-slide * w, { duration: 500 });
  }, [slide, w, reduce, x]);
  const track = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const fill = useSharedValue(reduce ? 4 : 88);
  useEffect(() => {
    fill.value = reduce ? 4 : withDelay(600, withTiming(4, { duration: 1200 }));
  }, [reduce, fill]);
  const ring = useAnimatedProps(() => ({ strokeDashoffset: fill.value }));
  const selected = reactions.find((a) => a.id === cur);

  return (
    <Animated.View entering={reduce ? undefined : FadeInDown.springify().damping(10).stiffness(170)} style={[styles.report, chunky]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ gap: 2 }}>
          <Text style={styles.eyebrow}>Report card</Text>
          <Text accessibilityRole="header" style={{ fontFamily: fonts.heading, fontSize: 19, color: colors.charcoal }}>{r.title}</Text>
        </View>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.text3 }}>{r.minutes}</Text>
      </View>

      {/yard/i.test(visit.service) ? <BeforeAfter before={serviceImages.yardBefore} after={serviceImages.yardAfter} /> : null}
      <View style={{ height: 170, borderRadius: 20, overflow: 'hidden' }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        <Animated.View style={[{ flexDirection: 'row', height: 170, width: w * r.slides.length }, track]}>
          {r.slides.map((label, i) => (
            <Pressable key={label} accessibilityRole="button" accessibilityLabel={`${label} (sample photo ${i + 1} of ${r.slides.length}). Opens the photo viewer.`} onPress={() => onPhoto(i)} style={{ width: w, height: 170 }}>
              <Image source={samplePhotos(visit)[i % samplePhotos(visit).length].source} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel="" />
              <LinearGradient colors={['rgba(35,35,38,0)', 'rgba(35,35,38,.55)']} locations={[0.4, 1]} style={StyleSheet.absoluteFill} />
              <View style={{ flex: 1, justifyContent: 'flex-end', padding: 12, paddingBottom: 30 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.onFill }}>{label}</Text>
              </View>
            </Pressable>
          ))}
        </Animated.View>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 10, flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
          {r.slides.map((_, i) => (
            <Pressable key={i} accessibilityRole="button" accessibilityLabel={`Show photo ${i + 1}`} onPress={() => setSlide(i)} hitSlop={{ top: 14, bottom: 14, left: 6, right: 6 }}>
              <View style={{ height: 8, borderRadius: 8, backgroundColor: colors.card, opacity: i === slide ? 1 : 0.55, width: i === slide ? 22 : 8 }} />
            </Pressable>
          ))}
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {r.badges.map((b, i) => (
          <Animated.View key={b.label} entering={reduce ? undefined : ZoomIn.duration(550).delay(400 + i * 180)} style={styles.badge}>
            <View style={[styles.badgeIcon, { backgroundColor: b.color }]}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.onFill} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><Path d={b.path} /></Svg>
            </View>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, textAlign: 'center', lineHeight: 15, color: colors.charcoal }}>{b.label}</Text>
          </Animated.View>
        ))}
      </View>

      <Pressable accessibilityRole="button" accessibilityLabel={info ? 'Hide the notes' : 'Show the Care Pro’s notes'} accessibilityState={{ expanded: info }} onPress={() => setInfo(!info)} style={{ alignSelf: 'flex-start', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.headingBold, fontSize: 14, color: colors.charcoal }}>{info ? '×' : 'i'}</Text></View>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.text2 }}>Notes</Text>
      </Pressable>
      {info ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.text2 }}>{r.summary}</Text> : null}

      <View style={styles.ringNote}>
        <Svg width={34} height={34} viewBox="0 0 36 36">
          <Circle cx={18} cy={18} r={14} fill="none" stroke={colors.mapGreen} strokeWidth={5} />
          <AnimatedCircle cx={18} cy={18} r={14} fill="none" stroke={colors.sage} strokeWidth={5} strokeLinecap="round" strokeDasharray="88" animatedProps={ring} rotation={-90} origin="18, 18" />
        </Svg>
        <Text style={{ flex: 1, fontFamily: fonts.bodyBold, fontSize: 14, color: colors.sageDark }}>
          Care ring nearly closed: <Text style={{ fontFamily: fonts.bodyXBold }}>95%</Text> for today
        </Text>
      </View>

      <View style={{ gap: 10, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 14 }}>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>Say thanks</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {reactions.map((a) => {
            const on = react === a.id;
            return (
              <Pressable
                key={a.id}
                accessibilityRole="button"
                accessibilityLabel={`Send ${a.label}`}
                accessibilityState={{ selected: on }}
                onPress={() => onReact(a.id)}
                style={[styles.react, { borderColor: on ? a.color : colors.border, backgroundColor: on ? colors.card : colors.cream, transform: [{ scale: on ? 1.05 : 1 }] }]}
              >
                <Svg width={24} height={24} viewBox="0 0 24 24" fill={on ? a.color : 'none'} stroke={on ? a.color : colors.text2} strokeWidth={1.8} strokeLinejoin="round"><Path d={a.path} /></Svg>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>{a.label}</Text>
              </Pressable>
            );
          })}
          {flyer > 0 && selected && !reduce ? <Floaters key={flyer} path={selected.path} color={selected.color} /> : null}
        </View>
        {selected ? (
          <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170)} accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.sageDark }}>
            {selected.thanks}
          </Animated.Text>
        ) : null}
      </View>
    </Animated.View>
  );
}

function Floaters({ path, color }: { path: string; color: string }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 0 }} accessibilityElementsHidden>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Floater key={i} i={i} path={path} color={color} />
      ))}
    </View>
  );
}
function Floater({ i, path, color }: { i: number; path: string; color: string }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(i * 70, withTiming(1, { duration: 1200 }));
  }, [i, p]);
  const dir = i % 2 ? 1 : -1;
  const style = useAnimatedStyle(() => ({
    opacity: p.value < 0.2 ? p.value * 5 : 1 - (p.value - 0.2) / 0.8,
    transform: [{ translateX: dir * (10 + i * 6) * p.value }, { translateY: -120 * p.value }, { scale: 0.5 + 0.7 * p.value }, { rotate: `${dir * 20 * p.value}deg` }],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', left: `${14 + i * 14}%`, top: 10 }, style]}>
      <Svg width={22} height={22} viewBox="0 0 24 24" fill={color}><Path d={path} /></Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  sheet: { marginTop: -28, backgroundColor: colors.cream, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 22, paddingHorizontal: 20, paddingBottom: 40, gap: 16 },
  eyebrow: { fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.coral },
  steps: { backgroundColor: colors.card, borderRadius: radius.xl, paddingTop: 16, paddingHorizontal: 18, paddingBottom: 2 },
  stepDot: { width: 18, height: 18, borderRadius: 9 },
  pro: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.lg, paddingVertical: 12, paddingHorizontal: 14 },
  proAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.pinkTint, alignItems: 'center', justifyContent: 'center' },
  msgBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  report: { backgroundColor: colors.card, borderRadius: 26, padding: 18, gap: 14 },
  badge: { flex: 1, backgroundColor: colors.cream, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 6, alignItems: 'center', gap: 8 },
  badgeIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  ringNote: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.sageLight, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14 },
  react: { flex: 1, height: 64, borderRadius: 18, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', gap: 4 },
});
