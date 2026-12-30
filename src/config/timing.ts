import type { ValueAnimationTransition } from 'motion/react';
import { isReduced } from '../motion/reduced';

/** Every timing in the prototype, in milliseconds. These are design guesses, meant to be tuned. */
export const TIMING = {
  answerWindow: 20_000, // first timer
  bigTimerAt: 10_000, // time left when the orange panel opens and the chime repeats
  extraWindow: 25_000, // second timer, only if Sam holds
  samDecides: 4_000, // if the viewer doesn't choose for Sam, he holds
  minAfterReturn: 8_000, // time left is raised to this after Undo or No
  remindAgainMin: 10, // one more chime while anything is in Missed
  undoWindow: 3_000,
  lockedFor: 1_000, // the buttons of the next caller's question, so a late tap can't answer it
  beforeNext: 1_600, // from a question going to Missed to the next caller's question
  nextCalledAgo: 9_000, // how long the next caller has been on the phone by then
  joinsAfter: 9_000, // how far into the first call the "Two calls at once" case starts
  usuallyAskedAfter: 18_000, // when a question comes, for cases that start with one
  nobodyTapsFrom: 11_500, // time left where the "Nobody taps in time" case starts

  // The chat
  typingMin: 600, // typing dots before the shortest AI message
  typingMax: 1_100, // and before the longest
  typingPerCharacter: 14,
  aiPause: 900, // before the AI starts typing
  linkPause: 350, // from the message to the link that belongs to it
  callerPause: 1_600, // before the caller answers
  nextQuestionPause: 4_000, // before the caller asks something else
  holdBeforeQuestion: 1_300, // from "One moment." to the question on the tablet

  // Accidental taps
  anyTapGap: 150, // two taps this close together count as one
  sameSpotTapGap: 300, // the same, for a second tap on the same spot
} as const;

/** Every movement. Springs as Motion takes them, durations and delays in seconds. */
const FULL_MOTION = {
  spring: { type: 'spring', stiffness: 420, damping: 34 },
  /** The same spring without the overshoot, for things that sit against an edge. */
  settle: { type: 'spring', stiffness: 420, damping: 41 },

  // Taps
  press: { duration: 0.08 },
  pressScale: 0.97,
  vibrate: 10, // ms
  /** The tapped button growing into the card, and shrinking back on Undo. */
  grow: { type: 'spring', visualDuration: 0.32, bounce: 0.12 },
  othersFade: { duration: 0.1 }, // everything but the tapped button
  contentReturn: { duration: 0.16 }, // the question, after Undo

  // The question arriving
  edge: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
  cardRise: 24, // px
  cardFade: { duration: 0.18 },
  lineRise: 12, // px
  lineStagger: 0.04,
  dim: 0.32, // how dark the board gets
  cardLeave: { duration: 0.2, ease: 'easeIn' },

  // The timer panel
  panel: { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
  refill: 0.5, // the ring, when Sam holds
  labelFade: { duration: 0.2 },

  // Missed
  missedPop: { type: 'spring', stiffness: 420, damping: 22, delay: 0.24 }, // once the question has folded
  numberRoll: { type: 'spring', stiffness: 420, damping: 34 },
  listSlide: { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
  rowsClose: { duration: 0.24, delay: 0.12, ease: [0.4, 0, 0.2, 1] },
  remind: { duration: 0.7, ease: 'easeInOut' },
  remindScale: 1.08,

  // The chat
  bubbleRise: 8, // px
  bubbleFade: { duration: 0.16 },
  statusFade: { duration: 0.16 },
  orderRise: 28, // px, the order on this call
  orderTick: { type: 'spring', stiffness: 420, damping: 20 },
  captionFade: { duration: 0.2 },

  // The bars
  countUp: { duration: 0.4, ease: 'easeOut' },
  drawCheck: { duration: 0.28, delay: 0.12, ease: 'easeOut' },
} as const;

type Motion = {
  readonly [Name in keyof typeof FULL_MOTION]: (typeof FULL_MOTION)[Name] extends number
    ? number
    : ValueAnimationTransition<number>;
};

/** For people who ask their device for less movement: nothing moves, and changes fade instead. */
const REDUCED_FADE = { duration: 0.12 };
const STILL: Partial<Motion> = {
  pressScale: 1,
  cardRise: 0,
  lineRise: 0,
  lineStagger: 0,
  bubbleRise: 0,
  orderRise: 0,
  remindScale: 1,
  refill: 0,
};

/** The same movements, with every one of them a short fade. */
const reduced = (motion: Motion) =>
  Object.fromEntries(
    Object.entries(motion).map(([name, value]) => [
      name,
      typeof value === 'number' ? value : name === 'remind' ? value : REDUCED_FADE,
    ]),
  ) as Motion;

export const MOTION: Motion = isReduced ? { ...reduced(FULL_MOTION), ...STILL } : FULL_MOTION;

/** The case study's first screen: the question, a tap on "yes", and the tablet that comes out of it. */
export const OPENING = {
  fontWait: 400, // ms, the longest wait for the font. The page is already orange by then.
  wordRise: { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  wordStagger: 45,
  tapAt: 560,
  tap: { duration: 200, easing: 'ease-out' },
  growAt: 680,
  grow: { duration: 620, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  restAt: 900, // everything else fades in
  rest: { duration: 320, easing: 'ease-out' },
  reduced: { duration: 120, easing: 'linear' },
} as const;

/** Every sound. Times in seconds, pitches in Hz, volumes from 0 to 1. */
export const SOUND = {
  chimeNotes: [880, 1175],
  chimeGap: 0.16,
  chimeLength: 0.9, // how long each note takes to fade
  chimeVolume: 0.16,

  savedFrom: 587,
  savedTo: 880,
  savedLength: 0.7,
  savedVolume: 0.13,
} as const;

/** The fingertip in the case study. The next screen comes while it lifts off. */
export const TAP = {
  length: 1_150,
  /** From the start of the tap to the next screen. */
  answersAfter: 1_050,
  /** On the first screen, a finger shows where to tap until someone does. */
  hintAfter: 2_600,
  hintEvery: 5_200,
  hints: 3,
} as const;

/** The parts of the case study, the first time they are scrolled to. */
export const REVEAL = {
  rise: 28, // px
  transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  stagger: 0.09,
} as const;
