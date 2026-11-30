import React from 'react';
import { View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import { Image } from 'expo-image';
import { Chip } from '../Chip';
import { CheckIcon } from '../Icons';
import { DayMark, MonthDots } from '../MonthDots';
import { eligibility } from '../../data/eligibility';
import { petImages } from '../../data/images';
import { ServiceContent } from '../../data/servicesContent';
import { Pet } from '../../data/types';
import { BookableServiceId, PER_PET_SERVICES, WEEKDAYS, WEEKDAY_SHORT, isWeekly, priceFor } from '../../pricing/services';
import { colors, fonts } from '../../theme';
import { styles } from './styles';

type Eligibility = ReturnType<typeof eligibility>;

type Props = {
  svc: ServiceContent;
  bookable: BookableServiceId;
  elig: Eligibility;
  labels: string[];
  option: number;
  setOption: (n: number) => void;
  counts: { dogs: number; cats: number };
  price: number;
  priceShown: number;
  excluded: string[];
  togglePet: (p: Pet) => void;
  marks: Record<number, DayMark[]>;
  /** preferred weekday (0-6) for weekly services; undefined means any day */
  day?: number;
  setDay: (d: number | undefined) => void;
};

/** Option chips, live monthly price, pet toggles and the example month calendar. */
export function OptionSection({ svc, bookable, elig, labels, option, setOption, counts, price, priceShown, excluded, togglePet, marks, day, setDay }: Props) {
  const perPet = PER_PET_SERVICES.includes(bookable);
  return (
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={styles.h2}>{svc.optionTitle ?? 'Your option'}</Text>
      <View style={[styles.card, { gap: 14 }]}>
        {labels.length > 1 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {labels.map((l, i) => (
              <Chip
                key={l}
                label={`${l} · $${priceFor(bookable, i + 1, counts)}`}
                selected={option === i + 1}
                onPress={() => setOption(i + 1)}
                square
              />
            ))}
          </View>
        ) : (
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text2 }}>
            {bookable === 'vet' ? 'One monthly price. A home exam every three months plus vet chat.' : 'One monthly price. Two 60-minute sessions a month.'}
          </Text>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }} accessibilityLiveRegion="polite" accessibilityLabel={`${price} dollars per month, demonstration pricing`}>
          <Text style={{ fontFamily: fonts.heading, fontSize: 30, color: colors.charcoal }}>${priceShown}</Text>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 }}>/month · demonstration pricing</Text>
        </View>

        {/* pets */}
        <View style={{ gap: 8 }}>
          <Text style={styles.label}>{perPet ? 'Which pets?' : 'For'}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {elig.eligible.map((p) => {
              const on = !excluded.includes(p.id);
              return (
                <Pressable
                  key={p.id}
                  accessibilityRole={perPet ? 'switch' : 'text'}
                  accessibilityLabel={`${p.name}${perPet ? (on ? ', included' : ', not included') : ''}`}
                  accessibilityState={perPet ? { checked: on } : undefined}
                  disabled={!perPet}
                  onPress={() => togglePet(p)}
                  style={[styles.pet, { borderColor: on ? colors.charcoal : colors.border, opacity: on ? 1 : 0.55 }]}
                >
                  <Image source={petImages[p.image]} style={{ width: 36, height: 36, borderRadius: 18 }} accessibilityLabel="" />
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{p.name}</Text>
                  {perPet ? (
                    <View style={[styles.petCheck, { backgroundColor: on ? colors.inverse : colors.surface }]}>
                      {on ? <CheckIcon size={11} color="#fff" strokeWidth={3.4} /> : null}
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
          {elig.excluded.length > 0 ? (
            <Text style={styles.caption}>
              {elig.excluded.map((p) => p.name).join(' and ')} {elig.excluded.length > 1 ? 'are' : 'is'} not included: {svc.name} is for {svc.species.length === 1 ? `${svc.species[0]}s only` : 'dogs and cats'}.
            </Text>
          ) : null}
        </View>

        {/* preferred weekday (weekly services only) */}
        {isWeekly(bookable) ? (
          <View style={{ gap: 8 }}>
            <Text style={styles.label}>Preferred visit day</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="radiogroup">
              <Chip label="Any day" selected={day === undefined} onPress={() => setDay(undefined)} square />
              {WEEKDAY_SHORT.map((d, i) => (
                <Chip key={d} label={d} selected={day === i} onPress={() => setDay(i)} square style={{ minWidth: 52 }} />
              ))}
            </View>
            <Text style={styles.caption} accessibilityLiveRegion="polite">
              {day === undefined ? 'No preference: we pick a day that suits your route.' : `Visits are planned for ${WEEKDAYS[day]}s, as far as the route allows.`}
            </Text>
          </View>
        ) : null}

        {/* calendar */}
        <MonthDots marks={marks} animateKey={`${option}`} />
        <Text style={styles.caption}>
          {bookable === 'vet' ? 'Shown: your next exam (demo). ' : 'An example month. '}You choose your first visit day and arrival window at checkout.
        </Text>
      </View>
    </View>
  );
}
