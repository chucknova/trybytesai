import type { Caption } from '../data/captions';
import type { Story } from '../data/stories';
import { SCENES, type SceneId } from '../stills/scenes';

/** The words of the case study. From the Figma frames, except where a comment says otherwise. */

export const COVER = {
  name: 'One-tap kitchen answers',
  /** The hook. Not in Figma, where the name is the title. The last word is what gets tapped. */
  question: ['Why', 'pick', 'up', 'the', 'phone', 'just', 'to', 'say', 'yes?'],
  /** Not in Figma, which doesn't say what the AI gets stuck on. */
  answer:
    "The AI on the phone can take a normal order. But when an order may be too big or too soon for the kitchen, like 12 lamb platters for Friday at 5, it can't say yes by itself. Today, someone has to take over the call, or call back later. Here, the AI asks the kitchen on a tablet, and one tap gives the customer an answer.",
  by: 'Designed by Temiloluwa',
  portfolio: 'temiloluwauiux.vercel.app',
  note: 'My own concept for Bytes AI, not an official project. The restaurant, callers and prices are made up.',
};

/** One screen for a while. A `tap` presses that button at the end, which leads to the next one. */
export interface Shot {
  scene: SceneId;
  /** In milliseconds. */
  lasts: number;
  tap?: string;
  /** Picks the scene up this far in, when the shot before it showed the same one. */
  from?: number;
  /** Slower than real time, so there is time to read next to a short countdown. */
  pace?: number;
}

/** One moment of a story: what it says, and the screens that show it. */
export interface Step extends Caption {
  shots: Shot[];
}

const shot = (
  scene: SceneId,
  seconds: number,
  options: Pick<Shot, 'tap' | 'from' | 'pace'> = {},
): Shot => ({ scene, lasts: seconds * 1_000, ...options });

/** Says the same as the demo does at that moment, so the words are only written once. */
const step = (scene: SceneId, shots: Shot[], other: Partial<Caption> = {}): Step => ({
  ...SCENES[scene].caption,
  shots,
  ...other,
});

export interface SectionText {
  id: string;
  /** In the menu. Not in Figma. */
  menu: string;
  /** Not in Figma for the basic flows and missed questions, where the name is the title. */
  heading: Caption['heading'];
  body: string;
  story?: Story;
}

export const SECTIONS = {
  why: {
    id: 'why',
    menu: 'Why',
    heading: ["The AI can't answer", 'every question.'],
    body: "Sam calls a restaurant called Cedar Grill, and the AI picks up. It knows the menu, but it can't tell if the kitchen can handle an order this big on Friday.",
  },
  happy: {
    id: 'happy-path',
    menu: 'Happy path',
    heading: ['Sam asks for a big order.', 'The kitchen says yes.'],
    body: 'The simplest version of the story.',
    story: 'call',
  },
  basic: {
    id: 'basic-flows',
    menu: 'Basic flows',
    heading: ['When the answer', "isn't a simple yes."],
    body: "What happens when the kitchen can't do 5 PM, when someone wants to talk to Sam, and when nobody answers the tablet.",
    story: 'call',
  },
  edge: {
    id: 'edge-cases',
    menu: 'Edge cases',
    heading: ['What could go wrong', 'in a real kitchen?'],
    body: 'I put the ones that would happen often, or could hurt someone, first.',
  },
  missed: {
    id: 'missed-questions',
    menu: 'Missed questions',
    heading: ['Nobody tapped,', "but it isn't lost."],
    body: 'When nobody taps in time, the question waits here until someone calls back or answers it.',
    story: 'nobodyTaps',
  },
} satisfies Record<string, SectionText>;

export const HAPPY_PATH: Step[] = [
  step('talking', [shot('talking', 6)]),
  step('question', [shot('question', 5)]),
  step('sending-yes', [
    shot('question', 2, { from: 5_000, tap: 'yes' }),
    shot('sending-yes', 3.4, { pace: 0.58 }),
    shot('telling-yes', 3.6),
  ]),
  step('saved-yes', [shot('saved-yes', 7.5)]),
];

