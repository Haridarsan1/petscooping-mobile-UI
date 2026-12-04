import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import { ChevronRight } from '../Icons';
import { healthHref } from '../../data/healthLinks';
import { useT } from '../../data/i18n';
import { ItemStatus, healthSummary, needsAttentionForPet, weightsOf } from '../../data/petRecords';
import { go } from '../../nav';
import { cardEdge, colors, fonts, radius } from '../../theme';

const DOT: Record<ItemStatus, string> = { ok: colors.leaf, soon: colors.gold, overdue: colors.coralFill, expired: colors.coralFill };
const MAX = 2;

/**
 * The free layer on Home: what the pet's records say needs attention (vaccines, license, medicine refills),
 * three at most, plus two quiet facts. Works for every owner, member or not. Everything comes from the vet's
 * record (demo data); nothing here is medical advice.
 */
export function HealthSnapshot({ petId, petName }: { petId: string; petName: string }) {
  const t = useT();
  const due = needsAttentionForPet(petId);
  const sum = healthSummary(petId);
  const w = weightsOf(petId);
  const lastW = w[w.length - 1];
  return (
    <View style={s.card}>
      <View style={s.head}>
        <Text accessibilityRole="header" style={s.title}>{t('{name}’s health', { name: petName })}</Text>
        <Pressable accessibilityRole="link" accessibilityLabel={t('Open health records')} onPress={() => go(healthHref(petId))} style={s.link}>
          <Text style={s.linkT}>{t('Records')}</Text>
          <ChevronRight size={16} color={colors.text3} />
        </Pressable>
      </View>

      {due.length === 0 ? (
        <View style={s.row}>
          <View style={[s.dot, { backgroundColor: DOT.ok }]} />
          <Text style={s.rowT}>{t('Everything is up to date')}</Text>
        </View>
      ) : (
        due.slice(0, MAX).map((d, i) => (
          <Pressable
            key={d.id}
            accessibilityRole="button"
            accessibilityLabel={`${d.title}. ${d.sub}`}
            onPress={() => go(d.href)}
            style={[s.row, i > 0 ? s.divider : null]}
          >
            <View style={[s.dot, { backgroundColor: DOT[d.status] }]} />
            <View style={{ flex: 1 }}>
              <Text style={s.rowT} numberOfLines={2}>{d.title}</Text>
              <Text style={s.rowS} numberOfLines={1}>{d.sub}</Text>
            </View>
            <ChevronRight size={16} color={colors.text3} />
          </Pressable>
        ))
      )}

      <View style={s.facts}>
        <Fact label={t('Vaccines')} value={sum.vaccines.total ? `${sum.vaccines.ok}/${sum.vaccines.total} ${t('current')}` : t('Add records')} />
        <Fact label={t('Weight')} value={lastW ? `${lastW.lbs} lb` : t('Not logged')} />
        <Fact label={t('Medicines')} value={sum.meds.total ? String(sum.meds.total) : t('None')} />
      </View>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.fact}>
      <Text style={s.factL}>{label}</Text>
      <Text style={s.factV} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: { marginHorizontal: 20, backgroundColor: colors.card, borderRadius: radius.xl, padding: 16, gap: 4, ...cardEdge },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  title: { fontFamily: fonts.bodyXBold, fontSize: 17, letterSpacing: -0.2, color: colors.charcoal },
  link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2, paddingLeft: 12 },
  linkT: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text3 },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  dot: { width: 8, height: 8, borderRadius: 4 },
  rowT: { fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 20, color: colors.charcoal },
  rowS: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 },
  facts: { flexDirection: 'row', marginTop: 8, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  fact: { flex: 1, gap: 2 },
  factL: { fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 0.3, color: colors.text3 },
  factV: { fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal },
});
