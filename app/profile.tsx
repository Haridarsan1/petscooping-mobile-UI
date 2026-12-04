import React, { useState } from 'react';
import { ScreenSkeleton } from '../src/components/ScreenSkeleton';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../src/components/motion/AnimatedPressable';
import Slider from '@react-native-community/slider';
import Constants from 'expo-constants';
import { Avatar, RoleBadge } from '../src/components/Avatar';
import { BackButton } from '../src/components/BackButton';
import { BottomSheet } from '../src/components/BottomSheet';
import { Button } from '../src/components/Button';
import { Chip } from '../src/components/Chip';
import { Text } from '../src/components/ScaledText';
import { Switch } from '../src/components/Switch';
import { playSfx } from '../src/data/sound';
import { ThemeChoice } from '../src/components/ThemeChoice';
import { askOwner } from '../src/data/accounts';
import { NOTIF_PREFS } from '../src/data/appContent';
import { notifStore } from '../src/data/appState';
import { api } from '../src/data/api';
import { useT } from '../src/data/i18n';
import { usePlan } from '../src/data/planStore';
import { SEED_MEMBERS, addDemoCard, inviteMember, profileStore, requestDataCopy, updatePhone } from '../src/data/profileStore';
import { useCan, useAccount, useHouseholdId } from '../src/data/session';
import { TEXT_SCALE_MAX, TEXT_SCALE_MIN, updateSettings, useSettings } from '../src/data/settings';
import { confirmSignOut, openAskOwner, openSwitcher } from '../src/data/ui';
import { signOutAndGo } from '../src/data/accountActions';
import { useApi } from '../src/data/useApi';
import { Household } from '../src/data/types';
import { DEMO_PRICING_NOTE, quotePlan } from '../src/pricing';
import { go, useTopPad } from '../src/nav';
import { colors, fonts, radius, type, cardEdge } from '../src/theme';
import { useReduceMotion } from '../src/theme/useReduceMotion';
import { Platform } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { openEmergency } from '../src/data/ui';

type Sec = 'profile' | 'household' | 'plan' | 'notifications' | 'settings' | 'help';
const SECS: Record<Sec, string> = { profile: 'Profile', household: 'Household', plan: 'Plan and billing', notifications: 'Notification settings', settings: 'Settings', help: 'Help' };

type SheetId = 'invite' | 'card' | 'delete' | 'terms' | 'phone' | 'remove' | null;

