import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Blob } from '../../src/components/service/Blob';
import { serviceColor } from '../../src/theme/serviceColors';
import { Button } from '../../src/components/Button';
import { Illustration } from '../../src/components/illustrations';
import { ProChip } from '../../src/components/ProChip';
import { Text } from '../../src/components/ScaledText';
import { usd } from '../../src/data/booking';
import { getVisit, serviceName, whenLabel, useSchedule } from '../../src/data/schedule';
import { go, replace, useTopPad } from '../../src/nav';
import { colors, fonts, radius, type, cardEdge } from '../../src/theme';

/** Success: the booking is now in Visits. It says "requested" and "payment pending", never "confirmed" or "paid". */
export default function BookDone() {
  const top = useTopPad();
  const { id } = useLocalSearchParams<{ id?: string }>();
  useSchedule();
  const v = id ? getVisit(String(id)) : undefined;
  return (
    <View style={[s.root, { paddingTop: top + 20 }]}>
      <Blob hue={serviceColor(v?.service ?? 'other')} size={150}><Illustration name="van" size={96} /></Blob>
      <Text accessibilityRole="header" style={[type.h1, { fontSize: 26, textAlign: 'center' }]}>Booking requested</Text>
      {v ? (
        <View style={s.card}>
          <Text style={s.title}>{serviceName(v.service)} · {v.who.split(' · ')[0]}</Text>
          <Text style={s.line}>{whenLabel(v)}</Text>
          <ProChip staffId={v.proId} />
          <Text style={s.line}>{v.booking?.uses === 'included' ? 'Uses 1 included visit' : `Add-on ${usd(v.booking?.price ?? 0)} · demo`} · Payment pending</Text>
        </View>
      ) : null}
      <Text style={s.small}>It is now in your Visits. We will message you when the Pro confirms.</Text>
      <View style={{ alignSelf: 'stretch', gap: 8 }}>
        <Button label="See it in Visits" variant="dark" onPress={() => replace('/visits')} />
        <Button label="Back to Home" variant="outline" onPress={() => go('/')} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream, paddingHorizontal: 20, alignItems: 'center', gap: 16 },
  card: { alignSelf: 'stretch', backgroundColor: colors.card, borderRadius: radius.xl, padding: 16, gap: 8, ...cardEdge },
  title: { fontFamily: fonts.heading, fontSize: 18, color: colors.charcoal },
  line: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text2 },
  small: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3, textAlign: 'center' },
});
