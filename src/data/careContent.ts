import { shiftText } from './today';
import type { SignalId } from '../components/lesson/Signals';
import type { Pet } from './types';
import { colors } from '../theme';
import { SERVICE_COLORS } from '../theme/serviceColors';

/** Demonstration learning content. Medical guidance is reviewed by independent licensed veterinarians before launch. */

export type LessonState = 'done' | 'now' | 'next' | 'locked' | 'goal';
export type CareLesson = { title: string; meta: string; state: LessonState; slug: string };
export type CarePath = { id: string; label: string; lessons: CareLesson[] };

const L = (title: string, meta: string, state: LessonState, slug: string): CareLesson => ({ title, meta, state, slug });

export const CARE_PATHS: CarePath[] = [
  {
    id: 'puppy',
    label: 'New puppy basics',
    lessons: [
      L('Name response', '4 min · stamp earned', 'done', 'name-response'),
      L('House training', shiftText('5 min · done Nov 22'), 'done', 'house-training'),
      L('Teach “Sit”', '3 min · in progress', 'now', 'sit'),
      L('Crate comfort', '4 min', 'next', 'crate-comfort'),
      L('First leash walks', '5 min', 'locked', 'first-leash-walks'),
      L('Leave it', '4 min', 'locked', 'leave-it'),
      L('Gentle handling', '4 min', 'locked', 'gentle-handling'),
      L('Puppy graduate', 'Path stamp + certificate', 'goal', 'puppy-graduate'),
    ],
  },
  {
    id: 'manners',
    label: 'Everyday manners',
    lessons: [
      L('Stay', '4 min', 'next', 'stay'),
      L('Come when called', '5 min', 'locked', 'come'),
      L('Loose-leash walking', '6 min', 'locked', 'loose-leash'),
      L('Polite greetings', '4 min', 'locked', 'polite-greetings'),
      L('Manners star', 'Path stamp', 'goal', 'manners-star'),
    ],
  },
  {
    id: 'body',
    label: 'Reading body language',
    lessons: [
      L('Calm or stressed?', 'Interactive · 4 min', 'now', 'body-language'),
      L('Play styles', '3 min', 'next', 'play-styles'),
      L('Signs to call the vet', '3 min · to be reviewed by a licensed vet', 'locked', 'signs-vet'),
      L('Pet whisperer', 'Path stamp', 'goal', 'pet-whisperer'),
    ],
  },
  {
    id: 'home',
    label: 'Home care how-tos',
    lessons: [
      L('Brushing', '3 min', 'done', 'brushing'),
      L('Nail care without stress', '5 min', 'now', 'nail-care'),
      L('Teeth cleaning', '4 min', 'next', 'teeth'),
      L('Bath time at home', '5 min', 'locked', 'bath'),
      L('Home care pro', 'Path stamp', 'goal', 'home-care-pro'),
    ],
  },
];

/** Senior comfort path for Ruth Lee's household (Pepper, senior beagle). */
export const SENIOR_PATHS: CarePath[] = [
  {
    id: 'senior',
    label: 'Senior comfort',
    lessons: [
      L('Comfortable resting spots', shiftText('4 min · done Nov 24'), 'done', 'resting-spots'),
      L('Gentle play for older legs', '4 min · in progress', 'now', 'gentle-play'),
      L('Easy warm-up stretches', '4 min', 'next', 'warm-ups'),
      L('Gentle handling and grooming', '5 min', 'locked', 'gentle-handling'),
      L('Comfort pro', 'Path stamp', 'goal', 'comfort-pro'),
    ],
  },
  CARE_PATHS[2],
  CARE_PATHS[3],
];

export type LessonStep = { title: string; body: string; comfort: string; caption: string };
export type QuizQuestion = { text: string; options: [string, string]; right: 0 | 1; why: string };
export type LessonContent = {
  slug: string;
  petName: string;
  pathLabel: string;
  lessonNo: number;
  lessonTotal: number;
  steps: LessonStep[];
  quiz: QuizQuestion[];
  tips: { q: string; a: string }[];
  stampName: string;
  goalReps: number;
  /** pet photo for the lesson; defaults to Bella */
  petImage?: Pet['image'];
  /** what one rep is called, e.g. "good sit" */
  repNoun?: string;
  /** when to hold the button, e.g. "when she sits" */
  holdCue?: string;
  /** owner shown on the finish screen */
  ownerName?: string;
  /** optional "tap the right hand signal" game: three pictures, one right */
  signal?: { text: string; options: [SignalId, SignalId, SignalId]; right: 0 | 1 | 2 };
};

