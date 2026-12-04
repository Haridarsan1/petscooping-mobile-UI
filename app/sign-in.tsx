import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../src/components/motion/AnimatedPressable';
import { Text } from '../src/components/ScaledText';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { ReferralField } from '../src/components/partners/ReferralField';
import { claimPending } from '../src/data/partners';
import { Pip } from '../src/components/pip/Pip';
import { useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { BottomSheet } from '../src/components/BottomSheet';
import { Button } from '../src/components/Button';
import { AppleIcon, CheckIcon, FaceIdIcon, GoogleIcon } from '../src/components/Icons';
import { Avatar, RoleBadge } from '../src/components/Avatar';
import { ACCOUNTS, ACCOUNT_GROUPS, Account, accountById } from '../src/data/accounts';
import { useT } from '../src/data/i18n';
import { petImages } from '../src/data/images';
import { signIn, useSession } from '../src/data/session';
import { replace, useTopPad } from '../src/nav';
import { colors, fonts, type } from '../src/theme';
import { useReduceMotion } from '../src/theme/useReduceMotion';
import { Badge } from '../src/components/Badge';

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function strengthLevel(pw: string) {
  const len = pw.length;
  return len === 0 ? 0 : len < 8 ? 1 : /\d/.test(pw) && /[A-Za-z]/.test(pw) ? 3 : 2;
}

export default function SignIn() {
  const top = useTopPad();
  const reduce = useReduceMotion();
  const t = useT();
  const { lastAccountId } = useSession();
  const last = accountById(lastAccountId);
  const [pick, setPick] = useState<Account | null>(null);
  const { mode: modeParam } = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<'create' | 'signin'>(modeParam === 'signin' ? 'signin' : 'create');
  const [email, setEmail] = useState('maya@example.com');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [tried, setTried] = useState(false);
  const [bad, setBad] = useState(false);
  const [face, setFace] = useState<0 | 1 | 2>(0);
  const [reset, setReset] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const okEmail = EMAIL_RE.test(email);
  const lvl = strengthLevel(pw);

  // floating hero photo
  const float = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    float.value = withRepeat(withTiming(-8, { duration: 2000, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [reduce, float]);
  const floatStyle = useAnimatedStyle(() => ({ transform: [{ translateY: float.value }, { rotate: '-4deg' }] }));

  // shake on invalid email
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  // strength bar
  const barW = useSharedValue(0);
  useEffect(() => {
    barW.value = reduce ? lvl * 33.4 : withTiming(lvl * 33.4, { duration: 400 });
  }, [lvl, reduce, barW]);
  const barStyle = useAnimatedStyle(() => ({ width: `${barW.value}%` }));

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const land = (a: Account) => {
    signIn(a.id);
    if (a.app === 'customer') claimPending(a.householdId);
    replace(a.home);
  };
  // After the Face ID animation, land on the chosen role's home.
  useEffect(() => {
    if (face !== 2 || !pick) return;
    const id = setTimeout(() => land(pick), reduce ? 400 : 800);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [face, pick]);
  const choose = (a: Account) => {
    setPick(a);
    startFaceId();
  };

  const startFaceId = () => {
    setFace(1);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setFace(2);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }, reduce ? 600 : 1500);
  };

  const submit = () => {
    if (!okEmail || pw.length < 8) {
      setBad(!okEmail);
      setTried(true);
      if (!okEmail) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        if (!reduce) shake.value = withSequence(withTiming(-8, { duration: 100 }), withTiming(7, { duration: 100 }), withTiming(-4, { duration: 100 }), withTiming(0, { duration: 100 }));
      }
      return;
    }
    setPick(ACCOUNTS.find((a) => a.email === email.trim().toLowerCase()) ?? accountById('maya'));
    startFaceId();
  };

  const barColor = [colors.border, colors.coral, colors.gold, colors.sage][lvl];

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 24, paddingBottom: 32, gap: 14 }}>
        <View style={styles.heroBox}>
          <Animated.View style={[floatStyle, styles.heroShadow]}>
            <Image source={petImages.bella} style={styles.hero} accessibilityLabel="" />
          </Animated.View>
          <Animated.View entering={ZoomIn.duration(500).delay(400)} style={styles.savedBadge}><Badge label="Bella’s plan is saved" tone="dark" /></Animated.View>
        </View>
        <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170)} accessibilityRole="header" style={[type.h1, { fontSize: 24, textAlign: 'center', lineHeight: 29 }]}>
          {mode === 'create' ? t('Create your PawKeep account') : t('Welcome back')}
        </Animated.Text>
        <Text style={styles.sub}>{t('One account for your whole household.')}</Text>

        {last ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`${t('Welcome back, {name}', { name: last.firstName })}. ${t('Tap to sign in again')}`} onPress={() => choose(last)} style={styles.back}>
            <Avatar account={last} size={44} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>{t('Welcome back, {name}', { name: last.firstName })}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{t('Tap to sign in again')}</Text>
            </View>
            <RoleBadge account={last} />
          </Pressable>
        ) : null}

        <View style={{ gap: 4 }}>
          <Text accessibilityRole="header" style={styles.demoTitle}>{t('Demo accounts')}</Text>
          <Text style={styles.demoNote}>{t('Demo accounts · no real passwords')}</Text>
        </View>
        {ACCOUNT_GROUPS.map((g) => (
          <View key={g} style={{ gap: 8 }}>
            <Text accessibilityRole="header" style={styles.group}>{t(g)}</Text>
            {ACCOUNTS.filter((a) => a.group === g).map((a) => (
              <Pressable
                key={a.id}
                accessibilityRole="button"
                accessibilityLabel={`${a.name}, ${a.roleLabel}. ${a.blurb}`}
                onPress={() => choose(a)}
                style={({ pressed }) => [styles.acct, pressed ? { backgroundColor: colors.surface } : null]}
              >
                <Avatar account={a} size={44} />
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>{a.name}</Text>
                    <RoleBadge account={a} />
                  </View>
                  <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 }}>{a.blurb}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        ))}

        <Button label={t('Continue with Apple')} variant="black" height={54} fontSize={16} radius={16} left={<AppleIcon size={20} />} onPress={startFaceId} />
        <Button label={t('Continue with Google')} variant="light" height={54} fontSize={16} radius={16} left={<GoogleIcon />} onPress={startFaceId} />

        <View style={styles.or}>
          <View style={styles.line} />
          <Text style={styles.orTxt}>{t('or with email')}</Text>
          <View style={styles.line} />
        </View>

        <Animated.View style={[{ gap: 6 }, shakeStyle]}>
          <Text style={styles.label}>{t('Email')}</Text>
          <TextInput
            accessibilityLabel="Email"
            value={email}
            onChangeText={(t) => { setEmail(t); setBad(false); }}
            placeholder="you@example.com"
            placeholderTextColor={colors.placeholder}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            style={[styles.input, { borderColor: bad ? colors.coral : colors.borderStrong }]}
          />
          {bad ? <Text style={styles.err} accessibilityLiveRegion="polite">Please enter a valid email address.</Text> : null}
          <Text style={[styles.label, { marginTop: 4 }]}>{t('Password')}</Text>
          <View>
            <TextInput
              accessibilityLabel="Password"
              value={pw}
              onChangeText={setPw}
              secureTextEntry={!show}
              placeholder="At least 8 characters"
              placeholderTextColor={colors.placeholder}
              autoCapitalize="none"
              style={[styles.input, { paddingRight: 64, borderColor: colors.borderStrong }]}
            />
            <Pressable accessibilityRole="button" accessibilityLabel={show ? 'Hide password' : 'Show password'} onPress={() => setShow(!show)} style={styles.showBtn}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.text2 }}>{show ? 'Hide' : 'Show'}</Text>
            </Pressable>
          </View>
          <View style={styles.meter} accessibilityLabel={`Password strength ${['empty', 'weak', 'fair', 'strong'][lvl]}`}>
            <Animated.View style={[{ height: 6, borderRadius: 6, backgroundColor: barColor }, barStyle]} />
          </View>
          {tried && pw.length < 8 ? <Text style={styles.err} accessibilityLiveRegion="polite">Use at least 8 characters.</Text> : null}
        </Animated.View>

        {mode === 'create' ? <ReferralField /> : null}

        <Button label={mode === 'create' ? t('Create account') : t('Sign in')} height={54} onPress={submit} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Pressable accessibilityRole="button" onPress={() => setMode(mode === 'create' ? 'signin' : 'create')} style={styles.textBtn}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.coral }}>{mode === 'create' ? t('I have an account') : t('Create an account')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => setReset(true)} style={styles.textBtn}>
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text2 }}>{t('Forgot password?')}</Text>
          </Pressable>
        </View>
      </ScrollView>

      {face > 0 ? (
        <Animated.View entering={FadeIn.duration(250)} style={styles.faceScrim} accessibilityViewIsModal>
          <Animated.View entering={ZoomIn.duration(400)} style={styles.faceCard}>
            {face === 1 ? <ScanFace reduce={reduce} /> : (
              <Animated.View entering={ZoomIn.duration(450)} style={{ alignItems: 'center', gap: 12 }}>
                {(pick?.app ?? 'customer') === 'customer' ? <Pip state="cheer" size={72} /> : <View style={styles.verified}><CheckIcon size={38} color={colors.onFill} /></View>}
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{t('Welcome, {name}', { name: (pick ?? accountById('maya')!).firstName })}</Text>
                <Button label={t('Open PawKeep')} variant="dark" height={44} fontSize={14} onPress={() => land(pick ?? accountById(ACCOUNTS.find((a) => a.email === email.trim().toLowerCase())?.id ?? 'maya')!)} />
              </Animated.View>
            )}
          </Animated.View>
        </Animated.View>
      ) : null}

      <BottomSheet visible={reset} onClose={() => setReset(false)} title="Reset your password">
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.text2 }}>
          We’ll email a secure reset link to {okEmail ? email : 'your email'}. It works for 30 minutes.
        </Text>
        <Button label="Send reset link" variant="dark" height={52} fontSize={16} onPress={() => setReset(false)} />
      </BottomSheet>
    </KeyboardAvoidingView>
  );
}

