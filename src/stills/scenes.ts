import { TIMING } from '../config/timing';
import { MISSED_LATER, type AnswerId, type CallerId } from '../data/callers';
import {
  calledBack,
  CHAT,
  endingOf,
  handOver,
  kitchenNote,
  LEO_ANSWERED_BY_AI,
  OPENINGS,
  stillBusy,
  type ChatMessage,
} from '../data/chats';
import {
  AFTER_CLOSING_TIME,
  ALLERGY_MISSED_TIME,
  ALLERGY_TIME,
  MISSED_TIME,
  OPENING_TIME,
  SKIP_TO_TIME,
} from '../data/tickets';
import {
  INITIAL,
  type Call,
  type CallState,
  type Line,
  type MissedQuestion,
  type Wait,
} from '../flow/call';
import { sceneOf, type Scene } from '../scene';

/**
 * Every state as a still. The clock is frozen at 0. The times are the ones in the Figma frames, except
 * a few in Sam's call that are later, so its timer never goes back when the case study plays them.
 */

const SEC = 1_000;

const line = (
  call: Call,
  messages: ChatMessage[],
  callTime: number,
  { hasEnded = false, typing = false } = {},
): Line => ({
  call,
  messages,
  typing,
  queue: [],
  timer: { startedAt: -callTime * SEC, stoppedAt: hasEnded ? 0 : undefined },
});

const ENDED = { hasEnded: true };

const still = (state: Partial<CallState>): Scene => {
  const [first] = Object.keys(state.lines ?? {}) as CallerId[];
  return sceneOf({
    ...INITIAL,
    story: 'call',
    chat: first ?? null,
    kitchen: { time: OPENING_TIME, at: 0 },
    ...state,
  });
};

const waiting = (wait: Wait): Call => ({ name: 'waiting', wait });
const first = (seconds: number): Call =>
  waiting({
    stage: 'first',
    deadline: seconds * SEC,
    bigTimer: seconds * SEC <= TIMING.bigTimerAt,
  });
const EXTRA: Wait = { stage: 'extra', deadline: TIMING.extraWindow - 600 };
const ASKING: Wait = { stage: 'asking', decidesAt: 0 };

const UNDO_UNTIL = 2 * SEC;
const question = (caller: CallerId) => ({ name: 'question', caller, lockedUntil: 0 }) as const;
const options = (caller: CallerId) => ({ name: 'options', caller }) as const;

/* Sam's call */

const { sam: OPENING } = OPENINGS;
const ASKED = [...OPENING, CHAT.askToHold];
const HELD = [...ASKED, CHAT.holds, ...stillBusy('sam')];

const onHold = (seconds: number, left: number, card: CallState['card'] = question('sam')) =>
  still({ lines: { sam: line(first(left), OPENING, seconds) }, card });

const sending = (answer: AnswerId, seconds: number) =>
  still({
    lines: {
      sam: line(first(8), [...OPENING, kitchenNote('sam', answer)], seconds, { typing: true }),
    },
    card: { name: 'sending', caller: 'sam', answer, told: 'onCall', undoUntil: UNDO_UNTIL },
  });

const saved = (answer: AnswerId, seconds: number) =>
  still({
    lines: {
      sam: line(
        { name: 'answered', answer, told: 'onCall' },
        [...OPENING, kitchenNote('sam', answer), ...endingOf('sam', answer, 'onCall')],
        seconds,
        ENDED,
      ),
    },
  });

/* Missed */

const SAM: MissedQuestion = { caller: 'sam', at: MISSED_TIME };
const [NINA, BEN] = MISSED_LATER;
const EVERYONE: CallerId[] = ['sam', 'nina', 'ben'];

const missedLine = (messages: ChatMessage[]) => line({ name: 'missed' }, messages, 72, ENDED);
const SAM_LINE = missedLine(HELD);
const LINES = {
  sam: SAM_LINE,
  nina: missedLine(OPENINGS.nina),
  ben: missedLine(OPENINGS.ben),
};

const missed = (state: Partial<CallState> = {}) =>
  still({
    lines: { sam: SAM_LINE },
    missed: [SAM],
    wereMissed: ['sam'],
    kitchen: { time: MISSED_TIME, at: 0 },
    ...state,
  });

