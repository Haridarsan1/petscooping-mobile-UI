import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Button } from '../Button';
import { Text } from '../ScaledText';
import { rateVisit, ratingOf, useBooking } from '../../data/booking';
import { serviceImages } from '../../data/images';
import { CustomerVisit, customerVisits, serviceName } from '../../data/schedule';
import { directoryFor } from '../../data/households';
import type { HouseholdKey } from '../../data/households';
import { go } from '../../nav';
import { colors, fonts, radius } from '../../theme';

const PHOTOS = (v: CustomerVisit): [number, number] =>
  v.service === 'yard' ? [serviceImages.yardBefore, serviceImages.yardAfter]
  : v.service === 'litter' ? [serviceImages.litter, serviceImages.litter]
  : v.service === 'groom' ? [serviceImages.groomDog, serviceImages.groomCat]
  : v.service === 'vet' ? [serviceImages.vet, serviceImages.vet] : [serviceImages.trainDog, serviceImages.trainDog];

/** The most recent finished visit for the selected pet, or undefined. A visit with no pet belongs to the household's first pet. */
export function latestDone(household: HouseholdKey, petId?: string): CustomerVisit | undefined {
  const v = customerVisits(household);
  const first = directoryFor(household)?.pets[0]?.id;
  const mine = (x: CustomerVisit) => !petId || (x.petId ?? first) === petId;
  return [...v.today.filter((x) => x.status === 'done'), ...v.past].find(mine);
}

/** Calm empty state: no report yet for this pet. */
export function NoReportYet({ petName }: { petName: string }) {
  return (
    <View style={s.card}>
      <Text accessibilityRole="header" style={s.title}>Latest report</Text>
      <Text style={s.sub}>{petName}’s first report will show up here after a visit.</Text>
    </View>
  );
}

/** Latest report: two photos, the visit, a one-tap star rating and one primary action. */
export function LatestReport({ visit }: { visit: CustomerVisit }) {
  useBooking();
  const rated = ratingOf(visit.id);
  const [a, b] = PHOTOS(visit);
  return (
    <View style={s.card}>
      <View style={s.photos}>
        <Image source={a} style={s.photo} contentFit="cover" accessibilityLabel={`${serviceName(visit.service)} photo`} />
        <Image source={b} style={s.photo} contentFit="cover" accessibilityLabel={`${serviceName(visit.service)} photo, after`} />
      </View>
      <View style={{ gap: 2 }}>
        <Text accessibilityRole="header" style={s.title}>Latest report</Text>
        <Text style={s.sub}>{visit.title} · {visit.when}</Text>
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Rate this visit" style={s.stars}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} accessibilityRole="radio" accessibilityState={{ selected: rated === n }} accessibilityLabel={`${n} ${n === 1 ? 'star' : 'stars'}`} onPress={() => rateVisit(visit.id, n)} style={s.star}>
            <Text style={{ fontSize: 28, color: n <= rated ? colors.gold : colors.borderStrong }}>★</Text>
          </Pressable>
        ))}
        <Text style={s.thanks}>{rated ? 'Thanks for rating' : 'Tap to rate'}</Text>
      </View>
      <Button label="Open report" variant="dark" height={44} fontSize={15} onPress={() => go(visit.customerVisitId ? `/visits/${visit.customerVisitId}` : `/visits/pv_${visit.id}`)} />
    </View>
  );
}

const s = StyleSheet.create({
  card: { marginHorizontal: 20, backgroundColor: colors.card, borderRadius: radius.xl, padding: 12, gap: 10, borderBottomWidth: 4, borderBottomColor: colors.lip },
  photos: { flexDirection: 'row', gap: 8 },
  photo: { flex: 1, height: 108, borderRadius: radius.md, backgroundColor: colors.surface },
  title: { fontFamily: fonts.heading, fontSize: 17, color: colors.charcoal },
  sub: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text2 },
  stars: { flexDirection: 'row', alignItems: 'center' },
  star: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  thanks: { marginLeft: 6, flex: 1, fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 },
});
