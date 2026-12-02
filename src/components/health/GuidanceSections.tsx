import React, { useState } from 'react';
import { View } from 'react-native';
import { BottomSheet } from '../BottomSheet';
import { Badge } from '../Badge';
import { Button } from '../Button';
import { Card, H, Note, Row, Strong, Sub } from './kit';
import { Pip } from '../pip/Pip';
import { Text } from '../ScaledText';
import { POISON_HELP, POISON_HELP_NOTE, ADVISOR_NOTE, ADVISOR_PLACEHOLDER, DEMO_MONTH0, GUIDANCE_FOOT, WHEN_TO_CALL, WHEN_TO_CALL_NOTE, nextKindLabel, seasonalTip, whatsNextFor } from '../../data/guidance';
import { profileOf } from '../../data/petRecords';
import { isFarewell } from '../../data/appState';
import { openEmergency, pushToast } from '../../data/ui';
import { go } from '../../nav';
import { colors, fonts } from '../../theme';

/** Pet profile guidance: what's next by life stage, the seasonal tip (Pip presents it) and the "when to call the vet" guide. Never shown in farewell mode. */
export function GuidanceSections({ petId, petName }: { petId: string; petName: string }) {
  const [guide, setGuide] = useState(false);
  if (isFarewell(petId)) return null;
  const items = whatsNextFor(petId);
  const tip = seasonalTip(DEMO_MONTH0);
  const vet = profileOf(petId)?.vetContact ?? 'your vet';
  return (
    <View style={{ gap: 14 }}>
      <Card>
        <Row><H style={{ flex: 1 }}>What’s next for {petName}</H><Badge small tone="sky" label={ADVISOR_NOTE} /></Row>
        {items.map((it, i) => (
          <Row key={it.id} style={{ alignItems: 'flex-start' }}>
            <View style={{ alignItems: 'center', width: 14, paddingTop: 5 }}>
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: it.kind === 'checkup' ? colors.sky : it.kind === 'training' ? colors.leaf : colors.sunny }} />
              {i < items.length - 1 ? <View style={{ width: 2, flex: 1, minHeight: 34, backgroundColor: colors.border }} /> : null}
            </View>
            <View style={{ flex: 1, gap: 2, paddingBottom: 6 }}>
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 }}>{it.when} · {nextKindLabel(it.kind)}</Text>
              <Strong style={{ fontSize: 15 }}>{it.title}</Strong>
              <Sub>{it.note}</Sub>
            </View>
          </Row>
        ))}
        <Note>{ADVISOR_PLACEHOLDER} Due dates come from your vet’s records.</Note>
      </Card>
      <Card tone="sage">
        <Row style={{ alignItems: 'flex-start' }}>
          <Pip state="wave" size={56} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.sageDark }}>{tip.tag} tip</Text>
            <Strong>{tip.title}</Strong>
            <Sub>{tip.body}</Sub>
            {tip.poison ? (
              <View style={{ gap: 2, marginTop: 4 }} accessible accessibilityLabel={`Pet poison help. ${POISON_HELP.map((p) => `${p.name} ${p.phone}`).join('. ')}. ${POISON_HELP_NOTE}`}>
                {POISON_HELP.map((p) => <Text key={p.name} style={{ fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 19, color: colors.charcoal }}>{p.name}: {p.phone}</Text>)}
                <Note>{POISON_HELP_NOTE}</Note>
              </View>
            ) : null}
          </View>
        </Row>
        <Note>{GUIDANCE_FOOT}</Note>
      </Card>
      <Button label="When to call the vet" variant="outline" height={52} fontSize={15} onPress={() => setGuide(true)} />
      <BottomSheet visible={guide} onClose={() => setGuide(false)} title="When to call the vet" snap="full">
        <Badge small tone="sky" label={ADVISOR_NOTE} />
        <Note>{WHEN_TO_CALL_NOTE}</Note>
        {WHEN_TO_CALL.map((g) => (
          <Card key={g.level} tone={g.level === 'emergency' ? 'gold' : g.level === 'vet' ? 'card' : 'sage'}>
            <H style={{ fontSize: 16 }}>{g.title}</H>
            {g.examples.map((e) => <Sub key={e}>• {e}</Sub>)}
            <Button label={g.action} variant={g.level === 'emergency' ? 'dark' : 'outline'} height={48} fontSize={15} onPress={() => {
              setGuide(false);
              if (g.level === 'emergency') openEmergency();
              else if (g.level === 'vet') pushToast(`Your vet: ${vet}`);
              else go('/chat');
            }} />
          </Card>
        ))}
        <Note>{ADVISOR_PLACEHOLDER}</Note>
        <Button label="Message the care team" variant="dark" height={52} fontSize={16} onPress={() => { setGuide(false); go('/chat'); }} />
      </BottomSheet>
    </View>
  );
}