const later = (state: Partial<CallState> = {}, minutes = 0) =>
  missed({
    lines: LINES,
    missed: [SAM, ...MISSED_LATER],
    wereMissed: EVERYONE,
    hasSkipped: true,
    kitchen: { time: SKIP_TO_TIME + minutes, at: 0 },
    ...state,
  });

const texted = (id: CallerId, answer: AnswerId, state: Partial<CallState>, minutes: number) =>
  later(
    {
      lines: {
        ...LINES,
        [id]: line(
          { name: 'answered', answer, told: 'byText' },
          [
            ...(id === 'sam' ? HELD : OPENINGS[id]),
            kitchenNote(id, answer),
            ...endingOf(id, answer, 'byText'),
          ],
          72,
          ENDED,
        ),
      },
      chat: id,
      ...state,
    },
    minutes,
  );

const calledSam = (name: 'onCall' | 'afterCall' | 'change', seconds: number) => {
  const { timer, ...called } = line(
    { name: 'missed' },
    [...HELD, calledBack('sam')],
    seconds,
    name === 'onCall' ? {} : ENDED,
  );
  return missed({
    lines: { sam: { ...called, timer } },
    card: { name, caller: 'sam', timer, calledBack: true },
  });
};

/* The edge cases */

const { maya: MAYA_ASKS, dana: DANA_ASKS } = OPENINGS;
const maya = (state: Partial<CallState>, time = ALLERGY_TIME) =>
  still({ story: 'allergy', kitchen: { time, at: 0 }, ...state });
const DANA_NEXT = line({ name: 'next' }, DANA_ASKS, 14);
const SAM_TOLD = line(
  { name: 'telling', answer: 'yes', told: 'onCall' },
  [...OPENING, kitchenNote('sam', 'yes')],
  30,
);

