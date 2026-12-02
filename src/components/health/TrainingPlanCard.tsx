import React from 'react';
import { View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { JuicyBar } from '../motion/JuicyBar';
import { ChevronRight } from '../Icons';
import { Card, H, Row, Sub } from './kit';
import { Text } from '../ScaledText';
import { milestonesOf, progressOf, useTraining } from '../../data/trainingPlans';
import { go } from '../../nav';
import { colors, fonts } from '../../theme';

/** Care hub: the dog's training plan at a glance (milestones with progress). Opens /care/training. */
export function TrainingPlanCard({ petId }: { petId: string }) {
  useTraining();
  const ms = milestonesOf(petId);
  if (!ms.length) return null;
  return (
    <View style={{ marginHorizontal: 20 }}>
      <Pressable accessibilityRole="link" accessibilityLabel="Training plan" onPress={() => go('/care/training')}>
        <Card>
          <Row><H style={{ flex: 1 }}>Training plan</H><ChevronRight size={18} color={colors.text3} /></Row>
          {ms.slice(0, 3).map((m) => (
            <View key={m.id} style={{ gap: 4 }}>
              <Row><Text style={{ flex: 1, fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{m.title}</Text><Sub>{m.graduated ? 'Graduated' : `${m.done}/${m.steps}`}</Sub></Row>
              <JuicyBar value={progressOf(m)} color={m.graduated ? colors.sunny : colors.leaf} lip={m.graduated ? colors.sunnyLip : colors.leafLip} height={12} label={m.title} />
            </View>
          ))}
        </Card>
      </Pressable>
    </View>
  );
}
