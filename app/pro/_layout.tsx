import React from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { OfflineBanner } from '../../src/components/pro/DayParts';
import { useAccount } from '../../src/data/session';
import { colors } from '../../src/theme';

/** Staff app. Phone layout, warm-grey background to tell it apart from the customer app. */
export default function ProLayout() {
  const me = useAccount();
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <OfflineBanner proLabel={me?.name} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }} />
    </View>
  );
}
