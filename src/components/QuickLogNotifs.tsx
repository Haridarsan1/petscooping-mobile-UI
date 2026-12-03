import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { Text } from './ScaledText';
import { careLogStore } from '../data/careLog';
import { useClock } from '../data/clockStore';
import { QuickLogNotif, answerQuickLog, quickLogsFor } from '../data/quickLog';
import { openAskOwner, pushToast } from '../data/ui';
import { useCan, useHouseholdId } from '../data/session';
import { colors, fonts, radius } from '../theme';

/** Due meals and medicines with a one-tap "Fed ✓" / "Given ✓". `dark` is the lock-screen look. */
export function QuickLogNotifs({ dark = false, only }: { dark?: boolean; only?: string }) {
  const hh = useHouseholdId();
  careLogStore.use();
  useClock();
  const can = useCan('care.log');
  const list = quickLogsFor(hh).filter((q) => !only || q.petId === only);
  const act = (q: QuickLogNotif) => {
    if (!can) return openAskOwner('log care');
    if (answerQuickLog(q)) pushToast('Logged from notification');
  };
  if (list.length === 0) return null;
  return (
    <View style={{ gap: 10 }}>
      {list.map((q) => (
        <View key={q.id} style={[s.card, dark ? s.dark : null]}>
          <View style={{ flex: 1, gap: 2 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text style={[s.title, dark ? { color: colors.charcoal } : null]}>{q.title}</Text>
              <Text style={s.time}>{q.time}</Text>
            </View>
            <Text style={s.body}>{q.body}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`${q.action.replace(' ✓', '')}: ${q.title}`} onPress={() => act(q)} style={s.btn}>
            <Text style={s.btnTxt}>{q.action}</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.lg, padding: 14, borderWidth: 1.5, borderColor: colors.border },
  dark: { backgroundColor: 'rgba(248,245,241,.94)', borderWidth: 0 },
  title: { flex: 1, fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal },
  time: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 },
  body: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.text2 },
  btn: { minHeight: 44, minWidth: 84, paddingHorizontal: 14, borderRadius: 22, backgroundColor: colors.leafInk, alignItems: 'center', justifyContent: 'center' },
  btnTxt: { fontFamily: fonts.bodyXBold, fontSize: 15, color: '#fff' },
});
