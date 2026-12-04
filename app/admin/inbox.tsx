import { EmptyState } from '../../src/components/EmptyState';
import React, { useState } from 'react';
import { StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { Image } from 'expo-image';
import { AdminShell } from '../../src/components/AdminShell';
import { Button } from '../../src/components/Button';
import { Text } from '../../src/components/ScaledText';
import { householdLabel } from '../../src/data/households';
import { CHAT_ROLES, ChatRole } from '../../src/data/appContent';
import { ISSUES_QUEUE } from '../../src/data/adminContent';
import { farewellStore } from '../../src/data/appState';
import { coordinatorReply, useChat } from '../../src/data/chatStore';
import { petImages } from '../../src/data/images';
import { directoryList } from '../../src/data/customerView';
import { QUESTIONS, useWellness } from '../../src/data/wellness';
import { useCan } from '../../src/data/session';
import { go } from '../../src/nav';
import { colors, fonts, radius, type, cardEdge } from '../../src/theme';
import { TODAY_LONG } from '../../src/data/today';

type Tab = 'chats' | 'issues' | 'farewell' | 'checkins';
const OWNER: Record<string, string> = { rivera: 'Maya', lee: 'Ruth' };
const ownerName = (h: string) => OWNER[h] ?? 'the household';


/** Coordinator inbox: household chats, issues and farewell cases. Replies post as Care Coordinator. */
export default function AdminInbox() {
  const { width } = useWindowDimensions();
  const stack = width < 1100;
  const [tab, setTab] = useState<Tab>('chats');
  const [sel, setSel] = useState<string>('rivera');
  const [draft, setDraft] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const [handled, setHandled] = useState<Record<string, boolean>>({});
  const { threads, unread } = useChat();
  const { pets: farewell } = farewellStore.use();
  const canReply = useCan('chat.reply');
  const canIssues = useCan('issues.manage');
  const thread = threads[sel] ?? [];
  const checkins = useWellness();
  const farewellOn = !!farewell.pepper;

  const send = () => {
    if (!canReply || !draft.trim()) return;
    coordinatorReply(sel, draft);
    setDraft('');
    setSent(`Reply sent to ${ownerName(sel)} as Care Coordinator.`);
  };

  const issuesOpen = ISSUES_QUEUE.filter((i) => !handled[i.title]).length;

  return (
    <AdminShell active="inbox">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
        <View style={{ gap: 4 }}>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text3 }}>{TODAY_LONG} · Care Coordinator</Text>
          <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>Inbox</Text>
        </View>
        <View style={styles.demo}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.goldDark }}>Demo data</Text></View>
      </View>

      <View accessibilityRole="tablist" style={styles.tabs}>
        {([['chats', `Chats · ${unread.rivera + unread.lee} unread`], ['issues', `Issues · ${issuesOpen}`], ['checkins', `Check-ins · ${checkins.length}`], ['farewell', 'Farewell cases · 1']] as [Tab, string][]).map(([id, l]) => (
          <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: tab === id }} onPress={() => setTab(id)} style={[styles.tab, tab === id ? { backgroundColor: colors.card } : null]}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: tab === id ? colors.charcoal : colors.text3 }}>{l}</Text>
          </Pressable>
        ))}
      </View>

      {tab === 'chats' ? (
        <View style={{ flexDirection: stack ? 'column' : 'row', gap: 18, alignItems: 'flex-start' }}>
          <View style={[styles.panel, { width: stack ? '100%' : 300, gap: 8 }]}>
            {Object.keys(threads).map((h) => {
              const last = threads[h][threads[h].length - 1];
              const on = sel === h;
              return (
                <Pressable key={h} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${householdLabel(h)}, ${ownerName(h)}, last message: ${last.text}`} onPress={() => { setSel(h); setSent(null); }} style={[styles.thread, on ? { borderColor: colors.charcoal } : null]}>
                  <Image source={petImages[h === 'lee' ? 'pepper' : h === 'rivera' ? 'bella' : 'scout']} style={styles.av} accessibilityLabel="" />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{householdLabel(h)} · {ownerName(h)}</Text>
                    <Text numberOfLines={2} style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 17, color: colors.text3 }}>{last.text}</Text>
                  </View>
                  {unread[h] > 0 ? <View style={styles.dot}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.onFill }}>{unread[h]}</Text></View> : null}
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.panel, { flex: stack ? undefined : 1, width: stack ? '100%' : undefined, gap: 10 }]}>
            <Text accessibilityRole="header" style={styles.h2}>{householdLabel(sel)} · {ownerName(sel)}</Text>
            {thread.map((m) => {
              const mine = m.from === 'me';
              const role = mine ? null : CHAT_ROLES[m.from as ChatRole];
              return (
                <View key={m.id} style={{ alignItems: mine ? 'flex-start' : 'flex-end' }}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3, paddingBottom: 2 }}>{mine ? `${ownerName(sel)} (customer)` : (m.by ?? role!.label)}</Text>
                  <View style={[styles.bubble, mine ? { backgroundColor: colors.surface } : { backgroundColor: role!.bg }]}>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.charcoal }}>{m.text}</Text>
                  </View>
                </View>
              );
            })}
            <TextInput
              accessibilityLabel={`Reply to ${ownerName(sel)}`}
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={send}
              editable={canReply}
              placeholder={canReply ? `Reply to ${ownerName(sel)} as Care Coordinator` : 'Your role cannot reply'}
              placeholderTextColor={colors.placeholder}
              style={styles.input}
            />
            <Button label="Send reply" height={48} fontSize={14} disabled={!canReply || !draft.trim()} onPress={send} />
            {sent ? <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.sageDark }}>{sent}</Text> : null}
            <Button label="Open customer page" variant="ghost" height={44} fontSize={13} onPress={() => go(`/admin/customers/${sel}`)} />
          </View>
        </View>
      ) : null}

      {tab === 'issues' ? (
        <View style={[styles.panel, { gap: 10, maxWidth: 720 }]}>
          {ISSUES_QUEUE.map((i) => (
            <View key={i.title} style={[styles.issue, { backgroundColor: i.urgent ? colors.pinkTint : colors.surface, opacity: handled[i.title] ? 0.55 : 1 }]}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: i.urgent ? colors.coralPressed : colors.charcoal }}>{i.title}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text2 }}>{i.body}</Text>
              {i.foot ? <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text2 }}>{i.foot}</Text> : null}
              {directoryList().find((d) => i.body.includes(d.surname)) ? <Button label="Open customer page" variant="ghost" height={44} fontSize={13} onPress={() => go(`/admin/customers/${directoryList().find((d) => i.body.includes(d.surname))!.key}`)} /> : null}
              <Button label={handled[i.title] ? 'Handled' : 'Mark handled'} variant="outline" height={44} fontSize={13} disabled={!canIssues || !!handled[i.title]} onPress={() => setHandled((h) => ({ ...h, [i.title]: true }))} />
            </View>
          ))}
        </View>
      ) : null}

      {tab === 'checkins' ? (
        <View style={[styles.panel, { gap: 10, maxWidth: 720 }]}>
          {checkins.length === 0 ? <EmptyState title="No weekly check-ins yet" body="When an owner shares one it appears here and on the pet’s timeline." /> : null}
          {checkins.map((c) => (
            <View key={c.id} style={[styles.issue, { backgroundColor: c.flagged ? colors.goldTint : colors.surface }]}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{c.petName} · {householdLabel(c.household)} · {c.week}</Text>
              {QUESTIONS.map((q) => <Text key={q.id} style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text2 }}>{q.title}: {q.options[c.answers[q.id]]}</Text>)}
              {c.flagged ? <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.goldDark }}>Worth a gentle call. Not a diagnosis.</Text> : null}
              <Button label="Open customer page" variant="ghost" height={44} fontSize={13} onPress={() => go(`/admin/customers/${c.household}`)} />
            </View>
          ))}
        </View>
      ) : null}

      {tab === 'farewell' ? (
        <View style={[styles.panel, { backgroundColor: colors.sageLight, gap: 12, maxWidth: 720 }]}>
          <Text accessibilityRole="header" style={[styles.h2, { color: colors.sageDark }]}>Farewell cases · priority</Text>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, padding: 12 }}>
            <Image source={petImages.pepper} style={[styles.av, { opacity: 0.85 }]} accessibilityLabel="" />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>Pepper · Lee household</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text2 }}>
                {farewellOn ? 'Gentle mode is on. A home visit is being arranged with an independent licensed veterinarian.' : 'Case opened. A home visit is being arranged with an independent licensed veterinarian.'}
              </Text>
            </View>
          </View>
          <Button label="Open case checklist" variant="outline" height={44} fontSize={13} onPress={() => go('/admin/farewell')} />
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.sageDark }}>
            {farewellOn ? 'Messages, reminders, promotions and storm notices for this household are paused automatically.' : 'When gentle mode is turned on, messages, reminders, promotions and storm notices are paused automatically.'}
          </Text>
        </View>
      ) : null}
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  demo: { backgroundColor: colors.goldTint, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  tabs: { flexDirection: 'row', alignSelf: 'flex-start', flexWrap: 'wrap', gap: 4, backgroundColor: colors.surface, borderRadius: 14, padding: 4 },
  tab: { minHeight: 44, paddingHorizontal: 16, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  panel: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 18, ...cardEdge },
  h2: { fontFamily: fonts.bodyXBold, fontSize: 18, color: colors.charcoal },
  thread: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 16, borderWidth: 1.5, borderColor: colors.border },
  av: { width: 44, height: 44, borderRadius: 14 },
  dot: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 5, backgroundColor: colors.coralFill, alignItems: 'center', justifyContent: 'center' },
  bubble: { maxWidth: 520, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  input: { height: 52, borderRadius: 14, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card, paddingHorizontal: 16, fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.charcoal },
  issue: { borderRadius: 14, padding: 14, gap: 6 },
});
