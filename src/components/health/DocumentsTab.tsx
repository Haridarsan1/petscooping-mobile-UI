import React, { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { BottomSheet } from '../BottomSheet';
import { Button } from '../Button';
import { Chip } from '../Chip';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Card, DOC_LABEL, DocIcon, Field, H, Note, Row, StatusBadge, Strong, Sub } from './kit';
import { LicenceCard } from './LicenceCard';
import { ShareSheet } from './ShareSheet';
import { Text } from '../ScaledText';
import { DEMO_CERT, DocType, PetDoc, addDocument, deleteDocument, docsOf, fmtDate, shareDocument, statusOf, useRecords } from '../../data/petRecords';
import { can } from '../../data/permissions';
import { staffLabel } from '../../data/staff';
import { useAccount } from '../../data/session';
import { openAskOwner, pushToast } from '../../data/ui';
import { useReduceMotion } from '../../theme/useReduceMotion';
import { colors, fonts } from '../../theme';

const TYPES: DocType[] = ['vaccine', 'license', 'adoption', 'exam', 'insurance', 'training', 'other'];

/** Web: a real file picker. Phones: the picker package is not installed in this demo, so a sample file name is used. */
function pickFile(): Promise<string | null> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return Promise.resolve('sample-document.pdf');
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/pdf,image/*';
    input.onchange = () => resolve(input.files?.[0]?.name ?? null);
    input.click();
  });
}
const stem = (n: string) => n.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ');

function ScanLine({ active }: { active: boolean }) {
  const reduce = useReduceMotion();
  const y = useSharedValue(0);
  useEffect(() => { if (active && !reduce) y.value = withRepeat(withTiming(1, { duration: 900 }), -1, true); }, [active, reduce, y]);
  const st = useAnimatedStyle(() => ({ top: `${y.value * 88}%` }));
  return <Animated.View style={[{ position: 'absolute', left: 8, right: 8, height: 4, borderRadius: 2, backgroundColor: colors.coralFill }, reduce ? { top: '45%' } : st]} />;
}

/** Documents vault: license tracker, list with expiry chips, add or scan, share with an expiry, delete with confirm. */
export function DocumentsTab({ petId, petName }: { petId: string; petName: string }) {
  useRecords();
  const me = useAccount();
  const canManage = can(me, 'documents.manage');
  const docs = docsOf(petId);
  const [add, setAdd] = useState<null | 'menu' | 'scan' | 'form'>(null);
  const [scanning, setScanning] = useState(false);
  const scanTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (scanTimer.current) clearTimeout(scanTimer.current); }, []);
  const [form, setForm] = useState<{ type: DocType; title: string; expiresOn: string }>({ type: 'other', title: '', expiresOn: '' });
  const [share, setShare] = useState<PetDoc | null>(null);
  const [view, setView] = useState<PetDoc | null>(null);
  const [del, setDel] = useState<PetDoc | null>(null);
  const guard = (fn: () => void) => (canManage ? fn() : openAskOwner('change documents'));

  const startScan = () => {
    setAdd('scan'); setScanning(true);
    scanTimer.current = setTimeout(() => { setScanning(false); setForm({ type: 'vaccine', title: `Rabies certificate (scanned)`, expiresOn: '2027-11-30' }); setAdd('form'); }, 1700);
  };
  const choose = async () => {
    const name = await pickFile();
    if (!name) return;
    setForm({ type: 'other', title: stem(name), expiresOn: '' });
    setAdd('form');
  };
  const save = () => {
    const d = addDocument(petId, { type: form.type, title: form.title, expiresOn: /^\d{4}-\d{2}-\d{2}$/.test(form.expiresOn) ? form.expiresOn : null }, me?.firstName ?? 'Owner');
    if (d) { pushToast('Added to documents'); setAdd(null); }
  };
  return (
    <View style={{ gap: 14 }}>
      <LicenceCard petId={petId} />
      <Card>
        <Row><H style={{ flex: 1 }}>{petName}’s documents</H></Row>
        {docs.length === 0 ? <Sub>No documents yet.</Sub> : docs.map((d) => {
          const st = d.expiresOn ? statusOf(d.expiresOn, 'expiry') : null;
          return (
            <Pressable key={d.id} accessibilityRole="button" accessibilityLabel={`${d.title}. ${DOC_LABEL[d.type]}. ${d.expiresOn ? `Expires ${fmtDate(d.expiresOn)}` : ''}`} onPress={() => setView(d)} style={{ minHeight: 60, justifyContent: 'center' }}>
              <Row>
                <DocIcon type={d.type} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Strong style={{ fontSize: 15 }}>{d.title}</Strong>
                  <Note>{DOC_LABEL[d.type]} · {d.expiresOn ? `expires ${fmtDate(d.expiresOn)}` : `added ${fmtDate(d.issuedOn)}`}{d.type === 'vaccine' ? ` · ${DEMO_CERT}` : ''}</Note>
                </View>
                {st ? <StatusBadge status={st} small label={st === 'ok' ? 'Valid' : undefined} /> : null}
              </Row>
            </Pressable>
          );
        })}
      </Card>
      {canManage ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label="Add a document" variant="dark" flex height={52} fontSize={15} onPress={() => setAdd('menu')} />
          <Button label="Scan a certificate" variant="outline" flex height={52} fontSize={15} onPress={startScan} />
        </View>
      ) : <Note>Only the account owner can add or delete documents.</Note>}

      <BottomSheet visible={add === 'menu'} onClose={() => setAdd(null)} title="Add a document">
        <Button label="Choose a file" variant="dark" height={52} fontSize={16} onPress={choose} />
        <Button label="Scan a certificate" variant="outline" height={52} fontSize={16} onPress={startScan} />
        <Button label="Cancel" variant="ghost" height={44} fontSize={15} onPress={() => setAdd(null)} />
      </BottomSheet>
      <BottomSheet visible={add === 'scan'} onClose={() => { if (scanTimer.current) clearTimeout(scanTimer.current); setScanning(false); setAdd(null); }} title="Scanning…">
        <View accessibilityLabel="Scanning a certificate (demo)" style={{ height: 180, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.borderStrong, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text3 }}>Demo scan, no camera used</Text>
          <ScanLine active={scanning} />
        </View>
      </BottomSheet>
      <BottomSheet visible={add === 'form'} onClose={() => setAdd(null)} title="Check the details">
        <Sub>We filled this in for you. Please check it before saving.</Sub>
        <Field label="Title" value={form.title} onChangeText={(t) => setForm({ ...form, title: t })} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{TYPES.map((t) => <Chip key={t} square role="radio" label={DOC_LABEL[t]} selected={form.type === t} onPress={() => setForm({ ...form, type: t })} />)}</View>
        <Field label="Expiry date (YYYY-MM-DD, optional)" value={form.expiresOn} onChangeText={(t) => setForm({ ...form, expiresOn: t })} placeholder="2027-11-30" autoCapitalize="none" />
        <Button label="Looks right, save" height={52} fontSize={16} disabled={!form.title.trim()} onPress={() => guard(save)} />
        <Button label="Cancel" variant="ghost" height={44} fontSize={15} onPress={() => setAdd(null)} />
      </BottomSheet>

      <BottomSheet visible={!!view} onClose={() => setView(null)} title={view?.title ?? ''}>
        {view ? (
          <View style={{ gap: 10 }}>
            <View style={{ borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.borderStrong, padding: 16, gap: 6, backgroundColor: colors.card }}>
              {view.type === 'vaccine' ? <Text style={{ fontFamily: fonts.headingBold, fontSize: 15, color: colors.coral, letterSpacing: 1 }}>{DEMO_CERT}</Text> : <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3 }}>DEMO FILE</Text>}
              <Strong>{view.title}</Strong>
              <Sub>{DOC_LABEL[view.type]} · {view.file}</Sub>
              <Sub>Added {fmtDate(view.issuedOn)} by {staffLabel(view.addedBy)}{view.expiresOn ? ` · expires ${fmtDate(view.expiresOn)}` : ''}</Sub>
            </View>
            {view.links.map((l) => <Note key={l.id}>Shared link · expires {fmtDate(l.expiresOn)}</Note>)}
            <Button label="Share with an expiry" variant="dark" height={48} fontSize={15} onPress={() => { const d = view; setView(null); setShare(d); }} />
            {canManage ? <Button label="Delete" variant="outline" height={48} fontSize={15} onPress={() => { setDel(view); setView(null); }} /> : null}
            <Button label="Close" variant="ghost" height={44} fontSize={15} onPress={() => setView(null)} />
          </View>
        ) : null}
      </BottomSheet>
      <BottomSheet visible={!!del} onClose={() => setDel(null)} title="Delete this document?">
        <Sub>{del?.title} will be removed from {petName}’s documents. Shared links stop working.</Sub>
        <Button label="Delete" variant="dark" height={52} fontSize={16} onPress={() => { if (del) { deleteDocument(del.id); pushToast('Document deleted'); } setDel(null); }} />
        <Button label="Keep it" variant="outline" height={48} fontSize={15} onPress={() => setDel(null)} />
      </BottomSheet>
      <ShareSheet visible={!!share} onClose={() => setShare(null)} title="Share this document" what={`${share?.title ?? ''}. Anyone with the link can view a demo copy until it expires.`} onCreate={(days) => (share ? shareDocument(share.id, days)?.id ?? null : null)} />
    </View>
  );
}
