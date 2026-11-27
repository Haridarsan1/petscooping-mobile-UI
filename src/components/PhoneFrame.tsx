import React from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { usePathname } from 'expo-router';
import { colors, PHONE } from '../theme';

/**
 * On wide web screens the app is centred in a 390x844 rounded phone frame; on phones it fills the screen.
 * The admin console (/admin) is a desktop layout and is never framed.
 */
export function PhoneFrame({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const pathname = usePathname();
  const admin = pathname === '/admin' || pathname.startsWith('/admin/');
  const framed = Platform.OS === 'web' && width > 520 && !admin;
  if (!framed) return <View style={styles.fill}>{children}</View>;
  const scale = Math.min(1, (height - 32) / (PHONE.height + 16));
  return (
    <View style={styles.stage}>
      <View style={[styles.phone, scale < 1 ? ({ transform: [{ scale }] } as object) : null]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E4DED8' },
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
