import { shiftText } from './today';
import { api } from './api';
import { setFarewell } from './appState';
import { chatStore, coordinatorReply, markChatRead, sendFromCustomer } from './chatStore';
import { resetDemo } from './demoMode';
import { feedStore } from './notifFeed';
import { addVaccine, addVetNote, assignHomework, completeStop, homeworkFor, isVisitDone, momentsStore, notifsFor, setStorm, upcomingFor } from './moments';
import { signIn } from './session';

beforeEach(() => resetDemo());

describe('Pro completes a visit -> Maya', () => {
  it('marks Bella’s yard visit completed, flips the Home card and posts a report notification', async () => {
    expect(isVisitDone('v_001')).toBe(false);
    signIn('pro-a07');
    completeStop('s2');
    signIn('maya');
    expect(isVisitDone('v_001')).toBe(true);
    const feed = await api.getHomeFeed('bella');
    const card = feed.cards.find((c) => c.href === '/visits/v_001')!;
    expect(card.tag).toBe('Completed');
    expect(card.cta).toBe('See report');
    const n = notifsFor('rivera').find((x) => x.id === 'mv-v_001')!;
    expect(n.title).toContain('complete');
    expect(n.href).toBe('/visits/v_001');
  });
  it('does nothing for stops without a customer account, and never twice', () => {
    completeStop('s1');
    expect(feedStore.get().notifs).toHaveLength(0);
    completeStop('s2');
    completeStop('s2');
    expect(feedStore.get().notifs).toHaveLength(1);
  });
});

describe('Vet adds a vaccine -> Maya’s health wallet', () => {
  it('turns Rabies up to date, updates the count and notifies Maya', async () => {
    signIn('maya');
    const before = await api.getHealthWallet();
    expect(before.vaccines.find((v) => v.name === 'Rabies')!.ok).toBe(false);
    expect(before.stats[1][0]).toBe('2 of 3');
    addVaccine('bella', 'Rabies');
    addVetNote('bella', 'Calm and healthy');
    const after = await api.getHealthWallet();
    expect(after.vaccines.find((v) => v.name === 'Rabies')).toMatchObject({ ok: true, status: 'Up to date' });
    expect(after.stats[1][0]).toBe('3 of 3');
    expect(after.records[0].note).toContain('independent licensed veterinarian');
    expect(notifsFor('rivera')[0]).toMatchObject({ category: 'health', href: '/pets/bella/records?tab=vaccines' });
  });
  it('adds a new vaccine row and keeps Ruth’s wallet separate', async () => {
    addVaccine('bella', 'Leptospirosis');
    signIn('maya');
    expect((await api.getHealthWallet()).vaccines.some((v) => v.name === 'Leptospirosis')).toBe(true);
    signIn('ruth');
    const ruth = await api.getHealthWallet();
    expect(ruth.petName).toBe('Pepper');
    expect(ruth.vaccines.some((v) => v.name === 'Leptospirosis')).toBe(false);
  });
});

describe('Trainer assigns homework -> Maya’s Care hub', () => {
  it('stores homework for the household with a notification', () => {
    assignHomework('rivera', 'loose-leash', 'Loose-leash walking', 'Practise in the hallway');
    expect(homeworkFor('rivera')).toHaveLength(1);
    expect(homeworkFor('rivera')[0]).toMatchObject({ slug: 'loose-leash', from: 'Trainer T-01' });
    expect(homeworkFor('lee')).toHaveLength(0);
    expect(notifsFor('rivera')[0].title).toContain('Loose-leash walking');
  });
  it('re-assigning the same lesson replaces it instead of duplicating', () => {
    assignHomework('rivera', 'stay', 'Stay');
    assignHomework('rivera', 'stay', 'Stay', 'again');
    expect(homeworkFor('rivera')).toHaveLength(1);
  });
});

describe('Coordinator replies -> Maya’s chat', () => {
  it('posts as Care Coordinator, adds an unread badge and a notification, and clears on read', async () => {
    const start = chatStore.get().unread.rivera;
    coordinatorReply('rivera', 'Hi Maya, your Thursday visit is confirmed.');
    const thread = chatStore.get().threads.rivera;
    expect(thread[thread.length - 1]).toMatchObject({ from: 'cc', text: 'Hi Maya, your Thursday visit is confirmed.' });
    expect(chatStore.get().unread.rivera).toBe(start + 1);
    signIn('maya');
    expect((await api.getChatThread()).at(-1)!.from).toBe('cc');
    expect((await api.getHomeFeed('bella')).unreadChat).toBe(true);
    expect(notifsFor('rivera')[0].category).toBe('message');
    markChatRead('rivera');
    expect((await api.getHomeFeed('bella')).unreadChat).toBe(false);
  });
  it('ignores empty replies and keeps households apart; customer messages land in the thread', () => {
    expect(coordinatorReply('lee', '   ')).toBeNull();
    sendFromCustomer('rivera', 'Can you move Thursday?');
    expect(chatStore.get().threads.rivera.at(-1)!.from).toBe('me');
    expect(chatStore.get().threads.lee.every((m) => m.from !== 'me')).toBe(true);
  });
});

describe('Admin storm mode -> customers', () => {
  it('moves yard visits and sends exactly one notification per household', async () => {
    setStorm(true);
    setStorm(true);
    signIn('maya');
    const rivera = await api.getUpcomingVisits();
    expect(rivera.find((v) => v.id === 'v1')!.when).toContain('moved for storm');
    expect(rivera.find((v) => v.id === 'v2')!.when).toBe(shiftText('Thu, Dec 3 · 9–11 AM'));
    expect(notifsFor('rivera').filter((n) => n.id === 'storm-rivera')).toHaveLength(1);
    expect(notifsFor('lee').filter((n) => n.id === 'storm-lee')).toHaveLength(1);
  });
  it('never messages, or moves visits for, a household in farewell mode', () => {
    setFarewell('pepper', true);
    setStorm(true);
    expect(notifsFor('lee').some((n) => n.id === 'storm-lee')).toBe(false);
    expect(upcomingFor('lee').every((v) => !v.when.includes('storm'))).toBe(true);
    expect(notifsFor('rivera').some((n) => n.id === 'storm-rivera')).toBe(true);
  });
  it('turning it off restores the visits', () => {
    setStorm(true);
    setStorm(false);
    expect(upcomingFor('rivera').every((v) => !v.when.includes('storm'))).toBe(true);
    expect(momentsStore.get().storm).toBe(false);
  });
});

describe('resetDemo restores everything', () => {
  it('signs everyone out and clears moments and chat', () => {
    signIn('maya');
    completeStop('s2');
    addVaccine('bella', 'Rabies');
    assignHomework('rivera', 'stay', 'Stay');
    coordinatorReply('rivera', 'Hello');
    setStorm(true);
    resetDemo();
    expect(momentsStore.get()).toMatchObject({ visitsDone: {}, vaccines: [], homework: [], storm: false, stormMoved: {} });
    expect(feedStore.get().notifs).toEqual([]);
    expect(chatStore.get().threads.rivera).toHaveLength(2);
    expect(chatStore.get().unread.rivera).toBe(1);
  });
});
