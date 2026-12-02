import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { BackButton } from '../../../src/components/BackButton';
import { Badge } from '../../../src/components/Badge';
import { Text } from '../../../src/components/ScaledText';
import { AnimatedPressable as Pressable } from '../../../src/components/motion/AnimatedPressable';
import { Card, Note, Row, Strong, Sub } from '../../../src/components/health/kit';
import { directoryFor } from '../../../src/data/households';
import { petImages } from '../../../src/data/images';
import { householdOfPet, petName } from '../../../src/data/petRecords';
import { clipsOf, dogsWithPlans, milestonesOf, useTraining } from '../../../src/data/trainingPlans';
import { go, useTopPad } from '../../../src/nav';
import { colors, type } from '../../../src/theme';

/** Trainer: a training plan per dog. */
export default function TrainingList() {
  const top = useTopPad();
  useTraining();
  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: 40, gap: 12 }} showsVerticalScrollIndicator={false}>
        <Row><BackButton label="Back to today" fallback="/pro" /><Text accessibilityRole="header" style={[type.h1, { fontSize: 26, flex: 1 }]}>Training plans</Text></Row>
        <Note>Credentials shown to owners are voluntary certifications, not a government license.</Note>
        {dogsWithPlans().map((id) => {
          const h = householdOfPet(id) ?? 'rivera';
          const img = directoryFor(h)?.pets.find((p) => p.id === id)?.image;
          const ms = milestonesOf(id);
          const waiting = clipsOf(id).filter((c) => c.comments.length === 0).length;
          return (
            <Pressable key={id} accessibilityRole="link" accessibilityLabel={`${petName(id)}’s training plan`} onPress={() => go(`/pro/training/${id}`)}>
              <Card>
                <Row>{img ? <Image source={petImages[img]} style={{ width: 56, height: 56, borderRadius: 18 }} accessibilityLabel="" /> : null}<View style={{ flex: 1 }}><Strong>{petName(id)}</Strong><Sub>{ms.filter((m) => m.graduated).length} of {ms.length} milestones graduated</Sub></View></Row>
                {waiting ? <Badge small tone="gold" label={`${waiting} clip${waiting > 1 ? 's' : ''} need feedback`} /> : null}
              </Card>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
const s = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.surface } });
