import React, { useState } from 'react';
import { View } from 'react-native';
import { BottomSheet } from '../BottomSheet';
import { Button } from '../Button';
import { Chip } from '../Chip';
import { DemoQr, Note, Strong, Sub } from './kit';
import { TODAY_ISO, demoLinkUrl, fmtDate } from '../../data/petRecords';
import { pushToast } from '../../data/ui';

const DAY = 86400000;
const addDays = (d: number) => new Date(Date.parse(TODAY_ISO + 'T00:00:00Z') + d * DAY).toISOString().slice(0, 10);

/** Share as a QR code or an expiring link. Demo only: nothing is uploaded and the link opens nothing. */
export function ShareSheet({ visible, onClose, title, what, onCreate }: { visible: boolean; onClose: () => void; title: string; what: string; onCreate?: (days: number) => string | null }) {
  const [days, setDays] = useState(7);
  const [mode, setMode] = useState<'qr' | 'link'>('qr');
  const [linkId, setLinkId] = useState<string | null>(null);
  const url = demoLinkUrl(linkId ?? 'preview');
  return (
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      <Sub>{what}</Sub>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="QR code" selected={mode === 'qr'} role="radio" onPress={() => setMode('qr')} />
        <Chip label="Link" selected={mode === 'link'} role="radio" onPress={() => setMode('link')} />
      </View>
      <Strong>Expires after</Strong>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {[1, 7, 30].map((d) => <Chip key={d} role="radio" square label={d === 1 ? '1 day' : `${d} days`} selected={days === d} onPress={() => { setDays(d); setLinkId(null); }} />)}
      </View>
      {mode === 'qr' ? <DemoQr /> : <View style={{ backgroundColor: 'transparent' }}><Sub style={{ fontFamily: undefined }}>{url}</Sub></View>}
      <Note>Link works until {fmtDate(addDays(days))}. Demo only: not a working link.</Note>
      <Button label={mode === 'qr' ? 'Create QR code' : 'Copy link'} height={52} fontSize={16} onPress={() => { const id = onCreate?.(days) ?? 'demo'; setLinkId(id); pushToast(mode === 'qr' ? 'Demo QR created' : 'Demo link copied'); }} />
      <Button label="Done" variant="ghost" height={44} fontSize={15} onPress={onClose} />
    </BottomSheet>
  );
}