export const LESSONS: Record<string, LessonContent> = {
  sit: {
    slug: 'sit',
    petName: 'Bella',
    pathLabel: 'New puppy basics',
    lessonNo: 3,
    lessonTotal: 8,
    goalReps: 5,
    stampName: 'SIT STAR',
    signal: { text: 'Which means Sit?', options: ['stay', 'sit', 'down'], right: 1 },
    steps: [
      { title: 'Hold a treat at her nose', body: 'Let Bella sniff a small treat held right at nose level. Stay standing and relaxed.', comfort: 'Use tiny, soft treats so she can eat quickly and stay focused.', caption: 'Treat right at her nose' },
      { title: 'Move it slowly up and back', body: 'Raise the treat slowly over her head. As her nose follows it up, her bottom naturally lowers.', comfort: 'Too fast and she’ll jump. Slow is the secret, and you can’t do it wrong.', caption: 'Slowly up and back' },
      { title: 'Reward the moment she sits', body: 'The instant her bottom touches the floor, say “Yes!” and give the treat. Timing matters more than the word.', comfort: 'Missed the moment? No problem. Simply try again; every repetition counts.', caption: '' },
      { title: 'Keep sessions short and happy', body: 'Practice for two minutes, three times a day. Stop while she’s still keen.', comfort: 'Ending on a success builds her confidence, and yours.', caption: '' },
    ],
    quiz: [
      { text: 'Bella jumps up instead of sitting. What helps?', options: ['Say “Sit” louder', 'Hold the treat lower and move slower'], right: 1, why: 'A low, slow treat keeps her paws down so her bottom lowers instead.' },
      { text: 'When should the treat arrive?', options: ['The instant her bottom touches the floor', 'A few seconds later, once she’s calm'], right: 0, why: 'Instant rewards tell her exactly which action earned the treat.' },
    ],
    tips: [
      { q: 'She jumps up instead', a: 'Hold the treat lower and closer to her nose, and move it more slowly.' },
      { q: 'She backs away', a: 'Practice with her back near a wall or in a corner so she can’t step back.' },
      { q: 'She loses interest', a: 'Try a tastier treat, or stop and try again after a nap.' },
    ],
  },
};

LESSONS['gentle-play'] = {
  slug: 'gentle-play',
  petName: 'Pepper',
  petImage: 'pepper',
  pathLabel: 'Senior comfort',
  lessonNo: 2,
  lessonTotal: 5,
  goalReps: 3,
  stampName: 'GENTLE PLAY',
  repNoun: 'gentle play moment',
  holdCue: 'after each gentle play moment',
  ownerName: 'Ruth',
  steps: [
    { title: 'Pick a soft, flat spot', body: 'Choose a rug or carpet away from stairs, so Pepper’s paws have good grip.', comfort: 'A non-slip mat makes older joints feel safer.', caption: 'Soft, flat and non-slip' },
    { title: 'Offer a slow, low toy', body: 'Hold a soft toy low and move it slowly side to side. Let Pepper choose whether to follow.', comfort: 'No jumping and no chasing: older legs prefer slow and steady.', caption: 'Low and slow, her pace' },
    { title: 'Reward calm interest', body: 'The moment Pepper shows interest, say “Yes!” and give a small treat. Keep it quiet and kind.', comfort: 'Not interested today? That’s fine. Sitting together counts too.', caption: '' },
    { title: 'Keep it short and gentle', body: 'Play for a few minutes, then rest. Stop while Pepper is still comfortable.', comfort: 'Little and often is better than long sessions.', caption: '' },
  ],
  quiz: [
    { text: 'Pepper seems stiff after a short play. What helps?', options: ['Play longer to loosen her up', 'Stop, let her rest and try a shorter session later'], right: 1, why: 'Rest and shorter sessions keep older joints comfortable.' },
    { text: 'Which toy movement suits an older dog?', options: ['Fast throws and jumps', 'Slow, low movements at her pace'], right: 1, why: 'Slow, low play protects joints and keeps it enjoyable.' },
  ],
  tips: [
    { q: 'She isn’t interested', a: 'Try a softer toy or a favorite treat, or simply sit together and try again later.' },
    { q: 'She seems stiff afterwards', a: 'End play sooner next time. If stiffness continues, mention it at her wellness check-in.' },
    { q: 'She slips on the floor', a: 'Play on a rug or non-slip mat instead of a smooth floor.' },
  ],
};

