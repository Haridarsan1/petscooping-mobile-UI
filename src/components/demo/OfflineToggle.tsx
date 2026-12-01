import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Switch } from '../Switch';
import { Text } from '../ScaledText';
import { setOffline, useProOps } from '../../data/proOps';
import { colors, fonts } from '../../theme';

/** Presenter control: puts the Care Pro app in offline mode and syncs when turned off. */
export function OfflineToggle() {
  const { offline, queue } = useProOps();
  return (
    <View style={s.row}>
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>Pro app offline</Text>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{offline ? `${queue.length} ${queue.length === 1 ? 'update' : 'updates'} waiting to sync` : 'Visits, photos and messages queue while offline'}</Text>
      </View>
      <Switch value={offline} onValueChange={setOffline} accessibilityLabel="Pro app offline mode" />
    </View>
  );
}
const s = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52 } });
