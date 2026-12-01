import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { JuicyBar } from '../motion/JuicyBar';
import { CheckIcon } from '../Icons';
import { Celebration } from './Celebration';
import { Pip } from '../pip/Pip';
import { Text } from '../ScaledText';
import { markQuestsCelebrated, questProgress, todaysQuests, useQuests, allQuestsDone, questsDoneCount } from '../../data/quests';
import { go } from '../../nav';
import { chunky, colors, fonts } from '../../theme';

const HUES = [
  { c: colors.leaf, l: colors.leafLip },
  { c: colors.sunny, l: colors.sunnyLip },
  { c: colors.sky, l: colors.skyLip },
];

/** Daily quests: three small goals from real actions, each with a thick progress bar. Finishing all three plays a celebration and awards a passport stamp. */
export function QuestsCard({ petName, onLessonPress, onPlayPress }: { petName: string; onLessonPress?: () => void; onPlayPress?: () => void }) {
  const st = useQuests();
  const quests = todaysQuests();
  const done = questsDoneCount(st);
  const all = allQuestsDone(st);
  return (
    <>
      <View style={[s.card, chunky]} accessibilityLabel={`Daily quests, ${done} of ${quests.length} done`}>
        <View style={s.head}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text accessibilityRole="header" style={{ fontFamily: fonts.headingBold, fontSize: 20, color: colors.charcoal }}>Daily quests</Text>
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text2 }}>{all ? `All done. ${petName} is proud!` : `${done} of ${quests.length} done`}</Text>
          </View>
          <Pip state={all ? 'cheer' : 'wave'} size={52} />
        </View>
        {quests.map((q, i) => {
          const p = questProgress(st, q);
          const complete = p >= 1;
          return (
            <Pressable key={q.id} accessibilityRole="link" accessibilityLabel={`${q.title}. ${complete ? 'Done' : onLessonPress && q.id === 'lesson' ? 'Show the current lesson' : onPlayPress && q.id === 'play' ? 'Log 15 minutes of play now' : `${Math.round(p * q.goal)} of ${q.goal} ${q.unit}. Open ${q.where}`}`} onPress={() => (onLessonPress && q.id === 'lesson' ? onLessonPress() : onPlayPress && q.id === 'play' ? onPlayPress() : go(q.href))} style={s.row}>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>{q.title}</Text>
                <JuicyBar value={p} color={HUES[i % 3].c} lip={HUES[i % 3].l} height={14} label={q.title} />
              </View>
              <View style={[s.tick, complete ? { backgroundColor: colors.leaf } : { backgroundColor: colors.surface }]}>
                {complete ? <CheckIcon size={16} color="#fff" strokeWidth={3} /> : <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3 }}>{Math.round(p * q.goal)}/{q.goal}</Text>}
              </View>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 24, padding: 16, gap: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  tick: { minWidth: 44, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
});

/** Mount once at the root of a screen (not inside a ScrollView): plays when all three quests are done. */
export function QuestCelebration({ petName }: { petName: string }) {
  const st = useQuests();
  return <Celebration visible={allQuestsDone(st) && !st.celebrated} tone="sunny" title="Quests complete!" stamp="Quest day" subtitle={`${petName} earned the Quest day stamp.`} number={3} unit="of 3 quests" onContinue={markQuestsCelebrated} />;
}
