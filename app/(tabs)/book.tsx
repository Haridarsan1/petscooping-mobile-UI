import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { PetPhotos } from '../../src/components/home/PetPhotos';
import { useCurrentPet } from '../../src/components/PetSwitcher';
import { ScreenSkeleton } from '../../src/components/ScreenSkeleton';
import { Text } from '../../src/components/ScaledText';
import { ChevronRight } from '../../src/components/Icons';
import { withAccountKey } from '../../src/components/withAccountKey';
import { farewellStore } from '../../src/data/appState';
import { BOOK_TILES, serviceForTile, tileLine } from '../../src/data/booking';
import { DEMO_PRICING_NOTE } from '../../src/pricing';
import { serviceImages } from '../../src/data/images';
import { usePlan } from '../../src/data/planStore';
import { useSchedule } from '../../src/data/schedule';
import { useHouseholdId } from '../../src/data/session';
import { SERVICES } from '../../src/data/servicesContent';
import { ServiceIcon } from '../../src/components/service/ServiceIcon';
import { serviceColor } from '../../src/theme/serviceColors';
import { go, useTopPad } from '../../src/nav';
import { colors, fonts, radius, type } from '../../src/theme';

const PHOTO = (tile: string, species: 'dog' | 'cat') =>
  tile === 'scoop' ? (species === 'dog' ? serviceImages.yardAfter : serviceImages.litter)
  : tile === 'groom' ? (species === 'dog' ? serviceImages.groomDog : serviceImages.groomCat)
  : tile === 'vet' ? serviceImages.vet : serviceImages.trainDog;

/** Book, step 1 of 3: pick a service. Then a time slot, then confirm. */
export default withAccountKey(Book);

function Book() {
  const top = useTopPad();
  const hh = useHouseholdId();
  const params = useLocalSearchParams<{ service?: string; pet?: string }>();
  const { pet, pets, setPetId } = useCurrentPet();
  const [plan] = usePlan();
  useSchedule();
  const quiet = !!farewellStore.use().pets[pet?.id ?? ''];
  if (!pet) return <ScreenSkeleton variant="care" />;
  const counts = { dogs: pets.filter((p) => p.species === 'dog').length, cats: pets.filter((p) => p.species === 'cat').length };
  const promise = (id: string) => SERVICES.find((x) => x.id === id)?.promise ?? '';
  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingBottom: 32, gap: 14 }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingHorizontal: 20, gap: 4 }}>
          <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>Book</Text>
          <Text style={s.step}>Step 1 of 3 · Choose a service</Text>
        </View>
        <View style={{ paddingHorizontal: 20 }}><PetPhotos pets={pets} current={pet} onPick={setPetId} /></View>
        {quiet ? <Text style={s.quiet}>No promotions or reminders for {pet.name}. You can still book a visit whenever you like.</Text> : null}
        <View style={{ paddingHorizontal: 20, gap: 12 }}>
          {BOOK_TILES.map((t) => {
            const service = serviceForTile(t.id, pet.species);
            const line = tileLine(t.id, service, plan, hh, counts);
            const off = !service;
            const hue = serviceColor(service ?? 'train', quiet);
            return (
              <Pressable
                key={t.id}
                accessibilityRole="button"
                accessibilityState={{ disabled: off }}
                accessibilityLabel={`${t.label}. ${off ? 'Training is for dogs only' : line}`}
                onPress={() => (off ? undefined : go(t.id === 'train' || t.id === 'vet' ? `/book/programs?service=${t.id}&pet=${pet.id}` : `/book/slot?service=${t.id}&pet=${pet.id}`))}
                style={[s.row, { borderLeftWidth: 6, borderLeftColor: hue.fill }, params.service === t.id ? { borderTopColor: hue.fill, borderRightColor: hue.fill } : null, off ? { opacity: 0.6 } : null]}
              >
                <Image source={PHOTO(t.id, pet.species)} style={s.photo} contentFit="cover" accessibilityLabel="" />
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><ServiceIcon service={service ?? 'train'} size={28} quiet={quiet} /><Text style={s.title}>{t.label}</Text></View>
                  <Text style={[s.line, { color: hue.ink }]}>{off ? 'Dogs only' : line}</Text>
                  <Text numberOfLines={1} style={s.promise}>{promise(service ?? 'train')}</Text>
                </View>
                <ChevronRight size={18} color={colors.text3} />
              </Pressable>
            );
          })}
        </View>
        <Text style={s.note}>{DEMO_PRICING_NOTE} Vet care is provided by independent licensed veterinarians.</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  step: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text3 },
  quiet: { marginHorizontal: 20, fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text2 },
  row: { minHeight: 92, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.xl, padding: 10, borderWidth: 2, borderColor: 'transparent', borderBottomWidth: 4, borderBottomColor: colors.lip },
  photo: { width: 72, height: 72, borderRadius: radius.md, backgroundColor: colors.surface },
  title: { fontFamily: fonts.heading, fontSize: 18, color: colors.charcoal },
  line: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.coralPressed },
  promise: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 },
  note: { marginHorizontal: 20, fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 },
});