export const SCENES = {
  idle: sceneOf(INITIAL),
  talking: still({ lines: { sam: line({ name: 'talking' }, OPENING.slice(0, 2), 14) } }),
  question: onHold(22, 16),
  'question-10': onHold(28, 10),
  'asking-sam': still({ lines: { sam: line(waiting(ASKING), ASKED, 39) }, card: question('sam') }),
  'extra-time': still({
    lines: { sam: line(waiting(EXTRA), [...ASKED, CHAT.holds], 44) },
    card: question('sam'),
  }),
  options: onHold(29, 9, options('sam')),
  'options-asking': still({
    lines: { sam: line(waiting(ASKING), ASKED, 39) },
    card: options('sam'),
  }),
  'sending-yes': sending('yes', 29),
  'sending-530': sending('later', 36),
  'sending-600': sending('evenLater', 31),
  'sending-8': sending('fewer', 31),
  'sending-no': sending('cannot', 31),
  'telling-yes': still({
    lines: {
      sam: line(
        { name: 'telling', answer: 'yes', told: 'onCall' },
        [...OPENING, kitchenNote('sam', 'yes'), endingOf('sam', 'yes', 'onCall')[0]],
        33,
      ),
    },
  }),
  telling: still({
    lines: {
      sam: line(
        { name: 'telling', answer: 'later', told: 'onCall' },
        [...OPENING, kitchenNote('sam', 'later'), endingOf('sam', 'later', 'onCall')[0]],
        40,
      ),
    },
  }),
  'saved-yes': saved('yes', 41),
  'saved-530': saved('later', 52),
  'saved-600': saved('evenLater', 52),
  'saved-8': saved('fewer', 52),
  'no-order': saved('cannot', 52),
  'on-call': still({
    lines: { sam: line({ name: 'onCall' }, [...OPENING, ...handOver('sam')], 32) },
    card: { name: 'onCall', caller: 'sam', timer: { startedAt: -32 * SEC }, calledBack: false },
  }),
  called: still({
    lines: { sam: line({ name: 'called' }, [...OPENING, ...handOver('sam')], 64, ENDED) },
  }),

  missed: missed(),
  'missed-options': missed({ card: options('sam') }),
  'texting-yes': missed({
    lines: { sam: missedLine([...HELD, kitchenNote('sam', 'yes')]) },
    card: {
      name: 'sending',
      caller: 'sam',
      answer: 'yes',
      told: 'byText',
      undoUntil: UNDO_UNTIL,
    },
  }),
  'calling-back': calledSam('onCall', 32),
  'after-call': calledSam('afterCall', 130),
  'after-call-change': calledSam('change', 130),
  'missed-3': later(),
  'missed-list': later({ page: 'missed' }),
  'missed-list-yes': later({
    page: 'missed',
    lines: {
      ...LINES,
      sam: { ...missedLine([...HELD, kitchenNote('sam', 'yes')]), typing: true },
    },
    missed: [
      { ...SAM, reply: { name: 'sending', answer: 'yes', undoUntil: UNDO_UNTIL } },
      NINA,
      BEN,
    ],
  }),
  'missed-list-no': later(
    { page: 'missed', chat: 'nina', missed: [{ ...NINA, reply: { name: 'options' } }, BEN] },
    1,
  ),
  'missed-empty': texted('nina', 'later', { page: 'missed', missed: [] }, 3),
  'texted-yes': texted('sam', 'yes', { missed: [] }, 1),
  'texted-530': texted('sam', 'later', { missed: [] }, 1),

  'menu-answers': maya({ lines: { maya: line({ name: 'talking' }, MAYA_ASKS.slice(0, 2), 19) } }),
  'allergy-question': maya({
    lines: { maya: line(first(16), MAYA_ASKS, 41) },
    card: question('maya'),
  }),
  'allergy-10': maya({
    lines: { maya: line(first(10), MAYA_ASKS, 47) },
    card: question('maya'),
  }),
  'allergy-confirm': maya({
    lines: { maya: line(first(9), [...MAYA_ASKS, CHAT.toBeConfirmed], 48) },
    card: { name: 'confirm', caller: 'maya', answer: 'yes' },
  }),
  'allergy-confirm-no': maya({
    lines: { maya: line(first(9), [...MAYA_ASKS, CHAT.toBeConfirmed], 48) },
    card: { name: 'confirm', caller: 'maya', answer: 'no' },
  }),
  'allergy-on-call': maya({
    lines: { maya: line({ name: 'onCall' }, [...MAYA_ASKS, ...handOver('maya')], 52) },
    card: { name: 'onCall', caller: 'maya', timer: { startedAt: -52 * SEC }, calledBack: false },
  }),
  'allergy-missed': maya(
    {
      lines: { maya: line({ name: 'missed' }, [...MAYA_ASKS, ...stillBusy('maya')], 72, ENDED) },
      missed: [{ caller: 'maya', at: ALLERGY_MISSED_TIME }],
      wereMissed: ['maya'],
    },
    ALLERGY_MISSED_TIME,
  ),

  'two-calls': still({
    story: 'twoCalls',
    lines: { sam: line(first(16), OPENING, 22), dana: DANA_NEXT },
    card: question('sam'),
  }),
  'two-calls-next': still({
    story: 'twoCalls',
    lines: { sam: line(first(12), OPENING, 26), dana: DANA_NEXT },
    chat: 'dana',
    card: { name: 'sending', caller: 'sam', answer: 'yes', told: 'onCall', undoUntil: UNDO_UNTIL },
  }),
  'two-calls-dana': still({
    story: 'twoCalls',
    lines: { dana: line(first(20), [...DANA_ASKS, CHAT.yourTurn], 18), sam: SAM_TOLD },
    card: { ...question('dana'), lockedUntil: 0.5 * SEC },
  }),

  suggestion: still({
    story: 'alerts',
    card: { name: 'suggestion' },
    kitchen: { time: AFTER_CLOSING_TIME, at: 0 },
  }),
  'not-interrupted': still({
    story: 'alerts',
    isRemembered: true,
    lines: { leo: line({ name: 'talking' }, LEO_ANSWERED_BY_AI.slice(0, 3), 21) },
  }),
  'asked-again': still({
    story: 'alerts',
    lines: { leo: line(first(16), OPENINGS.leo, 12) },
    card: question('leo'),
  }),
} satisfies Record<string, Scene>;

export type SceneId = keyof typeof SCENES;
export const SCENE_IDS = Object.keys(SCENES) as SceneId[];
