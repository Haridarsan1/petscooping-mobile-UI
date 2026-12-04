import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { BackButton } from '../../src/components/BackButton';
import { Badge } from '../../src/components/Badge';
import { Button } from '../../src/components/Button';
import { Text } from '../../src/components/ScaledText';
import { Field, Note } from '../../src/components/health/kit';
import { withAccountKey } from '../../src/components/withAccountKey';
import { createProgram, programStore, usePrograms } from '../../src/data/programs';
import { useAccount } from '../../src/data/session';
import { pushToast } from '../../src/data/ui';
import { useTopPad } from '../../src/nav';
import { colors, fonts, radius, type, cardEdge } from '../../src/theme';

const TONE = { review: 'gold', approved: 'sage', rejected: 'coral' } as const;
const LABEL = { review: 'In review', approved: 'Live in the app', rejected: 'Not approved' } as const;

/** A trainer or independent vet creates a program (name, sessions, goals, price, who it is for). Operations reviews it before customers see it. */
export default withAccountKey(Programs);

function Programs() {
  const me = useAccount();
  const top = useTopPad();
  usePrograms();
  const kind = me?.role === 'vet' ? 'vet' : 'train';
  const [name, setName] = useState('');
  const [sessions, setSessions] = useState('');
  const [goals, setGoals] = useState('');
  const [price, setPrice] = useState('');
  const [audience, setAudience] = useState('');
  const [error, setError] = useState('');
  const mine = programStore.get().programs.filter((p) => p.proId === me?.id);
  const submit = () => {
    const r = createProgram({ proId: me?.id ?? '', kind, name, sessions: Number(sessions), goals: goals.split(/[\n,]/), price: Number(price), audience });
    if (!r.ok) { setError(r.error); return; }
    setError(''); setName(''); setSessions(''); setGoals(''); setPrice(''); setAudience('');
    pushToast('Sent to Operations for review');
  };
  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: 40, gap: 12 }} keyboardShouldPersistTaps="handled">
        <BackButton fallback="/pro/me" />
        <Text accessibilityRole="header" style={type.h1}>My programs</Text>
        {mine.map((p) => (
          <View key={p.id} style={s.card}>
            <View style={s.row}><Text style={s.name}>{p.name} · {p.sessions} {p.sessions === 1 ? 'session' : 'sessions'}</Text><Badge small label={LABEL[p.status]} tone={TONE[p.status]} /></View>
            <Text style={s.line}>{p.audience} · ${p.price} · demo</Text>
            {p.reason ? <Text style={s.err}>Operations note: {p.reason}</Text> : null}
          </View>
        ))}
        {mine.length === 0 ? <Note>No programs yet. Create one below.</Note> : null}
        <View style={s.card}>
          <Text accessibilityRole="header" style={s.h}>New program</Text>
          <Field label="Name" value={name} onChangeText={setName} placeholder="Puppy basics" />
          <Field label="Number of sessions" value={sessions} onChangeText={(v) => setSessions(v.replace(/\D/g, ''))} keyboardType="number-pad" placeholder="6" />
          <Field label="Goals (one per line)" value={goals} onChangeText={setGoals} multiline placeholder={'Name response\nSit on cue'} />
          <Field label="Price for the whole program (demo)" value={price} onChangeText={(v) => setPrice(v.replace(/[^\d.]/g, ''))} keyboardType="decimal-pad" placeholder="300" />
          <Field label="Who it is for" value={audience} onChangeText={setAudience} placeholder="Puppies under 6 months" />
          {error ? <Text accessibilityLiveRegion="polite" style={s.err}>{error}</Text> : null}
          <Button label="Send for review" height={52} fontSize={16} onPress={submit} />
          <Note>{kind === 'vet' ? 'Vet programs are provided by independent licensed veterinarians. ' : ''}Operations reviews every program before customers can book it. Prices are demo prices.</Note>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, gap: 8, ...cardEdge },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'space-between' },
  name: { flex: 1, fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  h: { fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.charcoal },
  line: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 },
  err: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.coralPressed },
});
