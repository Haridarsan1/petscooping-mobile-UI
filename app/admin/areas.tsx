import React, { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Svg, { G, Rect, Text as SvgText } from 'react-native-svg';
import { AdminLocked } from '../../src/components/AdminLocked';
import { AdminShell } from '../../src/components/AdminShell';
import { Button } from '../../src/components/Button';
import { DemoTag, KV, Panel, Pill } from '../../src/components/admin/kit';
import { Text } from '../../src/components/ScaledText';
import { addToCoverage, coverageStore, coveredZips, waitlistRows } from '../../src/data/coverage';
import { useCan } from '../../src/data/session';
import { colors, fonts, type } from '../../src/theme';

const COLS = 4;
const T = 84;
const GAP = 6;

/** Service areas (Ops Admin only): a stylised ZIP grid, covered versus waitlist demand. No real map. */
export default function AdminAreas() {
  const allowed = useCan('areas.edit');
  const { width } = useWindowDimensions();
  coverageStore.use();
  const covered = Object.entries(coveredZips());
  const wait = waitlistRows();
  const maxDemand = Math.max(1, ...wait.map((w) => w.signups));
  const tiles = [
    ...covered.map(([zip, city]) => ({ zip, city, kind: 'covered' as const, signups: 0 })),
    ...wait.map((w) => ({ zip: w.zip, city: w.city, kind: 'wait' as const, signups: w.signups })),
  ];
  const [sel, setSel] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const pick = tiles.find((t) => t.zip === sel) ?? null;
  const rows = Math.ceil(tiles.length / COLS);
  const w = COLS * (T + GAP) + GAP;
  const h = rows * (T + GAP) + GAP;
  const stack = width < 1100;

  return (
    <AdminShell active="areas">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>Service areas</Text>
        <DemoTag />
      </View>
      {!allowed ? (
        <AdminLocked page="Service areas" needs="service-areas" />
      ) : (
        <View style={{ flexDirection: stack ? 'column' : 'row', gap: 18, alignItems: 'flex-start' }}>
          <Panel title="ZIP coverage map" style={{ width: stack ? '100%' : undefined }}>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.text3, maxWidth: 420 }}>
              A stylised grid, not a real map. Green is covered. Red is waitlist demand: the darker, the more signups. Demo data.
            </Text>
            <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} accessibilityLabel={`ZIP map: ${covered.length} covered ZIPs and ${wait.length} waitlist ZIPs`}>
              {tiles.map((t, i) => {
                const x = GAP + (i % COLS) * (T + GAP);
                const y = GAP + Math.floor(i / COLS) * (T + GAP);
                const fill = t.kind === 'covered' ? colors.sage : colors.coral;
                const opacity = t.kind === 'covered' ? 0.9 : 0.25 + 0.7 * (t.signups / maxDemand);
                return (
                  <G key={t.zip} onPress={() => setSel(t.zip)}>
                    <Rect x={x} y={y} width={T} height={T} rx={14} fill={fill} opacity={opacity} stroke={sel === t.zip ? colors.charcoal : 'transparent'} strokeWidth={3} />
                    <SvgText x={x + T / 2} y={y + T / 2 - 2} textAnchor="middle" fontFamily={fonts.bodyXBold} fontSize={14} fill={colors.onFill}>{t.zip}</SvgText>
                    <SvgText x={x + T / 2} y={y + T / 2 + 16} textAnchor="middle" fontFamily={fonts.bodyBold} fontSize={12} fill={colors.onFill}>{t.kind === 'covered' ? 'covered' : `${t.signups} waiting`}</SvgText>
                  </G>
                );
              })}
            </Svg>
            <View style={{ flexDirection: 'row', gap: 14 }}>
              <Pill text="Covered" tone="sage" />
              <Pill text="Waitlist demand" tone="pink" />
            </View>
            {pick ? <KV k={pick.zip} v={pick.city} sub={pick.kind === 'covered' ? 'Covered in the demo' : `${pick.signups} signups waiting · demo`} /> : <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Tap a tile for details.</Text>}
          </Panel>

          <View style={{ flex: stack ? undefined : 1, width: stack ? '100%' : undefined, gap: 18 }}>
            <Panel title="Top waitlist ZIPs">
              {flash ? <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.sageDark }}>{flash}</Text> : null}
              {wait.length === 0 ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>No waitlist ZIPs left in the demo.</Text> : null}
              {wait.map((r) => (
                <View key={r.zip} style={{ gap: 6, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8 }}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{r.zip} · {r.city}</Text>
                  <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{r.signups} signups waiting · demo</Text>
                  <Button label="Add to coverage · demo" variant="outline" height={44} fontSize={13} onPress={() => { addToCoverage(r.zip); setFlash(`${r.zip} is now covered. The welcome ZIP check and the availability badge follow.`); setSel(r.zip); }} />
                </View>
              ))}
            </Panel>
            <Panel title="Covered ZIPs">
              {covered.map(([zip, city]) => <KV key={zip} k={zip} v={city} />)}
            </Panel>
          </View>
        </View>
      )}
    </AdminShell>
  );
}