function ScanFace({ reduce }: { reduce: boolean }) {
  const y = useSharedValue(-34);
  useEffect(() => {
    if (reduce) return;
    y.value = withRepeat(withTiming(34, { duration: 1000, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [reduce, y]);
  const line = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <View style={{ alignItems: 'center', gap: 12 }} accessibilityLabel="Face ID, scanning" accessibilityLiveRegion="polite">
      <View style={{ width: 76, height: 76, overflow: 'hidden' }}>
        <FaceIdIcon />
        {!reduce ? <Animated.View style={[{ position: 'absolute', left: 8, right: 8, top: 38, height: 3, borderRadius: 3, backgroundColor: colors.coralFill }, line]} /> : null}
      </View>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>Face ID</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  heroBox: { height: 150, alignItems: 'center', justifyContent: 'center' },
  heroShadow: Platform.select({ web: { boxShadow: '0 24px 48px -12px rgba(35,35,38,.3)' } as object, default: { elevation: 8 } }) as object,
  hero: { width: 118, height: 118, borderRadius: 34 },
  savedBadge: { position: 'absolute', top: 10, left: '50%', marginLeft: 40 },
  sub: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.text3, textAlign: 'center' },
  or: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  orTxt: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 },
  label: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal },
  input: { height: 52, borderRadius: 14, borderWidth: 1.5, backgroundColor: colors.card, paddingHorizontal: 16, fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.charcoal },
  err: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.coralPressed },
  showBtn: { position: 'absolute', right: 4, top: 4, height: 44, minWidth: 44, paddingHorizontal: 12, justifyContent: 'center' },
  meter: { height: 6, borderRadius: 6, backgroundColor: colors.border, overflow: 'hidden' },
  textBtn: { minHeight: 44, justifyContent: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, padding: 12, borderRadius: 20, backgroundColor: colors.sageLight, borderWidth: 1.5, borderColor: colors.sage },
  demoTitle: { fontFamily: fonts.heading, fontSize: 17, color: colors.charcoal },
  demoNote: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.coralPressed },
  group: { fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: colors.coral },
  acct: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border },
  faceScrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(35,35,38,.55)', alignItems: 'center', justifyContent: 'center', zIndex: 20 },
  faceCard: { width: 190, height: 190, borderRadius: 40, backgroundColor: 'rgba(248,245,241,.97)', alignItems: 'center', justifyContent: 'center' },
  verified: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
});
