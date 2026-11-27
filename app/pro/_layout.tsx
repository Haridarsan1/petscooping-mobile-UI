import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../src/theme';

/** Staff (Care Pro) app. Phone layout, warm-grey background to tell it apart from the customer app. */
export default function ProLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }} />;
}