export default function Profile() {
  const params = useLocalSearchParams<{ s?: string }>();
  const sec: Sec = (Object.keys(SECS) as Sec[]).includes(params.s as Sec) ? (params.s as Sec) : 'profile';
  const top = useTopPad();
  const t = useT();
  const reduce = useReduceMotion();
  const me = useAccount();
  const hh = useHouseholdId();
  const [plan] = usePlan();
  const quote = quotePlan(plan);
  const settings = useSettings();
  const { prefs } = notifStore.use();
  const store = profileStore.use();
  const household = useApi<Household>(() => api.getHousehold(), []);
  const [pets, setPets] = useState<string[] | null>(null);
  const [sheet, setSheet] = useState<SheetId>(null);
  const [note, setNote] = useState<string | null>(null);
  const canPlan = useCan('plan.edit');
  const canPay = useCan('payment.manage');
  const canInvite = useCan('members.invite');
  const canRemove = useCan('pets.remove');
  const canDelete = useCan('account.delete');

  // sheet form state
  const [invName, setInvName] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [perm, setPerm] = useState({ view: true, chat: true, manage: false });
  const [phone, setPhone] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null);
  const [cardSent, setCardSent] = useState(false);

  if (!me || !household) return <ScreenSkeleton variant="profile" />;
  const info = store.info[hh];
  const members = [...SEED_MEMBERS[hh], ...store.invited[hh]];
  const shownPets = household.pets.filter((p) => !(pets ?? []).includes(p.id));
  const owner = askOwner(hh);
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const confirmWord = 'DELETE';

  const close = () => setSheet(null);
  const flash = (m: string) => setNote(m);

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 48, gap: 16 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <BackButton label="Back to Account" fallback="/account" />
          <Text accessibilityRole="header" style={type.h1}>{t(SECS[sec])}</Text>
        </View>

        {/* who */}
        {sec === 'profile' ? <View style={styles.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Avatar account={me} size={60} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ fontFamily: fonts.heading, fontSize: 18, color: colors.charcoal }}>{me.name}</Text>
              <Text style={styles.muted}>{me.email}</Text>
              <RoleBadge account={me} />
            </View>
          </View>
          {!canPlan ? <Text style={styles.hint}>{owner}. You can view the plan and visits, but not change plan, payment or pets.</Text> : null}
          <Button label={t('Switch account')} variant="outline" height={44} fontSize={14} onPress={openSwitcher} />
        </View> : null}

        {note ? (
          <View style={styles.noteBox} accessibilityLiveRegion="polite" accessibilityRole="alert">
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.sageDark, flex: 1 }}>{note}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" onPress={() => setNote(null)} style={styles.noteX}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.sageDark }}>×</Text></Pressable>
          </View>
        ) : null}

        {sec === 'profile' ? (
        <Section title={t('Personal info')}>
          <Line label={t('Name')} value={me.name} />
          <Line label={t('Email')} value={me.email ?? ''} />
          <Line label={t('Phone')} value={info.phone} action={{ label: 'Edit', onPress: () => (canPay ? (setPhone(info.phone), setSheet('phone')) : openAskOwner('change the phone number')) }} last />
        </Section>
        ) : null}

        {sec === 'profile' ? (
        <Section title={t('Addresses')}>
          <Line label={t('Home address')} value={`${info.address.line1}, ${info.address.line2}`} sub={`Access note: ${info.address.note}`} last />
        </Section>
        ) : null}

        {sec === 'household' ? (
        <Section title={t('Household members')}>
          {members.map((m, i) => (
            <Line key={m.id} label={m.name} value={m.status ? `${m.role} · ${m.status}` : m.role} sub={m.email} last={i === members.length - 1} />
          ))}
          <Button label={t('Invite member')} variant="outline" height={44} fontSize={14} onPress={() => (canInvite ? (setInvName(''), setInvEmail(''), setSheet('invite')) : openAskOwner('invite a household member'))} />
          {!canInvite ? <Text style={styles.hint}>{owner}.</Text> : null}
          <Text style={[styles.label, { marginTop: 6 }]}>Pets</Text>
          {shownPets.map((p, i) => (
            <Line key={p.id} label={p.name} value={`${p.breed}${p.ageLabel ? ` · ${p.ageLabel}` : ''}`} action={{ label: 'Remove', onPress: () => (canRemove ? (setRemoving({ id: p.id, name: p.name }), setSheet('remove')) : openAskOwner(`remove ${p.name} from the household`)) }} last={i === shownPets.length - 1} />
          ))}
          {!canRemove ? <Text style={styles.hint}>{owner} to remove a pet.</Text> : null}
        </Section>
        ) : null}

        {sec === 'plan' ? (
        <Section title={t('Payment methods')}>
          {store.cards[hh].map((c, i) => (
            <Line key={c.id} label={c.label} value={c.pending ? 'Pending · demo' : c.primary ? 'Primary' : ''} last={i === store.cards[hh].length - 1} />
          ))}
          <Button label={t('Add card')} variant="outline" height={44} fontSize={14} onPress={() => (canPay ? (setCardSent(false), setSheet('card')) : openAskOwner('add a payment card'))} />
          {!canPay ? <Text style={styles.hint}>{owner}.</Text> : null}
        </Section>
        ) : null}

        {sec === 'plan' ? (
        <Section title={t('Subscription')}>
          <Line label="Monthly plan" value={`$${quote.total}/month`} sub={`${quote.serviceCount} ${quote.serviceCount === 1 ? 'service' : 'services'}. ${DEMO_PRICING_NOTE}`} last />
          <Button label={t('Visits')} variant="outline" height={44} fontSize={14} onPress={() => go('/visits')} />
          <Button label={canPlan ? t('Manage plan') : 'View plan'} variant="dark" height={44} fontSize={14} onPress={() => go(canPlan ? '/plan/manage' : '/plan')} />
          {!canPlan ? <Button label="Ask to change the plan" variant="outline" height={44} fontSize={14} onPress={() => openAskOwner('change the plan')} /> : null}
          {!canPlan ? <Text style={styles.hint}>{owner} to change the plan.</Text> : null}
        </Section>
        ) : null}

        {sec === 'notifications' ? (
        <Section title={t('Notification settings')}>
          {NOTIF_PREFS.map(([k, label, sub], i) => (
            <View key={k} style={[styles.prefRow, i < NOTIF_PREFS.length - 1 ? styles.rule : null]}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={styles.value}>{label}</Text>
                <Text style={styles.muted}>{sub}</Text>
              </View>
              <Switch value={prefs[k]} onValueChange={(v) => notifStore.set({ prefs: { ...prefs, [k]: v } })} accessibilityLabel={label} />
            </View>
          ))}
        </Section>
        ) : null}

        {sec === 'settings' ? (
        <Section title={t('Accessibility')}>
          <Text style={styles.value}>{t('Text size')}: {Math.round(settings.textScale * 100)}%</Text>
          <Slider
            accessibilityLabel={t('Text size')}
            style={{ width: '100%', height: 44 }}
            minimumValue={TEXT_SCALE_MIN}
            maximumValue={TEXT_SCALE_MAX}
            step={0.05}
            value={settings.textScale}
            onSlidingComplete={(v) => updateSettings({ textScale: v })}
            onValueChange={Platform.OS === 'web' ? (v) => updateSettings({ textScale: v }) : undefined}
            minimumTrackTintColor={colors.coral}
            maximumTrackTintColor={colors.border}
            thumbTintColor={colors.coral}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 }}>Aa</Text>
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 20, color: colors.text3 }}>Aa</Text>
          </View>
          <Text style={[styles.label, { marginTop: 6 }]}>{t('Appearance')}</Text>
          <ThemeChoice />
          <Text style={[styles.label, { marginTop: 6 }]}>{t('Pip, the paw mascot')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip label={t('On')} selected={settings.pip} onPress={() => updateSettings({ pip: true })} square />
            <Chip label={t('Off')} selected={!settings.pip} onPress={() => updateSettings({ pip: false })} square />
          </View>
          <Text style={[styles.label, { marginTop: 6 }]}>{t('Sound effects')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip label={t('On')} selected={settings.sound} onPress={() => { updateSettings({ sound: true }); playSfx('correct'); }} square />
            <Chip label={t('Off')} selected={!settings.sound} onPress={() => updateSettings({ sound: false })} square />
          </View>
          <Text style={[styles.label, { marginTop: 6 }]}>{t('Reduce motion')}</Text>
          <View style={styles.chips}>
            <Chip label={t('Follow my device')} selected={settings.motion === 'system'} onPress={() => updateSettings({ motion: 'system' })} square />
            <Chip label={t('Always reduce')} selected={settings.motion === 'reduce'} onPress={() => updateSettings({ motion: 'reduce' })} square />
          </View>
          {reduce ? <Text style={styles.hint}>Animations are off or simplified.</Text> : null}
          <Text style={[styles.label, { marginTop: 6 }]}>{t('Language')}</Text>
          <View style={styles.chips}>
            <Chip label="English" selected={settings.lang === 'en'} onPress={() => updateSettings({ lang: 'en' })} square />
            <Chip label="Español" selected={settings.lang === 'es'} onPress={() => updateSettings({ lang: 'es' })} square />
          </View>
          <Text style={styles.muted}>Español applies to Home, Services, Profile and sign-in.</Text>
        </Section>
        ) : null}

        {sec === 'profile' ? (
        <Section title={t('Privacy')}>
          <Button label={t('Download my data')} variant="outline" height={44} fontSize={14} onPress={() => { requestDataCopy(hh); flash(t('We’ll email a copy · demo')); }} />
          {store.dataRequested[hh] ? <Text style={styles.hint}>{t('We’ll email a copy · demo')}</Text> : null}
          <Button label={t('Delete account')} variant="outline" height={44} fontSize={14} style={{ borderColor: colors.coralPressed }} textStyle={{ color: colors.coralPressed }} onPress={() => (canDelete ? (setConfirmText(''), setSheet('delete')) : openAskOwner('delete the account'))} />
          {!canDelete ? <Text style={styles.hint}>{owner}.</Text> : null}
        </Section>
        ) : null}

        {sec === 'help' ? (
        <Section title={t('Help and support')}>
          <Button label={t('Chat with your Care Coordinator')} variant="dark" height={44} fontSize={14} onPress={() => go('/chat')} />
          <Button label={t('Terms and privacy')} variant="outline" height={44} fontSize={14} onPress={() => setSheet('terms')} />
          <Line label={t('App version')} value={`${version} · demo`} last />
        </Section>
        ) : null}

        {sec === 'help' ? <Button label={t('Emergency help')} variant="outline" height={48} fontSize={15} onPress={openEmergency} /> : null}
        <Text style={styles.muted}>Demonstration data. Nothing here is real, and no payment is taken.</Text>
      </ScrollView>

      {/* edit phone */}
      <BottomSheet visible={sheet === 'phone'} onClose={close} title="Edit phone number">
        <TextInput accessibilityLabel="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" style={styles.input} placeholder="(512) 555-0100" placeholderTextColor={colors.placeholder} />
        <Button label={t('Save')} variant="dark" height={52} fontSize={15} onPress={() => { updatePhone(hh, phone.trim() || info.phone); close(); flash('Phone saved · demo'); }} />
      </BottomSheet>

      {/* invite */}
      <BottomSheet visible={sheet === 'invite'} onClose={close} title={t('Invite member')}>
        <TextInput accessibilityLabel="Name" value={invName} onChangeText={setInvName} placeholder="Name" placeholderTextColor={colors.placeholder} style={styles.input} />
        <TextInput accessibilityLabel="Email" value={invEmail} onChangeText={setInvEmail} placeholder="name@example.com" placeholderTextColor={colors.placeholder} keyboardType="email-address" autoCapitalize="none" style={styles.input} />
        <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, paddingHorizontal: 14 }}>
          {([['view', 'View plan and visits', 'See what is booked and read reports'], ['chat', 'Lessons and chat', 'Do lessons and message the care team'], ['manage', 'Change plan and payment', 'Off by default. Only the owner should have this']] as const).map(([k, l, s], i) => (
            <View key={k} style={[styles.prefRow, i < 2 ? styles.rule : null]}>
              <View style={{ flex: 1, gap: 1 }}><Text style={styles.value}>{l}</Text><Text style={styles.muted}>{s}</Text></View>
              <Switch value={perm[k]} onValueChange={(v) => setPerm({ ...perm, [k]: v })} accessibilityLabel={l} />
            </View>
          ))}
        </View>
        <Button
          label={t('Send invite')}
          variant="dark"
          height={52}
          fontSize={15}
          disabled={!invName.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(invEmail)}
          onPress={() => { inviteMember(hh, invName, invEmail, perm.manage ? 'Household member · can manage' : 'Household member'); close(); flash(t('Invite sent · demo')); }}
        />
      </BottomSheet>

      {/* add card: never "added", always pending */}
      <BottomSheet visible={sheet === 'card'} onClose={close} title={t('Add card')}>
        {cardSent ? (
          <>
            <Text style={styles.value} accessibilityLiveRegion="polite">Card pending · demo</Text>
            <Text style={styles.muted}>In the live app a card is added only after your bank confirms it. Nothing was charged and no card details were kept.</Text>
            <Button label={t('Done')} variant="dark" height={52} fontSize={15} onPress={close} />
          </>
        ) : (
          <>
            <Text style={styles.muted}>Demo only: do not enter a real card number. This screen collects nothing.</Text>
            <TextInput accessibilityLabel="Card number (demo)" placeholder="Card number (demo only)" placeholderTextColor={colors.placeholder} keyboardType="number-pad" style={styles.input} />
            <Button label={t('Add card')} variant="dark" height={52} fontSize={15} onPress={() => { addDemoCard(hh); setCardSent(true); }} />
          </>
        )}
      </BottomSheet>

      {/* remove pet */}
      <BottomSheet visible={sheet === 'remove'} onClose={close} title={`Remove ${removing?.name ?? 'pet'}?`}>
        <Text style={styles.muted}>This removes the pet from your household in the demo. “Reset demo” brings them back.</Text>
        <Button label="Remove pet" variant="dark" height={52} fontSize={15} onPress={async () => { if (removing) { await api.removePet(removing.id); setPets((p) => [...(p ?? []), removing.id]); flash(`${removing.name} removed · demo`); } close(); }} />
        <Button label={t('Cancel')} variant="ghost" height={44} fontSize={14} onPress={close} />
      </BottomSheet>

      {/* delete account: typed confirmation, demo only */}
      <BottomSheet visible={sheet === 'delete'} onClose={close} title={t('Delete account')}>
        <Text style={styles.muted}>This is a demo: nothing is deleted. In the live app this removes your household’s data. Type {confirmWord} to continue.</Text>
        <TextInput accessibilityLabel={`Type ${confirmWord} to confirm`} value={confirmText} onChangeText={setConfirmText} autoCapitalize="characters" placeholder={confirmWord} placeholderTextColor={colors.placeholder} style={styles.input} />
        <Button label={t('Delete account')} variant="dark" height={52} fontSize={15} disabled={confirmText.trim() !== confirmWord} onPress={() => { close(); signOutAndGo(); }} />
        <Button label={t('Cancel')} variant="ghost" height={44} fontSize={14} onPress={close} />
      </BottomSheet>

      <BottomSheet visible={sheet === 'terms'} onClose={close} title={t('Terms and privacy')}>
        <Text style={styles.muted}>Demonstration only. In the live app, final rates and terms are set in the service agreement. Clinical care is provided by independent licensed veterinarians. We only use your data to run your household’s care, and you can download or delete it at any time.</Text>
        <Button label={t('Close')} variant="dark" height={52} fontSize={15} onPress={close} />
      </BottomSheet>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={styles.h2}>{title}</Text>
      <View style={[styles.card, { gap: 10 }]}>{children}</View>
    </View>
  );
}

function Line({ label, value, sub, action, last }: { label: string; value: string; sub?: string; action?: { label: string; onPress: () => void; disabled?: boolean }; last?: boolean }) {
  return (
    <View style={[styles.line, last ? null : styles.rule]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.label}>{label}</Text>
        {value ? <Text style={styles.value}>{value}</Text> : null}
        {sub ? <Text style={styles.muted}>{sub}</Text> : null}
      </View>
      {action ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`${action.label} ${label}`} disabled={action.disabled} onPress={action.onPress} style={[styles.act, action.disabled ? { opacity: 0.4 } : null]}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.coral }}>{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  h2: { fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.charcoal },
  card: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 16, gap: 10, ...cardEdge },
  label: { fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3 },
  value: { fontFamily: fonts.bodyXBold, fontSize: 14.5, color: colors.charcoal },
  muted: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 },
  hint: { fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 18, color: colors.goldDark },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 10 },
  rule: { borderBottomWidth: 1, borderBottomColor: colors.border },
  act: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  prefRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { height: 52, borderRadius: 14, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card, paddingHorizontal: 16, fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.charcoal },
  noteBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.sageLight, borderRadius: radius.lg, paddingLeft: 14, paddingVertical: 4 },
  noteX: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
