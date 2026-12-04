import { chatStore, threadOf, unreadOf } from './chatStore';
import { directionsUrl } from './directions';
import { resetDemo } from './demoMode';
import { notifsFor } from './moments';
import { DEMO_PAYOUT_RATES, PAYOUT_NOTE, earnings } from './payouts';
import { QUICK_MESSAGES, badges, completeVisit, daySummary, proOpsStore, queueCount, sendQuick, setOffline, startDay, suppliesReady, thankPro, toggleSupply } from './proOps';
import { getVisit } from './schedule';
import { eventsFor } from './timeline';

beforeEach(() => resetDemo());

describe('start of day', () => {
  it('needs the required supplies, then marks the route "on the way soon" and notifies Maya', () => {
    expect(suppliesReady('pro')).toBe(false);
    ['bags', 'gloves', 'sanitiser'].forEach(toggleSupply);
    expect(suppliesReady('pro')).toBe(true);
    startDay('pro-a07');
    expect(getVisit('s3')!.status).toBe('scheduled'); // the groom belongs to Groomer G-02's route
    startDay('groomer-g02');
    expect(getVisit('s3')!.status).toBe('soon');
    expect(getVisit('s2')!.status).toBe('soon');
    expect(notifsFor('rivera').filter((n) => n.id === 'rs-rivera-pro-a07')).toHaveLength(1);
    expect(startDay('pro-a07')).toEqual([]); // starting twice does nothing
  });
});

describe('quick messages reach the customer and the coordinator inbox', () => {
  it('posts into the household chat as the Pro’s ID with an unread badge and a notification', () => {
    expect(QUICK_MESSAGES.map((m) => m.key)).toEqual(['onway', 'arrived', 'late', 'gate', 'photos']);
    const before = unreadOf('rivera');
    expect(sendQuick('pro-a07', 's2', 'late')).toBe('sent');
    const last = threadOf('rivera').at(-1)!;
    expect(last).toMatchObject({ from: 'pro', by: 'Pro A-07', text: 'Running about 10 minutes late' });
    expect(unreadOf('rivera')).toBe(before + 1);
    expect(notifsFor('rivera')[0].title).toBe('Message from Pro A-07');
    expect(eventsFor('rivera')[0].text).toContain('Running about 10 minutes late');
  });
  it('creates a thread for an example household so the coordinator still sees it', () => {
    sendQuick('pro-a07', 's3', 'arrived');
    expect(chatStore.get().threads.patel.at(-1)!.by).toBe('Pro A-07');
  });
});

describe('offline mode', () => {
  it('queues completed visits, photos and messages, and syncs them when back online', () => {
    setOffline(true);
    expect(completeVisit('s2')).toBe('queued');
    expect(sendQuick('pro-a07', 's2', 'photos')).toBe('queued');
    expect(queueCount()).toBe(3); // visit, 4 photos label, message
    expect(getVisit('s2')!.status).not.toBe('done'); // the customer sees nothing yet
    expect(threadOf('rivera').some((m) => m.by === 'Pro A-07')).toBe(false);
    setOffline(false);
    expect(proOpsStore.get().syncing).toBe(true);
    expect(getVisit('s2')!.status).toBe('done');
    expect(threadOf('rivera').at(-1)!.text).toBe('Photos are in your report');
    expect(notifsFor('rivera').some((n) => n.id === 'mv-v_001')).toBe(true);
    expect(queueCount()).toBe(0);
  });
});

describe('end of day, thank-yous, earnings and recognition', () => {
  it('summarises the day from the shared stores', () => {
    completeVisit('s2');
    thankPro('v_001', 'heart', 'Love it');
    const d = daySummary('pro-a07');
    expect(d.done).toBe(1);
    expect(d.photos).toBe(2);
    expect(d.thanks).toBe(1);
    expect(d.tomorrow?.id).toBe('u1');
  });
  it('computes demo earnings per visit and says the model is not decided', () => {
    const before = earnings('pro-a07');
    expect(before.today).toBe(0);
    completeVisit('s2');
    expect(earnings('pro-a07').today).toBe(DEMO_PAYOUT_RATES.yard);
    expect(earnings('pro-a07').week).toBeGreaterThan(earnings('pro-a07').today);
    expect(PAYOUT_NOTE).toContain('not agreed terms');
    expect(PAYOUT_NOTE).toContain('not decided');
  });
  it('earns badges from demo data', () => {
    const b = badges('pro-a07');
    expect(b.find((x) => x.id === 'ontime')!.count).toBe(3);
    expect(b.find((x) => x.id === 'ontime')!.earned).toBe(false);
    completeVisit('s1');
    completeVisit('s2');
    expect(badges('pro-a07').find((x) => x.id === 'ontime')!.earned).toBe(true);
  });
});

describe('directions', () => {
  it('builds Apple and Google maps links from the demo address only', () => {
    expect(directionsUrl('1408 Bluebonnet Ln, Austin, TX', 'ios')).toBe('https://maps.apple.com/?daddr=1408%20Bluebonnet%20Ln%2C%20Austin%2C%20TX&dirflg=d');
    expect(directionsUrl('1408 Bluebonnet Ln, Austin, TX')).toContain('https://www.google.com/maps/dir/?api=1&destination=');
  });
});

describe('reorderStop', () => {
  it('swaps the times of neighbouring upcoming stops and refuses at the ends', () => {
    const { reorderStop, resetSchedule, routeFor, scheduleStore, isToday } = require('./schedule');
    resetSchedule();
    const pro = scheduleStore.get().visits.find((v: { date: { d: number; m: number }; status: string }) => isToday(v.date) && v.status !== 'done');
    const route = routeFor(pro.proId).filter((v: { status: string }) => v.status !== 'done');
    if (route.length < 2) return;
    const [a, b] = route;
    expect(reorderStop(a.id, -1)).toBe(false);
    expect(reorderStop(a.id, 1)).toBe(true);
    const after = routeFor(pro.proId).filter((v: { status: string }) => v.status !== 'done');
    expect(after[0].id).toBe(b.id);
    resetSchedule();
  });
});
