import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from './Button';
import { PawMark } from './motion/PawMark';
import { Shimmer } from './motion/Shimmer';
import { Text } from './ScaledText';
import { setScreenState, useScreenState } from '../data/demoState';
import { colors, fonts, radius } from '../theme';

export type SkeletonVariant = 'list' | 'home' | 'detail' | 'profile' | 'admin' | 'care' | 'services' | 'health' | 'passport' | 'notifications' | 'chat' | 'pets' | 'pro';

/** Placeholder shaped like the real screen (shimmering, or calm and static with reduce motion), plus the error state. */
export function ScreenSkeleton({ variant = 'list' }: { variant?: SkeletonVariant }) {
  const mode = useScreenState();
  if (mode === 'error') return <ErrorState />;
  return (
    <View style={s.root} accessibilityLabel="Loading" accessibilityLiveRegion="polite">
      {SHAPES[variant]?.() ?? <List />}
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

const Head = ({ right }: { right?: boolean }) => (
  <Row><View style={{ flex: 1, gap: 6 }}><Shimmer h={12} w="35%" /><Shimmer h={26} w="45%" /></View>{right ? <Shimmer h={40} w={96} r={20} /> : null}</Row>
);

/** Care: header + learn badge, hero, quest card, path chips, chapter banner, winding nodes. */
function Care() {
  return (
    <>
      <Head right />
      <Shimmer h={190} r={radius.xl} />
      <Shimmer h={150} r={radius.xl} />
      <Row>{[0, 1, 2].map((i) => <Shimmer key={i} h={44} w={96} r={22} />)}</Row>
      <Shimmer h={84} r={22} />
      <View style={{ alignItems: 'center', gap: 14 }}>
        <Shimmer h={76} w={76} r={38} style={{ marginLeft: 0 }} />
        <Shimmer h={76} w={76} r={38} style={{ marginLeft: 112 }} />
      </View>
    </>
  );
}
/** Services: header + plan pill, then tall photo cards. */
function Services() {
  return (
    <>
      <Head right />
      <Shimmer h={44} r={22} />
      {[0, 1].map((i) => (
        <View key={i} style={{ gap: 10 }}>
          <Shimmer h={150} r={radius.xl} />
          <Shimmer h={18} w="60%" />
          <Shimmer h={12} w="85%" />
        </View>
      ))}
    </>
  );
}
/** Health: title, summary, vaccine rows, medicine rows with a switch. */
function Health() {
  return (
    <>
      <Head />
      <Shimmer h={92} r={radius.xl} />
      {[0, 1, 2].map((i) => <Row key={i}><Shimmer h={44} w={44} r={14} /><View style={{ flex: 1, gap: 6 }}><Shimmer h={16} w="60%" /><Shimmer h={12} w="40%" /></View><Shimmer h={26} w={64} r={13} /></Row>)}
      <Shimmer h={84} r={radius.xl} />
    </>
  );
}
/** Passport: title, level card, then a grid of round stamps. */
function Passport() {
  return (
    <>
      <Head />
      <Shimmer h={110} r={radius.xl} />
      {[0, 1, 2].map((r) => <Row key={r}>{[0, 1, 2].map((i) => <View key={i} style={{ flex: 1, alignItems: 'center', gap: 6 }}><Shimmer h={84} w={84} r={42} /><Shimmer h={12} w="70%" /></View>)}</Row>)}
    </>
  );
}
/** Notifications: title, filter chips, rows with an avatar and two lines. */
function Notifications() {
  return (
    <>
      <Head />
      <Row>{[0, 1, 2, 3].map((i) => <Shimmer key={i} h={40} w={72} r={20} />)}</Row>
      {[0, 1, 2, 3, 4].map((i) => <Row key={i}><Shimmer h={44} w={44} r={22} /><View style={{ flex: 1, gap: 6 }}><Shimmer h={16} w="70%" /><Shimmer h={12} w="90%" /></View></Row>)}
    </>
  );
}
/** Chat: header, alternating bubbles, composer bar. */
function Chat() {
  return (
    <>
      <Row><Shimmer h={44} w={44} r={22} /><View style={{ flex: 1, gap: 6 }}><Shimmer h={18} w="50%" /><Shimmer h={12} w="35%" /></View></Row>
      <Shimmer h={54} w="68%" r={18} />
      <Shimmer h={40} w="52%" r={18} style={{ alignSelf: 'flex-end' }} />
      <Shimmer h={76} w="74%" r={18} />
      <Shimmer h={40} w="40%" r={18} style={{ alignSelf: 'flex-end' }} />
      <View style={{ flex: 1 }} />
      <Shimmer h={52} r={26} style={{ marginBottom: 24 }} />
    </>
  );
}
/** Pet profile: photo, name and stage, journey bar, tabs, cards. */
function Pets() {
  return (
    <>
      <Shimmer h={200} r={radius.xl} />
      <Row><View style={{ flex: 1, gap: 6 }}><Shimmer h={26} w="45%" /><Shimmer h={14} w="60%" /></View><Shimmer h={30} w={96} r={15} /></Row>
      <Shimmer h={78} r={radius.xl} />
      <Shimmer h={44} r={14} />
      <Shimmer h={110} r={radius.xl} />
    </>
  );
}
/** Care Pro today: header, route progress, stop cards. */
function Pro() {
  return (
    <>
      <Head right />
      <Row><Shimmer h={72} w={72} r={36} /><View style={{ flex: 1, gap: 8 }}><Shimmer h={18} w="60%" /><Shimmer h={12} w="40%" /></View></Row>
      {[0, 1, 2].map((i) => <Shimmer key={i} h={120} r={radius.xl} />)}
    </>
  );
}

const SHAPES: Partial<Record<SkeletonVariant, () => React.ReactElement>> = {
  home: () => <Home />, detail: () => <Detail />, profile: () => <Profile />, admin: () => <Admin />, care: () => <Care />, services: () => <Services />,
  health: () => <Health />, passport: () => <Passport />, notifications: () => <Notifications />, chat: () => <Chat />, pets: () => <Pets />, pro: () => <Pro />,
};

function ErrorState() {
  return (
    <View style={[s.root, { alignItems: 'center', justifyContent: 'center' }]} accessibilityRole="alert">
      <PawMark size={56} color={colors.borderStrong} />
      <Text accessibilityRole="header" style={s.h}>We couldn’t load this</Text>
      <Text style={s.body}>Something went wrong on our side. Your data is safe. Please try again.</Text>
      <Button label="Try again" variant="dark" height={48} fontSize={15} onPress={() => setScreenState('normal')} />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream, paddingTop: 70, paddingHorizontal: 20, gap: 14 },
  h: { fontFamily: fonts.heading, fontSize: 20, color: colors.charcoal, textAlign: 'center' },
  body: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.text2, textAlign: 'center' },
});