export type BodyPartKey = 'ears' | 'eyes' | 'whiskers' | 'paws' | 'tail';
export type BodyPart = { key: BodyPartKey; name: string; x: number; y: number; calm: [string, string]; stress: [string, string] };
/** x/y are positions in a 390×300 photo frame (converted to percentages when drawn). */
export const BODY_PARTS: BodyPart[] = [
  { key: 'ears', name: 'Ears', x: 163, y: 32, calm: ['Upright and facing forward', 'Relaxed ears point up and a little forward. Milo is alert and comfortable.'], stress: ['Flattened sideways or back', '“Airplane ears” can be a sign of worry or irritation. Give space and speak softly.'] },
  { key: 'eyes', name: 'Eyes', x: 119, y: 88, calm: ['Soft gaze and slow blinks', 'A slow blink is a sign of trust. Try slowly blinking back.'], stress: ['Wide pupils, hard stare', 'Big pupils in bright light can be a sign of fear or overexcitement.'] },
  { key: 'whiskers', name: 'Whiskers', x: 189, y: 126, calm: ['Loose and out to the sides', 'Relaxed whiskers sit naturally away from the face.'], stress: ['Pulled back flat', 'Whiskers pressed against the cheeks can be a sign of fear.'] },
  { key: 'paws', name: 'Posture', x: 78, y: 256, calm: ['The “loaf”: paws tucked in', 'Tucked paws can mean Milo feels relaxed.'], stress: ['Crouched, weight shifted back', 'A low crouch can mean a cat wants to move away. Don’t reach in; let them come to you.'] },
  { key: 'tail', name: 'Body & tail', x: 262, y: 194, calm: ['Soft body, tail loose or wrapped', 'A loose, still body can be a sign of a content cat.'], stress: ['Tail thrashing or tucked, fur puffed', 'A lashing tail can mean irritation is building. Pause the petting.'] },
];

export type SwipeQuizCard = { image: Pet['image']; who: string; text: string; answer: 'calm' | 'stress'; why: string };
export const BODY_QUIZ: SwipeQuizCard[] = [
  { image: 'milo', who: 'Cat', text: 'Ears forward, slow blinks at you, paws tucked under.', answer: 'calm', why: 'Slow blinks and a tucked “loaf” are classic signs of a relaxed, trusting cat.' },
  { image: 'pepper', who: 'Dog', text: 'Lip licking, yawning, and the whites of the eyes showing.', answer: 'stress', why: 'Licking, yawning and “whale eye” are early stress signals in dogs.' },
  { image: 'bella', who: 'Dog', text: 'Loose, wiggly body and a soft, open mouth.', answer: 'calm', why: 'A wiggly body and soft mouth usually mean a happy, relaxed dog.' },
  { image: 'rosie', who: 'Dog', text: 'Tail tucked, body low, ears pinned back.', answer: 'stress', why: 'A tucked tail and lowered body mean a dog feels unsure or afraid. Give space.' },
];

export type StampDef = { id: string; title: string; date: string; hint: string; earned: boolean; color?: string; rot?: number; how: string };
export const PASSPORT_STAMPS: StampDef[] = [
  { id: 'hello', title: 'Hello Bella', date: shiftText('Oct 18'), hint: 'Joined', earned: true, color: colors.charcoal, rot: -6, how: 'Earned when Bella joined PawKeep.' },
  { id: 'groom', title: 'First groom', date: shiftText('Nov 20'), hint: 'Groom day', earned: true, color: SERVICE_COLORS.groom.ink, rot: 5, how: 'Earned after Bella’s first at-home grooming visit.' },
  { id: 'name', title: 'Name pro', date: shiftText('Nov 25'), hint: 'Lesson', earned: true, color: SERVICE_COLORS.train.ink, rot: -3, how: 'Earned by finishing the Name response lesson.' },
  { id: 'vet', title: 'Vet check', date: shiftText('Nov 2'), hint: 'Wellness', earned: true, color: SERVICE_COLORS.vet.ink, rot: 7, how: 'Earned after the home wellness exam with an independent licensed veterinarian.' },
  { id: 'sit', title: 'Sit star', date: 'Lesson 3', hint: 'Today’s lesson', earned: false, how: 'Finish the Teach “Sit” lesson and one practice session.' },
  { id: 'bday', title: 'Birthday', date: 'Feb 2027', hint: 'Bella turns 1', earned: false, how: 'A special stamp and card on Bella’s first birthday.' },
];

