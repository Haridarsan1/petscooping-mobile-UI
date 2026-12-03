import React from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { usePathname } from 'expo-router';
import { appOfPath } from '../data/permissions';
import { colors, PHONE } from '../theme';
import { AccountSwitcher } from './AccountSwitcher';
import { GlobalToast } from './GlobalToast';
import { AskOwnerSheet } from './AskOwnerSheet';
import { EmergencySheet } from './EmergencySheet';
import { CareTeamSheet } from './CareTeamSheet';
import { AppLayer, SheetHost, SheetProvider } from './overlay/SheetHost';
import { RouteGuard } from './RouteGuard';
import { SignOutSheet } from './SignOutSheet';
import { SwitchTransition } from './SwitchTransition';
import { DemoMenu } from './demo/DemoMenu';
import { PANEL_WIDTH, PresenterPanel } from './demo/PresenterPanel';
import { TourOverlay } from './demo/TourOverlay';
import { ScenarioOverlay } from './demo/ScenarioOverlay';

import { presenterOn } from '../data/presenterMode';

/**
 * On wide web screens the app is centered in a 390x844 rounded phone frame; on phones it fills the screen.
 * Wider than 1000 px a presenter panel sits beside the phone. The admin console (/admin) is a desktop
 * layout and is never framed. The tree keeps the same shape in every mode so navigating between the
 * customer, Care Pro and admin apps never remounts the router.
 */
export function PhoneFrame({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const pathname = usePathname();
  const admin = appOfPath(pathname) === 'admin';
  const web = Platform.OS === 'web';
  const framed = web && width > 520 && !admin;
  const panel = web && width > 1000 && !admin;
  const scale = framed ? Math.min(1, (height - 32) / (PHONE.height + 16)) : 1;

  return (
    <SheetProvider>
    <View style={framed ? styles.stage : styles.fill}>
      <View style={framed ? styles.slot : styles.fill}>
        <View style={framed ? [styles.phone, scale < 1 ? ({ transform: [{ scale }] } as object) : null] : styles.fill}>
          <AppLayer>{children}</AppLayer>
          <RouteGuard />
          <AccountSwitcher />
          <SignOutSheet />
          <AskOwnerSheet />
          <EmergencySheet />
          <CareTeamSheet />
          <TourOverlay />
          <ScenarioOverlay />
          <GlobalToast />
          <SwitchTransition />
          <SheetHost />
          {!framed && !admin && presenterOn() ? <DemoMenu edge /> : null}
        </View>
      </View>
      {panel ? <PresenterPanel /> : null}
      {framed && !panel ? <DemoMenu bottom={24} /> : null}
      {web && admin && width > 520 ? <DemoMenu bottom={24} right /> : null}
    </View>
    </SheetProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  stage: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#E4DED8' },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'center', minWidth: PHONE.width + 16 },
  phone: {
    width: PHONE.width + 16,
    height: PHONE.height + 16,
    borderRadius: PHONE.radius,
    overflow: 'hidden',
    backgroundColor: colors.cream,
    borderWidth: 8,
    borderColor: colors.charcoal,
    ...(Platform.OS === 'web' ? ({ boxShadow: '0 40px 80px rgba(35,35,38,.25)' } as object) : null),
  },
});
