import { addIsoDays, localIso } from './today';
import { setFarewell } from './appState';
import {
  TODAY_ISO, addDocument, addMedication, addSymptom, askVet, answerQuestion, complianceReport, credDisplay, credentialsFor, daysUntil, deleteDocument, doseGivenToday, expiryAlerts,
  licenceCheck, logDose, medsOf, needsAttention, questionsOf, rabiesCurrent, recordVaccine, recordWeight, recordsStore, renewLicence, resetRecords, reviewCredential, searchRecords,
  shareDocument, staffVerification, statusOf, vaccineStatus, vaccinesOf, verificationQueue, weightsOf, docById, docsOf, flaggedSymptoms,
} from './petRecords';
import { resetFeed, notifsFor } from './notifFeed';
import { resetTimeline, eventsForPet } from './timeline';

beforeEach(() => { resetRecords(); resetFeed(); resetTimeline(); setFarewell('pepper', false); });

describe('status logic', () => {
  it('classifies dates against the fixed demo day', () => {
    expect(TODAY_ISO).toBe(localIso());
    expect(daysUntil(addIsoDays(TODAY_ISO, 30))).toBe(30);
    expect(statusOf(addIsoDays(TODAY_ISO, 100))).toBe('ok');
    expect(statusOf(addIsoDays(TODAY_ISO, 30))).toBe('soon');
    expect(statusOf(addIsoDays(TODAY_ISO, 31))).toBe('ok');
    expect(statusOf(addIsoDays(TODAY_ISO, -1))).toBe('overdue');
    expect(statusOf(addIsoDays(TODAY_ISO, -1), 'expiry')).toBe('expired');
    expect(statusOf(null)).toBe('ok');
  });
  it('vaccine status uses the vet-set due date and the expiry', () => {
    const rabies = vaccinesOf('bella').find((v) => v.name === 'Rabies')!;
    expect(rabies.givenOn).toBeNull();
    expect(vaccineStatus(rabies)).toBe('soon');
    expect(vaccineStatus(vaccinesOf('bella').find((v) => v.name === 'DHPP')!)).toBe('ok');
    expect(vaccineStatus({ ...rabies, givenOn: '2025-01-01', expiresOn: '2026-01-01', nextDue: '2026-01-01' })).toBe('expired');
    expect(vaccineStatus({ ...rabies, nextDue: '2026-11-01' })).toBe('overdue');
  });
});

describe('needs attention and licence check', () => {
  it('lists items for a household sorted by date, never beyond what a vet set', () => {
    const items = needsAttention('rivera');
    expect(items.length).toBeGreaterThan(2);
    const dates = items.map((i) => i.date);
    expect([...dates].sort()).toEqual(dates);
    expect(items.some((i) => i.title.includes('Rabies') && i.petId === 'bella')).toBe(true);
    expect(items.some((i) => i.kind === 'rabies-license' && i.petId === 'bella')).toBe(true);
    expect(items.every((i) => i.status !== 'ok')).toBe(true);
  });
  it('blocks the licence until rabies is current', () => {
    expect(rabiesCurrent('bella')).toBe(false);
    expect(licenceCheck('bella')?.blocked).toBe(true);
    expect(renewLicence('bella')).toBe(false);
    expect(licenceCheck('milo')).toBeNull();
  });
  it('farewell pets get no reminders', () => {
    expect(needsAttention('lee').length).toBeGreaterThan(0);
    setFarewell('pepper', true);
    expect(needsAttention('lee')).toEqual([]);
  });
});

describe('cross-role vaccine flow', () => {
  it('a vet recording rabies updates the wallet, licence check, attention list, certificate, owner notice and compliance', () => {
    expect(complianceReport().some((r) => r.petId === 'bella')).toBe(true);
    const rec = recordVaccine({ petId: 'bella', name: 'Rabies', product: 'DEMO Rabies product', lot: 'DEMO-LOT-9001', expiresOn: '2027-11-30', nextDue: '2027-11-27' });
    expect(rec.givenOn).toBe(TODAY_ISO);
    expect(rec.givenBy).toBe('vet-v03');
    expect(vaccinesOf('bella').filter((v) => v.name === 'Rabies')).toHaveLength(1);
    expect(vaccineStatus(vaccinesOf('bella').find((v) => v.name === 'Rabies')!)).toBe('ok');
    expect(rabiesCurrent('bella')).toBe(true);
    expect(licenceCheck('bella')?.blocked).toBe(false);
    expect(needsAttention('rivera').some((i) => i.petId === 'bella' && /Rabies|rabies/.test(i.title))).toBe(false);
    expect(complianceReport().some((r) => r.petId === 'bella')).toBe(false);
    const cert = docById(rec.docId);
    expect(cert?.demo).toBe(true);
    expect(cert?.title).toMatch(/Rabies certificate/);
    expect(notifsFor('rivera').some((n) => n.title.includes('Rabies added to Bella'))).toBe(true);
    expect(eventsForPet('bella').some((e) => /Rabies vaccine recorded/.test(e.text))).toBe(true);
    expect(renewLicence('bella')).toBe(true);
  });
});

