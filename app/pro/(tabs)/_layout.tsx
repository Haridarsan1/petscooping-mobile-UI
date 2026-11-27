import React from 'react';
import { Tabs } from 'expo-router/js-tabs';
import { ProTabBar } from '../../../src/components/ProTabBar';
import { colors } from '../../../src/theme';

export default function ProTabs() {
  return (
    <Tabs tabBar={(p) => <ProTabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.surface } }}>
      <Tabs.Screen name="index" options={{ title: 'Today' }} />
      <Tabs.Screen name="schedule" options={{ title: 'Schedule' }} />
      <Tabs.Screen name="issues" options={{ title: 'Issues' }} />
      <Tabs.Screen name="me" options={{ title: 'Me' }} />
    </Tabs>
  );
}