export const BASIC_FLOWS: Step[] = [
  step('options', [shot('question', 2.6, { tap: 'no' }), shot('options', 5.5, { tap: 'later' })]),
  step('sending-530', [shot('sending-530', 3.2, { pace: 0.6 }), shot('telling', 3.2)]),
  step('saved-530', [shot('saved-530', 6)]),
  step('on-call', [shot('question', 2.6, { tap: 'takeCall' }), shot('on-call', 6)]),
  step('missed', [shot('question-10', 3), shot('asking-sam', 2.6), shot('missed', 6)], {
    heading: ['Nobody taps', 'in time.'],
    body: 'The AI offers Sam a text, and his question goes to Missed. The shift lead can call him, or just tap Yes or No.',
  }),
];

export const MISSED_QUESTIONS: Step[] = [
  step('missed-3', [shot('missed-3', 6, { tap: 'seeAll' })]),
  step('missed-list', [shot('missed-list', 6.5, { tap: 'missed-sam-call' })]),
  step('calling-back', [shot('calling-back', 6.5, { tap: 'endCall' })]),
  step('after-call', [shot('after-call', 7)]),
  step('missed-list-yes', [
    shot('missed-list', 2.6, { tap: 'missed-sam-yes' }),
    shot('missed-list-yes', 5.5, { tap: 'missed-nina-no', pace: 0.35 }),
  ]),
  step('missed-list-no', [shot('missed-list-no', 6.5, { tap: 'missed-nina-later' })]),
  step('missed-empty', [shot('missed-empty', 5)]),
];

export interface EdgeCase {
  id: string;
  heading: Caption['heading'];
  /** Why it is ranked where it is. */
  reason: string;
  story: Story;
  problem: string;
  decision: string;
  steps: Step[];
}

export const EDGE_CASE_STORIES: EdgeCase[] = [
  {
    id: 'nobody-taps',
    heading: ['Nobody taps', 'in time'],
    reason: 'It will happen on a busy night',
    story: 'nobodyTaps',
    problem:
      "It's a busy night and nobody sees the question on the tablet. Sam (the customer) is still waiting on the phone, and the longer he waits, the more likely he is to hang up.",
    decision: 'What should the AI offer Sam, and how does the kitchen answer him later?',
    steps: [
      step('question-10', [shot('question-10', 6)]),
      step('extra-time', [shot('asking-sam', 2.6), shot('extra-time', 6)]),
      step('missed', [shot('missed', 7)]),
    ],
  },
  {
    id: 'allergies',
    heading: ['Allergy questions', "the menu can't answer"],
    reason: 'A wrong answer can hurt someone',
    story: 'allergy',
    problem:
      "A caller's daughter is allergic to sesame. She asks if the fries are cooked in the same oil as the falafel. The menu doesn't say, and a wrong answer could make her daughter sick.",
    decision: "What should the AI do when an allergy answer isn't in the menu?",
    steps: [
      step('menu-answers', [shot('menu-answers', 6)]),
      step('allergy-question', [shot('allergy-question', 7, { tap: 'yes' })]),
      step('allergy-confirm', [shot('allergy-confirm', 7)]),
      step('allergy-missed', [shot('allergy-10', 2.6), shot('allergy-missed', 6.5)]),
    ],
  },
  {
    id: 'two-calls',
    heading: ['Two calls', 'at once'],
    reason: 'Two people call in the same rush',
    story: 'twoCalls',
    problem:
      'Sam wants 12 lamb platters. At the same time, Dana calls and wants 8 mixed grills. Someone taps Yes for Sam, but the answer goes to Dana.',
    decision: "How does the kitchen know which caller they're answering?",
    steps: [
      step('two-calls', [shot('two-calls', 6.5, { tap: 'yes' })]),
      step('two-calls-next', [shot('two-calls-next', 6, { pace: 0.33 })]),
      step('two-calls-dana', [shot('two-calls-dana', 7)]),
    ],
  },
  {
    id: 'alerts',
    heading: ['Too many alerts'],
    reason: 'People start to ignore the tablet',
    story: 'alerts',
    problem:
      'The kitchen gets the same small questions every night. After a few hours people stop looking at the tablet, and they miss the ones that matter.',
    decision: 'How can the kitchen get fewer questions without missing the ones that matter?',
    steps: [
      step('suggestion', [shot('suggestion', 7, { tap: 'remember' })]),
      step('not-interrupted', [shot('not-interrupted', 7)]),
    ],
  },
];