export const RECAP = {
  petName: 'Bella',
  month: 'November',
  visits: 9,
  visitBreakdown: '4 yard visits, 2 grooms, 2 training sessions and 1 home vet check. Every one with a photo report.',
  minutes: 41,
  lessons: 6,
  topSkill: 'answering to her name',
  newStamps: [
    { label: ['FIRST', 'GROOM'], color: SERVICE_COLORS.groom.ink, rot: -8 },
    { label: ['NAME', 'PRO'], color: SERVICE_COLORS.train.ink, rot: 6 },
    { label: ['VET', 'CHECK'], color: SERVICE_COLORS.vet.ink, rot: -4 },
  ],
  next: 'Next up: the “Sit Star” stamp.',
};

export type RecapType = typeof RECAP;

/** Milo (a cat): a small passport. Stamps are for real milestones only. */
export const PASSPORT_STAMPS_MILO: StampDef[] = [
  { id: 'hello', title: 'Hello Milo', date: shiftText('Oct 18'), hint: 'Joined', earned: true, color: colors.charcoal, rot: -6, how: 'Earned when Milo joined PawKeep.' },
  { id: 'litter', title: 'First litter care', date: shiftText('Nov 24'), hint: 'Litter day', earned: true, color: SERVICE_COLORS.litter.ink, rot: 5, how: 'Earned after Milo’s first litter care visit.' },
  { id: 'vet', title: 'Vet check', date: 'Not yet', hint: 'Wellness', earned: false, how: 'Earned after a home wellness exam with an independent licensed veterinarian.' },
];

/** Juno (Sam Carter's new puppy): only the joining stamp is earned, so the passport starts honest and almost empty. */
export const PASSPORT_STAMPS_CARTER: StampDef[] = [
  { id: 'hello', title: 'Hello Juno', date: shiftText('Nov 24'), hint: 'Joined', earned: true, color: colors.charcoal, rot: -6, how: 'Earned when Juno joined PawKeep.' },
  { id: 'report', title: 'First report', date: 'Not yet', hint: 'First visit', earned: false, how: 'Earned when you open the photo report from Juno’s first visit.' },
  { id: 'name', title: 'Name pro', date: 'Not yet', hint: 'Lesson', earned: false, how: 'Earned by finishing the Name response lesson.' },
  { id: 'vet', title: 'Vet check', date: 'Not yet', hint: 'Wellness', earned: false, how: 'Earned after a home wellness exam with an independent licensed veterinarian.' },
];
export const RECAP_CARTER: typeof RECAP = {
  petName: 'Juno',
  month: 'Welcome',
  visits: 0,
  visitBreakdown: 'No visits yet. Your first one is being scheduled.',
  minutes: 0,
  lessons: 0,
  topSkill: 'getting started',
  newStamps: [{ label: ['HELLO', 'JUNO'], color: colors.charcoal, rot: -8 }],
  next: 'Next up: set up a routine, add vet records and try a lesson.',
};

export const PASSPORT_STAMPS_LEE: StampDef[] = [
  { id: 'hello', title: 'Hello Pepper', date: shiftText('Mar 2'), hint: 'Joined', earned: true, color: colors.charcoal, rot: -6, how: 'Earned when Pepper joined PawKeep.' },
  { id: 'groom', title: 'Gentle groom', date: shiftText('Nov 18'), hint: 'Groom day', earned: true, color: SERVICE_COLORS.groom.ink, rot: 5, how: 'Earned after Pepper’s first gentler grooming visit.' },
  { id: 'rest', title: 'Cozy spot', date: shiftText('Nov 24'), hint: 'Lesson', earned: true, color: SERVICE_COLORS.train.ink, rot: -3, how: 'Earned by finishing the Comfortable resting spots lesson.' },
  { id: 'vet', title: 'Vet check', date: shiftText('Jun 9'), hint: 'Wellness', earned: true, color: SERVICE_COLORS.vet.ink, rot: 7, how: 'Earned after the home wellness exam with an independent licensed veterinarian.' },
  { id: 'play', title: 'Gentle play', date: 'Lesson 2', hint: 'Today’s lesson', earned: false, how: 'Finish the Gentle play for older legs lesson and one practice session.' },
];

export const RECAP_LEE: typeof RECAP = {
  petName: 'Pepper',
  month: 'November',
  visits: 5,
  visitBreakdown: '3 yard visits, 1 gentler groom and 1 home check-in. Every one with a photo report.',
  minutes: 22,
  lessons: 2,
  topSkill: 'finding comfortable resting spots',
  newStamps: [
    { label: ['GENTLE', 'GROOM'], color: SERVICE_COLORS.groom.ink, rot: -8 },
    { label: ['COZY', 'SPOT'], color: SERVICE_COLORS.train.ink, rot: 6 },
  ],
  next: 'Next up: “Gentle play” and Pepper’s wellness check-in.',
};