describe('records writes', () => {
  it('weight, medication doses, symptoms and questions', () => {
    recordWeight('bella', 49);
    expect(weightsOf('bella').at(-1)?.lbs).toBe(49);
    addMedication('milo', { name: 'Demo supplement', dose: '', schedule: 'Daily', refillOn: '2027-02-01' });
    const m = medsOf('milo').find((x) => x.name === 'Demo supplement')!;
    expect(logDose(m.id)).toBe(true);
    expect(logDose(m.id)).toBe(false);
    expect(doseGivenToday(medsOf('milo').find((x) => x.id === m.id)!)).toBe(true);
    expect(addSymptom('bella', [], '')).toBeNull();
    expect(addSymptom('bella', ['Itching'], '')?.flagged).toBe(false);
    expect(addSymptom('bella', ['Vomiting'], 'twice')?.flagged).toBe(true);
    expect(flaggedSymptoms()).toHaveLength(1);
    askVet('bella', 'Is this normal?');
    const q = questionsOf('bella')[0];
    answerQuestion(q.id, 'Please book a visit.');
    expect(questionsOf('bella')[0].answer).toBe('Please book a visit.');
    expect(notifsFor('rivera').some((n) => n.title.startsWith('Your vet replied'))).toBe(true);
  });
  it('documents: add, share with an expiry, delete', () => {
    const d = addDocument('milo', { type: 'other', title: 'Groomer note', expiresOn: null })!;
    expect(docsOf('milo').some((x) => x.id === d.id)).toBe(true);
    const link = shareDocument(d.id, 7)!;
    expect(link.expiresOn).toBe(addIsoDays(TODAY_ISO, 7));
    deleteDocument(d.id);
    expect(docsOf('milo').some((x) => x.id === d.id)).toBe(false);
    expect(addDocument('milo', { type: 'other', title: '  ', expiresOn: null })).toBeNull();
  });
  it('searches vaccines, meds, documents and notes', () => {
    expect(searchRecords('bella', 'rabies').some((h) => h.group === 'Vaccine')).toBe(true);
    expect(searchRecords('bella', 'heartworm')[0]?.tab).toBe('meds');
    expect(searchRecords('bella', 'adoption')[0]?.tab).toBe('documents');
    expect(searchRecords('bella', '')).toEqual([]);
  });
});

describe('credentials', () => {
  it('derives a display status from review and expiry', () => {
    expect(staffVerification('vet-v03')).toBe('verified');
    expect(staffVerification('vet-v05')).toBe('pending');
    expect(staffVerification('trainer-t01')).toBe('expiring');
    const iaabc = credentialsFor('trainer-t01').find((c) => c.id === 'c-t01-iaabc')!;
    expect(credDisplay(iaabc)).toBe('expiring');
    expect(credDisplay({ ...iaabc, expiresOn: '2026-01-01' })).toBe('expired');
    expect(expiryAlerts().map((a) => a.id)).toEqual(expect.arrayContaining(['c-t01-iaabc', 'c-c11-bg']));
  });
  it('review needs a reason to reject or ask for an update, and changes the status', () => {
    expect(reviewCredential('c-v05-lic', 'reject', 'Operations admin')).toBe(false);
    expect(reviewCredential('c-v05-lic', 'update', 'Operations admin', 'Photo is blurry')).toBe(true);
    expect(staffVerification('vet-v05')).toBe('update');
    expect(reviewCredential('c-v05-lic', 'approve', 'Operations admin')).toBe(true);
    expect(staffVerification('vet-v05')).toBe('verified');
    expect(verificationQueue()[0].display).not.toBe('verified');
    expect(recordsStore.get().credentials.find((c) => c.id === 'c-v05-lic')?.reason).toBeUndefined();
  });
  it('uses obviously fake demo identifiers', () => {
    for (const c of recordsStore.get().credentials) expect(c.number).toMatch(/^DEMO-/);
    for (const v of vaccinesOf('bella').filter((x) => x.givenOn)) expect(v.lot).toMatch(/^DEMO-/);
  });
});
