import React, { useState } from 'react';
import { View } from 'react-native';
import { AdminLocked } from '../../src/components/AdminLocked';
import { AdminShell } from '../../src/components/AdminShell';
import { Button } from '../../src/components/Button';
import { DemoTag, Field, KV, Panel, Pill } from '../../src/components/admin/kit';
import { Text } from '../../src/components/ScaledText';
import { PRICE_KEYS, PRICE_LABELS, PriceKey, PriceList, currentPrices, draftChanges, draftStore, saveDraft } from '../../src/data/pricingDraft';
import { useCan } from '../../src/data/session';
import { DEMO_PRICING_NOTE } from '../../src/pricing';
import { colors, fonts, type } from '../../src/theme';

/** Pricing (Ops Admin only). Live demo prices come from src/pricing; a draft is stored separately. */
export default function AdminPricing() {
  const allowed = useCan('pricing.edit');
  const { draft } = draftStore.use();
  const live = currentPrices();
  const [form, setForm] = useState<Record<PriceKey, string>>(() => Object.fromEntries(PRICE_KEYS.map((k) => [k, String((draft?.prices ?? live)[k])])) as Record<PriceKey, string>);
  const [effective, setEffective] = useState(draft?.effective ?? '');
  const [msg, setMsg] = useState<string | null>(null);
  const changes = draft ? draftChanges(draft) : [];

  const save = () => {
    if (!effective.trim()) return setMsg('Choose an effective date first.');
    const prices = Object.fromEntries(PRICE_KEYS.map((k) => [k, Number(form[k])])) as PriceList;
    saveDraft(effective, prices);
    setMsg('Draft saved. It does not change what anyone is charged.');
  };

  return (
    <AdminShell active="pricing">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>Pricing</Text>
        <DemoTag />
      </View>
      {!allowed ? (
        <AdminLocked page="Pricing" needs="pricing" />
      ) : (
        <View style={{ gap: 18, maxWidth: 820 }}>
          <View style={{ backgroundColor: colors.goldTint, borderRadius: 14, padding: 14, gap: 4 }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.goldDark }}>Existing subscribers keep their price until notified.</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.goldDark }}>{DEMO_PRICING_NOTE} A draft is stored separately and never changes what customers are charged in the demo.</Text>
          </View>
          <Panel title="Current demo prices" right={<Pill text="Read-only source" tone="grey" />}>
            {PRICE_KEYS.map((k) => <KV key={k} k={PRICE_LABELS[k]} v={`$${live[k]}`} />)}
          </Panel>
          <Panel title="Draft a new version" right={draft ? <Pill text={`Draft v${draft.version}`} tone="gold" /> : undefined}>
            <Field accessibilityLabel="Effective date" value={effective} onChangeText={setEffective} placeholder="Effective date, e.g. Jan 15, 2027" />
            {PRICE_KEYS.map((k) => (
              <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={{ flex: 1, fontFamily: fonts.bodyBold, fontSize: 13.5, color: colors.charcoal }}>{PRICE_LABELS[k]}</Text>
                <Field accessibilityLabel={`New price: ${PRICE_LABELS[k]}`} value={form[k]} onChangeText={(t) => setForm({ ...form, [k]: t.replace(/[^0-9]/g, '') })} keyboardType="number-pad" style={{ width: 96, textAlign: 'right' }} />
              </View>
            ))}
            <Button label="Save draft" height={52} fontSize={15} onPress={save} />
            {msg ? <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.sageDark }}>{msg}</Text> : null}
          </Panel>
          {draft ? (
            <Panel title={`Draft v${draft.version} · effective ${draft.effective}`}>
              {changes.length === 0 ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>No changes from the current prices.</Text> : null}
              {changes.map((c) => <KV key={c.key} k={PRICE_LABELS[c.key]} v={`$${c.from} → $${c.to}`} />)}
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12.5, lineHeight: 18, color: colors.text3 }}>Saved by {draft.savedBy}. Subscribers would be notified before this takes effect. Not sent in the demo.</Text>
            </Panel>
          ) : null}
        </View>
      )}
    </AdminShell>
  );
}
