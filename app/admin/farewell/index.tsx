import React, { useState } from 'react';
import { View } from 'react-native';
import { AnimatedPressable as Pressable } from '../../../src/components/motion/AnimatedPressable';
import { AdminShell } from '../../../src/components/AdminShell';
import { QuietMotion } from '../../../src/components/motion/QuietMotion';
import { Button } from '../../../src/components/Button';
import { LinkRow, Panel, Pill } from '../../../src/components/admin/kit';
import { Text } from '../../../src/components/ScaledText';
import { CASE_STEPS, CaseStepId, progress, setStep, useCases } from '../../../src/data/caseStore';
import { farewellStore } from '../../../src/data/appState';
import { directoryFor } from '../../../src/data/households';
import { useAccount, useCan } from '../../../src/data/session';
import { go } from '../../../src/nav';
import { colors, fonts, type } from '../../../src/theme';

/** Farewell cases: a calm checklist per case. Each step updates the owner's farewell screen. No celebrations. */
export default function AdminFarewell() {
  return (
    <QuietMotion>
      <FarewellCases />
    </QuietMotion>
  );
}

function FarewellCases() {
  const cases = useCases();
  const me = useAccount();
  const can = useCan('farewell.cases');
  const { pets } = farewellStore.use();
  const [sel, setSel] = useState<string | null>(cases[0]?.id ?? null);
  const c = cases.find((x) => x.id === sel) ?? cases[0];
  return (
    <AdminShell active="farewell">
      <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>Farewell cases</Text>
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 21, color: colors.text2, maxWidth: 640 }}>
        Handled with care and no hurry. Reminders, promotions, celebrations and storm notices are paused for these households. Home visits are arranged with independent licensed veterinarians.
      </Text>
      {cases.length === 0 ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3 }}>No open cases.</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18, alignItems: 'flex-start' }}>
        <Panel title="Open cases" style={{ flexGrow: 1, flexBasis: 280, backgroundColor: colors.sageLight }}>
          {cases.map((x) => (
            <Pressable key={x.id} accessibilityRole="button" accessibilityState={{ selected: c?.id === x.id }} accessibilityLabel={`${x.petName}, ${directoryFor(x.household)?.label}. ${progress(x)} of ${CASE_STEPS.length} steps done`} onPress={() => setSel(x.id)} style={{ minHeight: 56, backgroundColor: colors.card, borderRadius: 14, padding: 12, gap: 2, borderWidth: 1.5, borderColor: c?.id === x.id ? colors.sageDark : 'transparent' }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{x.petName} · {directoryFor(x.household)?.label}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{progress(x)} of {CASE_STEPS.length} steps · {pets[x.petId] ? 'gentle mode on' : 'gentle mode not yet on'}</Text>
            </Pressable>
          ))}
        </Panel>
        {c ? (
          <Panel title={`${c.petName}’s care plan`} style={{ flexGrow: 2, flexBasis: 360 }} right={<Pill text={`${progress(c)} of ${CASE_STEPS.length}`} tone="sage" />}>
            {CASE_STEPS.map((s) => {
              const on = !!c.done[s.id as CaseStepId];
              return (
                <Pressable
                  key={s.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on, disabled: !can }}
                  accessibilityLabel={s.label}
                  disabled={!can}
                  onPress={() => setStep(c.id, s.id as CaseStepId, !on, me?.name)}
                  style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: 8 }}
                >
                  <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: on ? colors.sageDark : colors.borderStrong, backgroundColor: on ? colors.sage : colors.card, alignItems: 'center', justifyContent: 'center' }}>
                    {on ? <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.onFill }}>✓</Text> : null}
                  </View>
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14.5, color: colors.charcoal }}>{s.label}</Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Shown to the owner: “{s.owner}”</Text>
                  </View>
                </Pressable>
              );
            })}
            {!can ? <Pill text="View only for your role" tone="gold" /> : null}
            <LinkRow label="Open household page" sub="Members, timeline, notes" href={`/admin/customers/${c.household}`} />
            <Button label="Open the owner’s inbox thread" variant="ghost" height={44} fontSize={13} onPress={() => go('/admin/inbox')} />
          </Panel>
        ) : null}
      </View>
    </AdminShell>
  );
}
