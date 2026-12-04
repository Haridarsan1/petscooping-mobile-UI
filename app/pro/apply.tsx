import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { Badge } from '../../src/components/Badge';
import { Button } from '../../src/components/Button';
import { Chip } from '../../src/components/Chip';
import { Text } from '../../src/components/ScaledText';
import { Field, Note } from '../../src/components/health/kit';
import { withAccountKey } from '../../src/components/withAccountKey';
import { APPLY_KINDS, APPLY_STEPS, Application, ApplyKind, CHECKS_NOTE, SKILLS_SLOTS, checksFor, currentStep, goLive, insuranceDateOk, isProVerified, licenseOk, readyToSubmit, stepDone, submitApplication, updateApplication, useApplication, usePros } from '../../src/data/pros';
import { useRecords } from '../../src/data/petRecords';
import { useAccount } from '../../src/data/session';
import { confirmSignOut, pushToast } from '../../src/data/ui';
import { Blob } from '../../src/components/service/Blob';
import { Illustration } from '../../src/components/illustrations';
import { serviceColor } from '../../src/theme/serviceColors';
import { useTopPad } from '../../src/nav';
import { colors, fonts, radius, type, cardEdge } from '../../src/theme';

/**
 * Apply to join PawKeep: eight steps from application to going live, for groomers, trainers and vets. Everything is
 * simulated and labeled demo: no ID, license, screening or bank service is contacted, and no real documents are stored.
 */
export default withAccountKey(Apply);

