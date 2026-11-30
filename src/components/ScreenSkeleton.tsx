import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from './Button';
import { PawMark } from './motion/PawMark';
import { Shimmer } from './motion/Shimmer';
import { Text } from './ScaledText';
import { setScreenState, useScreenState } from '../data/demoState';
import { colors, fonts, radius } from '../theme';

export type SkeletonVariant = 'list' | 'home' | 'detail' | 'profile' | 'admin';

/** Placeholder shaped like the real screen (shimmering, or calm and static with reduce motion), plus the error state. */
export function ScreenSkeleton({ variant = 'list' }: { variant?: SkeletonVariant }) {
  const mode = useScreenState();
  if (mode === 'error') return <ErrorState />;
  return (
    <View style={s.root} accessibilityLabel="Loading" accessibilityLiveRegion="polite">
      {variant === 'home' ? <Home /> : variant === 'detail' ? <Detail /> : variant === 'profile' ? <Profile /> : variant === 'admin' ? <Admin /> : <List />}
    </View>
  );
}

const Row = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>{children}</View>;

function Home() {
  return (
    <>
      <Row><Shimmer h={44} w={44} r={22} /><View style={{ flex: 1, gap: 6 }}><Shimmer h={12} w="40%" /><Shimmer h={22} w="60%" /></View><Shimmer h={44} w={44} r={22} /></Row>
      <Row>{[0, 1, 2].map((i) => <Shimmer key={i} h={60} w={60} r={30} />)}</Row>
      <Shimmer h={170} r={radius.xl} />
      <Shimmer h={150} r={radius.xl} />
    </>
  );
}
function List() {
  return (
    <>
      <Shimmer h={28} w="50%" />
      {[0, 1, 2, 3].map((i) => <Shimmer key={i} h={96} r={radius.xl} />)}
    </>
  );
}
function Detail() {
  return (
    <>
      <Shimmer h={220} r={radius.xl} />
      <Shimmer h={26} w="70%" />
      <Shimmer h={14} w="90%" />
      <Shimmer h={14} w="75%" />
      <Shimmer h={120} r={radius.xl} />
      <Shimmer h={120} r={radius.xl} />
    </>
  );
}
function Profile() {
  return (
    <>
      <Row><Shimmer h={60} w={60} r={30} /><View style={{ flex: 1, gap: 8 }}><Shimmer h={20} w="55%" /><Shimmer h={12} w="40%" /></View></Row>
      {[0, 1, 2].map((i) => <Shimmer key={i} h={110} r={radius.xl} />)}
    </>
  );
}
function Admin() {
  return (
    <>
      <Shimmer h={30} w="40%" />
      <Row>{[0, 1, 2].map((i) => <Shimmer key={i} h={86} w="31%" r={radius.xl} />)}</Row>
      {[0, 1, 2, 3, 4].map((i) => <Shimmer key={i} h={44} r={radius.md} />)}
    </>
  );
}

function ErrorState() {
  return (
    <View style={[s.root, { alignItems: 'center', justifyContent: 'center' }]} accessibilityRole="alert">
      <PawMark size={56} color={colors.borderStrong} />
      <Text accessibilityRole="header" style={s.h}>We couldn’t load this</Text>
      <Text style={s.body}>Something went wrong on our side. Your data is safe. Please try again.</Text>
      <Button label="Try again" variant="dark" height={48} fontSize={14} onPress={() => setScreenState('normal')} />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream, paddingTop: 70, paddingHorizontal: 20, gap: 14 },
  h: { fontFamily: fonts.heading, fontSize: 20, color: colors.charcoal, textAlign: 'center' },
  body: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 21, color: colors.text2, textAlign: 'center' },
});
