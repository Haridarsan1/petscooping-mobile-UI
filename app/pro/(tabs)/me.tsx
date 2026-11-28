import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '../../../src/components/Button';
import { api } from '../../../src/data/api';
import { proStore } from '../../../src/data/proStore';
import { useApi } from '../../../src/data/useApi';
import { replace, useTopPad } from '../../../src/nav';
import { colors, fonts, radius, type } from '../../../src/theme';

export default function ProMe() {
  const top = useTopPad();
  const data = useApi(() => api.getRoute(), []);
  const { accessLog } = proStore.use();
  if (!data) return <View style={styles.root} accessibilityLabel="Loading" />;
  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: 24, gap: 12 }}>
        <Text accessibilityRole="header" style={type.h1}>Me</Text>
        <View style={styles.card}>
          <View style={styles.avatar}><Text style={{ fontFamily: fonts.bodyXBold, color: colors.coralPressed }}>CP</Text></View>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 18, color: colors.charcoal }}>{data.profile.id}</Text>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3 }}>{data.profile.route}</Text>
        </View>
        <View style={styles.card}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>Access code views today</Text>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Every time a gate or lockbox code is shown it is logged, so owners can see who had access.</Text>
          {accessLog.length === 0 ? (
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text2 }}>None yet</Text>
          ) : (
            accessLog.map((l, i) => (
              <Text key={i} style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text2 }}>{i + 1}. {l.label} · stop {l.stopId.slice(1)}</Text>
            ))
          )}
        </View>
        <Button label="Back to PawKeep" variant="outline" radius={16} height={52} fontSize={15} onPress={() => replace('/')} />
        <Button label="Sign out" variant="dark" radius={16} height={52} fontSize={15} onPress={() => replace('/sign-in?mode=signin')} />
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3 }}>Demo account. Staff sign-in arrives with the live app.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  card: { backgroundColor: '#fff', borderRadius: radius.lg, padding: 16, gap: 6 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.pinkTint, alignItems: 'center', justifyContent: 'center' },
});
