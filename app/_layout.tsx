import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PhoneFrame } from '../src/components/PhoneFrame';
import { colors } from '../src/theme';
import { useAppFonts } from '../src/useAppFonts';
import { removeWebSplash } from '../src/webSplash';

export default function RootLayout() {
  const ready = useAppFonts();
  useEffect(() => { if (ready) removeWebSplash(); }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.cream }}>
      <SafeAreaProvider>
        <PhoneFrame>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.cream } }} />
        </PhoneFrame>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
