import { TODAY_MONTH } from './today';
/**
 * General guidance content. PLACEHOLDER for review by a vet advisor: it is general information, never advice
 * about a particular animal. Every block offers "Message the care team" or "Contact your vet". Due dates and
 * healthy ranges come only from the records a vet entered, never from this file.
 */
export const ADVISOR_NOTE = 'Reviewed by a vet advisor';
export const ADVISOR_PLACEHOLDER = 'Placeholder content, pending vet-advisor review.';
export const GUIDANCE_FOOT = 'General information, not advice for your pet. Message the care team or contact your vet with any concern.';

export type NextItem = { id: string; when: string; title: string; note: string; kind: 'milestone' | 'checkup' | 'training' };
const KIND_LABEL = { milestone: 'Milestone', checkup: 'Checkup', training: 'Training' } as const;
export const nextKindLabel = (k: NextItem['kind']) => KIND_LABEL[k];

/** "What's next for <pet>" by age and life stage. */
export const WHATS_NEXT: Record<string, NextItem[]> = {
  bella: [
    { id: 'b1', when: 'This month', title: 'Rabies visit with your vet', note: 'Your vet set the date in her records. Ask them what to expect.', kind: 'checkup' },
    { id: 'b2', when: 'Next 3 months', title: 'Loose-leash and “Leave it” lessons', note: 'Short sessions suit a growing puppy. Your trainer can adjust the plan.', kind: 'training' },
    { id: 'b3', when: 'Around 12 months', title: 'First birthday', note: 'A passport stamp and a card are waiting.', kind: 'milestone' },
    { id: 'b4', when: 'Around her first birthday', title: 'Ask your vet about her next stage', note: 'They can talk through food, exercise and anything else that changes with age.', kind: 'checkup' },
  ],
  milo: [
    { id: 'm1', when: 'Ask your vet', title: 'Checkup and vaccine review', note: 'Your vet’s records show the due dates. They can talk through the schedule.', kind: 'checkup' },
    { id: 'm2', when: 'Ongoing', title: 'Play and enrichment', note: 'Short play sessions most days. Notice what he enjoys and tell your care team.', kind: 'training' },
    { id: 'm3', when: 'Each year', title: 'Adoption anniversary', note: 'Oct 18. A small passport stamp, only if you like it.', kind: 'milestone' },
  ],
  pepper: [
    { id: 'p1', when: 'Ask your vet', title: 'Senior wellness check', note: 'Your vet knows how often suits Pepper. Message the care team if you would like help booking.', kind: 'checkup' },
    { id: 'p2', when: 'Weekly', title: 'Gentle check-in', note: 'A minute to tell the care team how Pepper is doing. It is not a medical assessment.', kind: 'milestone' },
    { id: 'p3', when: 'Ongoing', title: 'Gentle play and rest', note: 'Short, slow sessions on a soft floor. Ask your trainer for ideas.', kind: 'training' },
  ],
};
export const whatsNextFor = (petId: string): NextItem[] => WHATS_NEXT[petId] ?? [];

export type SeasonalTip = { title: string; body: string; tag: string; /** shows the poison-help contacts under the tip */ poison?: boolean };

/** Poison help for pets. Fill the numbers from each organization's official site; they are placeholders until then. Fees may apply. */
export const POISON_HELP = [
  { name: 'ASPCA Animal Poison Control Center', phone: '[CHECK NUMBER]' },
  { name: 'Pet Poison Helpline', phone: '[CHECK NUMBER]' },
];
export const POISON_HELP_NOTE = 'Fees may apply.';
/** Rotates by month (0 = January). */
export const SEASONAL: SeasonalTip[] = [
  { tag: 'Winter', title: 'Cold snaps', body: 'Short outdoor breaks on very cold days, and wipe paws after walks on treated paths.' },
  { tag: 'Winter', title: 'Dry air', body: 'Heating can dry skin. Fresh water out all day helps everyone.' },
  { tag: 'Spring', title: 'Tick season starts', body: 'Check after walks in long grass and ask your vet which prevention suits your pet.' },
  { tag: 'Spring', title: 'Spring allergies', body: 'Pollen can bother pets too. Log itching in Monitoring and tell your vet.' },
  { tag: 'Summer', title: 'Warm days', body: 'Walk early or late, bring water, and never leave a pet in a parked car.' },
  { tag: 'Summer', title: 'Hot pavement', body: 'If it is too hot for your hand, it is too hot for paws.' },
  { tag: 'Summer', title: 'Fireworks', body: 'Plan a quiet room and check ID tags and microchip details are current.' },
  { tag: 'Summer', title: 'Water safety', body: 'Fresh water after swims, and supervise any time near pools or lakes.' },
  { tag: 'Fall', title: 'Back to routine', body: 'Keep walks and meals steady as days get shorter.' },
  { tag: 'Fall', title: 'Halloween treats', body: 'Chocolate, xylitol (in some sugar-free gum and candy) and grapes or raisins can be dangerous for dogs. Keep the candy bowl and wrappers out of reach. Contact your vet if you are unsure.', poison: true },
  { tag: 'Holiday', title: 'Holiday foods', body: 'Chocolate, xylitol (in some sugar-free gum and candy) and grapes or raisins can be dangerous for dogs. Keep leftovers and treats out of reach. Contact your vet if you are unsure.', poison: true },
  { tag: 'Holiday', title: 'Decorations and guests', body: 'Tinsel, lights and open doors need a second look. Give shy pets a quiet room.' },
];
export const seasonalTip = (month0: number): SeasonalTip => SEASONAL[((month0 % 12) + 12) % 12];
export const DEMO_MONTH0 = TODAY_MONTH - 1; // the real month, 0-based

export type CallLevel = 'emergency' | 'vet' | 'log';
export const WHEN_TO_CALL: { level: CallLevel; title: string; examples: string[]; action: string }[] = [
  { level: 'emergency', title: 'Get emergency help now', examples: ['Trouble breathing or collapse', 'A seizure', 'Suspected poisoning or a swallowed object', 'Heavy bleeding or an injury after an accident'], action: 'Emergency help' },
  { level: 'vet', title: 'Contact your vet soon', examples: ['Vomiting or diarrhea that keeps going', 'Not eating or drinking', 'Limping that does not ease', 'A sudden change in energy or behavior'], action: 'Contact your vet' },
  { level: 'log', title: 'Log it and tell the care team', examples: ['A bit more itching', 'Slightly different appetite for a day', 'A question about food, exercise or routine'], action: 'Message the care team' },
];
export const WHEN_TO_CALL_NOTE = 'These are examples, not a checklist for diagnosing. When you are unsure, call your vet.';