function Apply() {
  const me = useAccount();
  const top = useTopPad();
  usePros(); useRecords();
  const id = me?.id ?? 'pro-n01';
  const app = useApplication(id);
  const [view, setView] = useState<number | null>(null);
  const cur = currentStep(app);
  const step = Math.min(view ?? cur, Math.max(cur, 1));
  const set = (patch: Partial<Application>) => updateApplication(id, patch);
  const verified = isProVerified(id);
  const next = () => setView(null);
  const locked = app.submitted; // after submitting, steps 1 to 7 are read-only

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: 40, gap: 12 }} keyboardShouldPersistTaps="handled">
        <View style={s.head}>
          <Blob hue={serviceColor(app.kind === 'groomer' ? 'groom' : app.kind === 'trainer' ? 'train' : app.kind === 'vet' ? 'vet' : 'yard')} size={72}><Illustration name="van" size={44} /></Blob>
          <View style={{ flex: 1, gap: 2 }}>
            <Text accessibilityRole="header" style={type.h1}>Join PawKeep</Text>
            <Text style={s.small}>Step {step} of 8 · {APPLY_STEPS[step - 1].label}</Text>
          </View>
          <Button label="Sign out" variant="ghost" height={44} fontSize={14} onPress={confirmSignOut} />
        </View>
        <Badge label="Demo: nothing is checked or stored" tone="gold" />

        <View accessibilityRole="progressbar" accessibilityLabel={`Step ${step} of 8`} accessibilityValue={{ min: 1, max: 8, now: step }} style={s.tracker}>
          {APPLY_STEPS.map((st) => {
            const done = st.n < cur || (st.n === 8 && app.live);
            const on = st.n === step;
            return (
              <Pressable key={st.n} accessibilityRole="button" accessibilityLabel={`Step ${st.n}, ${st.label}, ${done ? 'done' : on ? 'current' : 'not done'}`} disabled={st.n > cur} onPress={() => setView(st.n)} style={s.dotHit}>
                <View style={[s.dot, { backgroundColor: done ? colors.sage : on ? colors.coralFill : colors.borderStrong }]}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.onFill }}>{done ? '✓' : st.n}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={s.card}>
          {step === 1 ? (
            <>
              <Text style={s.h}>Tell us about you</Text>
              <Text style={s.label}>I am a</Text>
              <View style={s.chips}>{APPLY_KINDS.map(([k, l]) => <Chip key={k} label={l} role="radio" selected={app.kind === k} onPress={() => !locked && set({ kind: k as ApplyKind })} />)}</View>
              <Field label="ZIP you serve" value={app.zip} onChangeText={(zip) => set({ zip: zip.replace(/\D/g, '').slice(0, 5) })} keyboardType="number-pad" editable={!locked} />
              <Field label="Experience, in a sentence" value={app.experience} onChangeText={(experience) => set({ experience })} editable={!locked} placeholder="For example: five years of mobile grooming" />
              <Button label="Continue" height={52} fontSize={16} disabled={!stepDone(app, 1)} onPress={next} />
            </>
          ) : null}
          {step === 2 ? (
            <>
              <Text style={s.h}>ID and selfie</Text>
              <Note>We match a photo ID to a live selfie. Here, tapping the buttons stands in for both.</Note>
              <Button label={app.idDone ? 'ID and selfie added (demo) ✓' : 'Add photo ID and selfie (demo)'} variant={app.idDone ? 'light' : 'dark'} height={52} fontSize={15} disabled={locked} onPress={() => set({ idDone: true })} />
              <Button label="Continue" height={52} fontSize={16} disabled={!stepDone(app, 2)} onPress={next} />
            </>
          ) : null}
          {step === 3 ? (
            <>
              <Text style={s.h}>Background check</Text>
              <Note>PawKeep runs a criminal and sex-offender screening before anyone enters a home. This demo runs none.</Note>
              <Chip label={app.consent ? 'I agree to a background check ✓' : 'I agree to a background check'} role="switch" selected={app.consent} onPress={() => !locked && set({ consent: !app.consent })} />
              <Button label="Continue" height={52} fontSize={16} disabled={!stepDone(app, 3)} onPress={next} />
            </>
          ) : null}
          {step === 4 ? (
            app.kind === 'vet' ? (
              <>
                <Text style={s.h}>State veterinary license</Text>
                <Note>Enter your Texas veterinary license number. The demo only checks that it looks like a number; it is stored as DEMO-…, and no board is contacted.</Note>
                <Field label="Texas license number" value={app.licenseNo} onChangeText={(licenseNo) => set({ licenseNo })} autoCapitalize="characters" editable={!locked} placeholder="For example: TX-12345" />
                {app.licenseNo && !licenseOk(app.licenseNo) ? <Text style={s.err}>Use 4 to 20 letters, numbers or dashes.</Text> : null}
                <Button label="Continue" height={52} fontSize={16} disabled={!stepDone(app, 4)} onPress={next} />
              </>
            ) : (
              <>
                <Text style={s.h}>Certificates</Text>
                <Note>Groomers and trainers upload certificates (voluntary, not a government license). Add at least one. Demo files only.</Note>
                {app.certs.map((c) => <Text key={c} style={s.file}>📄 {c}</Text>)}
                <Button label={app.certs.length ? 'Add another certificate (demo)' : 'Add a certificate (demo)'} variant="outline" height={48} fontSize={15} disabled={locked} onPress={() => set({ certs: [...app.certs, `${app.kind === 'trainer' ? 'trainer' : 'grooming'}-certificate-${app.certs.length + 1}-demo.pdf`] })} />
                <Button label="Continue" height={52} fontSize={16} disabled={!stepDone(app, 4)} onPress={next} />
              </>
            )
          ) : null}
          {step === 5 ? (
            <>
              <Text style={s.h}>Insurance certificate</Text>
              <Note>Upload your liability insurance certificate and tell us when it expires. We remind you 30 days before.</Note>
              <Button label={app.insuranceFile ? `📄 ${app.insuranceFile}` : 'Add insurance certificate (demo)'} variant={app.insuranceFile ? 'light' : 'dark'} height={48} fontSize={15} disabled={locked} onPress={() => set({ insuranceFile: 'insurance-certificate-demo.pdf' })} />
              <Field label="Expiry date (YYYY-MM-DD)" value={app.insuranceExpires} onChangeText={(insuranceExpires) => set({ insuranceExpires })} editable={!locked} placeholder="2027-06-30" autoCapitalize="none" />
              {app.insuranceExpires && !insuranceDateOk(app.insuranceExpires) ? <Text style={s.err}>Use a date in the future, like 2027-06-30.</Text> : null}
              <Button label="Continue" height={52} fontSize={16} disabled={!stepDone(app, 5)} onPress={next} />
            </>
          ) : null}
          {step === 6 ? (
            <>
              <Text style={s.h}>Skills check</Text>
              <Note>A short live check with a PawKeep lead. Pick a time (demo).</Note>
              <View style={s.chips}>{SKILLS_SLOTS.map((sl) => <Chip key={sl} label={sl} role="radio" selected={app.skillsSlot === sl} onPress={() => !locked && set({ skillsSlot: sl })} />)}</View>
              <Button label="Continue" height={52} fontSize={16} disabled={!stepDone(app, 6)} onPress={next} />
            </>
          ) : null}
          {step === 7 ? (
            <>
              <Text style={s.h}>Payout setup</Text>
              <Note>Payouts are weekly. Enter only the last 4 digits of an account. This is a demo: never enter a real account number.</Note>
              <Field label="Last 4 digits (demo)" value={app.payoutLast4} onChangeText={(payoutLast4) => set({ payoutLast4: payoutLast4.replace(/\D/g, '').slice(0, 4) })} keyboardType="number-pad" editable={!locked} />
              {!app.submitted ? (
                <Button label="Submit application" height={52} fontSize={16} disabled={!readyToSubmit(app)} onPress={() => { if (submitApplication(id)) { pushToast('Sent to Operations for review'); setView(null); } }} />
              ) : <Button label="Continue" height={52} fontSize={16} onPress={next} />}
            </>
          ) : null}
          {step === 8 ? (
            <>
              <Text style={s.h}>{app.live ? 'You are live' : verified ? 'Ready to go live' : 'In review'}</Text>
              {!app.submitted ? <Note>Finish steps 1 to 7, then submit your application.</Note> : null}
              {app.submitted && !verified ? <Note>Operations is reviewing your documents. Sign in as the Operations admin to approve them in Admin → Verification, then come back here.</Note> : null}
              {checksFor(id).map((c) => (
                <View key={c.id} style={s.check}>
                  <Text style={{ fontSize: 16 }}>{c.state === 'passed' ? '✅' : c.state === 'pending' ? '⏳' : '⬜'}</Text>
                  <Text style={s.checkT}>{c.label}</Text>
                  <Badge small label={c.state === 'passed' ? 'Passed' : c.state === 'pending' ? 'In review' : 'Not started'} tone={c.state === 'passed' ? 'sage' : 'gold'} />
                </View>
              ))}
              <Note>{CHECKS_NOTE}</Note>
              {app.live ? <Note>Customers can now book you for {app.kind === 'vet' ? 'vet visits' : app.kind === 'trainer' ? 'training' : 'grooming'} in {app.zip}. New Pros start with no rating.</Note> : (
                <Button label="Go live" height={52} fontSize={16} disabled={!verified} onPress={() => { if (goLive(id)) pushToast('You are live (demo)'); }} />
              )}
            </>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  small: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text3 },
  tracker: { flexDirection: 'row', justifyContent: 'space-between' },
  dotHit: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 16, gap: 12, ...cardEdge },
  h: { fontFamily: fonts.heading, fontSize: 20, color: colors.charcoal },
  label: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  err: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.coralPressed },
  file: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text2 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  checkT: { flex: 1, fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal },
});
