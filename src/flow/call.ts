import { callTime, kitchenTime, type CallTimer, type KitchenClock } from '../clock/timers';
import { TIMING } from '../config/timing';
import {
  CALLERS,
  MISSED_LATER,
  OFFERS,
  type AnswerId,
  type CallerId,
  type Missed,
} from '../data/callers';
import {
  calledBack,
  CHAT,
  endingOf,
  handOver,
  kitchenConfirmed,
  kitchenNote,
  kitchenSaved,
  LEO_ANSWERED_BY_AI,
  OPENINGS,
  stillBusy,
  type ChatMessage,
  type Told,
} from '../data/chats';
import type { Story } from '../data/stories';
import {
  AFTER_CLOSING_TIME,
  ALLERGY_MISSED_TIME,
  ALLERGY_TIME,
  MISSED_TIME,
  OPENING_TIME,
  SKIP_TO_TIME,
} from '../data/tickets';
import type { ClockTime } from '../lib/time';

/** The whole flow. Pure: every change is an action plus the moment it happened. */

/** How long a caller has been on hold. They are only asked to keep holding once. */
export type Wait =
  | { stage: 'first'; deadline: number; bigTimer: boolean }
  | { stage: 'asking'; decidesAt: number } // Infinity until the AI has asked them
  | { stage: 'extra'; deadline: number };

/** Where a caller's call has got to. */
export type Call =
  | { name: 'talking' }
  | { name: 'next' } // on hold until the kitchen is done with someone else
  | { name: 'waiting'; wait: Wait }
  | { name: 'onCall' }
  | { name: 'missed' }
  | { name: 'telling'; answer: AnswerId; told: Told } // the AI is passing the answer on
  | { name: 'answered'; answer: AnswerId; told: Told }
  | { name: 'called' }; // the kitchen spoke to them, and there is nothing to save

/** One caller's phone call, and the chat that goes with it. */
export interface Line {
  call: Call;
  messages: ChatMessage[];
  typing: boolean;
  /** What the chat still has to play, in order. */
  queue: Step[];
  timer: CallTimer;
}

/** A call the kitchen made or took itself. */
interface KitchenCall {
  timer: CallTimer;
  calledBack: boolean;
}

/** What covers the board, if anything. */
export type Card =
  | { name: 'question'; caller: CallerId; lockedUntil: number }
  | { name: 'options'; caller: CallerId }
  | { name: 'confirm'; caller: CallerId; answer: 'yes' | 'no' }
  | {
      name: 'sending';
      caller: CallerId;
      /** Null when a call ended without an order. */
      answer: AnswerId | null;
      told: Told;
      undoUntil: number;
      /** What Undo goes back to, when the kitchen has just talked to them. */
      after?: KitchenCall;
    }
  | ({ name: 'onCall' | 'afterCall' | 'change'; caller: CallerId } & KitchenCall)
  | { name: 'suggestion' };

/** What is going on inside a row of the Missed list. */
export type Reply = { name: 'options' } | { name: 'sending'; answer: AnswerId; undoUntil: number };

export interface MissedQuestion extends Missed {
  reply?: Reply;
}

type Next = 'ask' | 'decide' | 'finish' | 'hangUp';
type Step = { at: number } & (
  { kind: 'type' } | { kind: 'say'; message: ChatMessage } | { kind: 'then'; next: Next }
);

export interface CallState {
  /** Null until the viewer starts something. */
  story: Story | null;
  lines: Partial<Record<CallerId, Line>>;
  /** Whose chat is beside the tablet. */
  chat: CallerId | null;
  card: Card | null;
  page: 'board' | 'missed';
  /** Everyone still waiting for an answer, oldest first. */
  missed: MissedQuestion[];
  /** Everyone who has been in Missed, for when the list is empty again. */
  wereMissed: CallerId[];
  /** How many times the tablet has chimed about them, and when it will next. */
  reminders: number;
  remindAt: number;
  hasSkipped: boolean;
  /** When the next caller's question comes up, now that the tablet is free. */
  nextAt: number;
  /** The owner let the AI answer this one by itself. */
  isRemembered: boolean;
  kitchen: KitchenClock;
  /** How far into the call the question came, so "Try another answer" can return there. */
  askedAfter: number;
}

export type Action =
  | { type: 'start'; story?: Story }
  | { type: 'answer'; caller: CallerId; answer: AnswerId }
  | { type: 'no'; caller: CallerId }
  | { type: 'call'; caller: CallerId } // take the call, or call back
  | { type: 'textLater'; caller: CallerId }
  | { type: 'confirm' } // the second tap on an allergy answer
  | { type: 'goBack' }
  | { type: 'undo'; caller: CallerId }
  | { type: 'endCall' }
  | { type: 'change' } // the order turned out different on the phone
  | { type: 'noOrder' }
  | { type: 'remember'; always: boolean } // the owner's answer to the suggestion
  | { type: 'hold' } // the viewer answers as the caller
  | { type: 'textMe' }
  | { type: 'openMissed' }
  | { type: 'closeMissed' }
  | { type: 'skip' }
  | { type: 'tryAnother' }
  | { type: 'startOver' };

export const INITIAL: CallState = {
  story: null,
  lines: {},
  chat: null,
  card: null,
  page: 'board',
  missed: [],
  wereMissed: [],
  reminders: 0,
  remindAt: Infinity,
  hasSkipped: false,
  nextAt: Infinity,
  isRemembered: false,
  kitchen: { time: OPENING_TIME, at: Infinity },
  askedAfter: 0,
};

const MINUTE = 60_000;

export type FlowEvent = { now: number; action?: Action };

/** Catches up with the clock first, so a tap always acts on what is true at that moment. */
export function reduce(state: CallState, { now, action }: FlowEvent): CallState {
  const current = advance(state, now);
  if (!action) return current;
  const next = act(current, action, now);
  return next === current ? current : advance(planNext(current, next, now), now);
}

/* Time passing */

const linesOf = ({ lines }: CallState) => Object.entries(lines) as [CallerId, Line][];

/** The next moment something happens by itself, or Infinity. */
export const nextMoment = (state: CallState): number =>
  Math.min(
    ...linesOf(state).map(([, { queue }]) => queue[0]?.at ?? Infinity),
    undoEnds(state).at,
    waitEnds(state),
    state.nextAt,
    state.remindAt,
  );

/** The first answer that can't be undone any more: on a card, or in a row of the Missed list. */
function undoEnds({ card, missed }: CallState): { at: number; caller?: CallerId } {
  const sending = missed.flatMap(({ caller, reply }) =>
    reply?.name === 'sending' ? [{ at: reply.undoUntil, caller }] : [],
  );
  if (card?.name === 'sending') sending.push({ at: card.undoUntil, caller: card.caller });
  return sending.reduce((first, next) => (next.at < first.at ? next : first), {
    at: Infinity,
  } as { at: number; caller?: CallerId });
}

/** Who the kitchen is being asked about right now. There is only ever one. */
function waitingCaller(state: CallState): { id: CallerId; wait: Wait } | undefined {
  for (const [id, { call }] of linesOf(state)) {
    if (call.name === 'waiting') return { id, wait: call.wait };
  }
}

/** The caller's timer. It stops while an answer is on its way. */
function waitEnds(state: CallState): number {
  const waiting = waitingCaller(state);
  if (!waiting || state.card?.name === 'sending' || state.card?.name === 'confirm') return Infinity;
  const { wait } = waiting;
  switch (wait.stage) {
    case 'first':
      return wait.bigTimer ? wait.deadline : wait.deadline - TIMING.bigTimerAt;
    case 'asking':
      return wait.decidesAt;
    case 'extra':
      return wait.deadline;
  }
}

/** Plays everything that was due, one moment at a time and in order, however late we are. */
function advance(state: CallState, now: number): CallState {
  let current = state;
  for (let moment = nextMoment(current); moment <= now; moment = nextMoment(current)) {
    current = planNext(current, playMoment(current, moment), moment);
  }
  return current;
}

function playMoment(state: CallState, moment: number): CallState {
  const speaking = linesOf(state).find(([, { queue }]) => queue[0]?.at === moment);
  if (speaking) return playStep(state, speaking[0]);
  const { at, caller } = undoEnds(state);
  if (at === moment) return send(state, caller!, moment);
  if (waitEnds(state) === moment) return passWait(state, moment);
  if (state.nextAt === moment) return askAboutNext(state, moment);
  return remind(state);
}

function playStep(state: CallState, id: CallerId): CallState {
  const line = state.lines[id]!;
  const [step, ...queue] = line.queue;
  switch (step.kind) {
    case 'type':
      return withLine(state, id, { queue, typing: true });
    case 'say':
      return withLine(state, id, {
        queue,
        typing: false,
        messages: [...line.messages, step.message],
      });
    case 'then':
      return next(withLine(state, id, { queue }), id, step.next, step.at);
  }
}

function next(state: CallState, id: CallerId, then: Next, now: number): CallState {
  const { call, timer } = state.lines[id]!;
  switch (then) {
    case 'ask':
      return { ...ask(state, id, now), askedAfter: callTime(timer, now) };
    case 'decide':
      return waiting(state, id, { stage: 'asking', decidesAt: now + TIMING.samDecides });
    case 'finish':
      return withLine(hangUp(state, id, now), id, {
        // Still talking means the AI answered by itself, as the owner agreed.
        call:
          call.name === 'telling'
            ? { ...call, name: 'answered' }
            : { name: 'answered', answer: 'yes', told: 'onCall' },
      });
    case 'hangUp':
      return hangUp(state, id, now);
  }
}

const withLine = (state: CallState, id: CallerId, change: Partial<Line>): CallState => ({
  ...state,
  lines: { ...state.lines, [id]: { ...state.lines[id]!, ...change } },
});

const waiting = (state: CallState, id: CallerId, wait: Wait) =>
  withLine(state, id, { call: { name: 'waiting', wait } });

/** Puts a caller's question on the tablet. */
function ask(state: CallState, id: CallerId, now: number, lockedUntil = 0): CallState {
  const asked: CallState = {
    ...waiting(state, id, firstWait(now + TIMING.answerWindow, now)),
    card: { name: 'question', caller: id, lockedUntil },
    chat: id,
  };
  if (state.story !== 'twoCalls' || id === 'dana') return asked;
  return {
    ...asked,
    lines: {
      ...asked.lines,
      dana: newLine({ name: 'next' }, OPENINGS.dana, now - TIMING.nextCalledAgo),
    },
  };
}

const firstWait = (deadline: number, now: number): Wait => ({
  stage: 'first',
  deadline,
  bigTimer: deadline - now <= TIMING.bigTimerAt,
});

const hangUp = (state: CallState, id: CallerId, now: number): CallState => {
  const { timer } = state.lines[id]!;
  return withLine(state, id, { timer: { ...timer, stoppedAt: timer.stoppedAt ?? now } });
};

/** The big timer opens, the first 20 seconds end, the caller decides, or the extra time ends. */
function passWait(state: CallState, now: number): CallState {
  const { id, wait } = waitingCaller(state)!;
  switch (wait.stage) {
    case 'first':
      if (!wait.bigTimer) return waiting(state, id, { ...wait, bigTimer: true });
      return canHold(id) ? askToHold(state, id, now) : giveUp(state, id, now);
    case 'asking':
      return holds(state, id, now);
    case 'extra':
      return giveUp(state, id, now);
  }
}

/** Nobody should have to wait on the phone for an allergy answer. */
const canHold = (id: CallerId) => CALLERS[id].about.kind !== 'allergy';

const giveUp = (state: CallState, id: CallerId, now: number) =>
  say(miss(state, id, now), id, stillBusy(id), now, 'hangUp');

const askToHold = (state: CallState, id: CallerId, now: number) =>
  say(
    waiting(state, id, { stage: 'asking', decidesAt: Infinity }),
    id,
    [CHAT.askToHold],
    now,
    'decide',
  );

const holds = (state: CallState, id: CallerId, now: number) =>
  callerReplies(
    waiting(state, id, { stage: 'extra', deadline: now + TIMING.extraWindow }),
    id,
    CHAT.holds,
  );

/** Their answer, after the question it belongs to, in case the AI was still asking. */
function callerReplies(state: CallState, id: CallerId, reply: ChatMessage): CallState {
  const { messages } = state.lines[id]!;
  const asked = messages.includes(CHAT.askToHold) ? [] : [CHAT.askToHold];
  return withLine(state, id, {
    messages: [...messages, ...asked, reply],
    typing: false,
    queue: [],
  });
}

/** The question moves to Missed. Whoever is choosing another option can finish that. */
function miss(state: CallState, id: CallerId, now: number): CallState {
  const earliest = state.story === 'allergy' ? ALLERGY_MISSED_TIME : MISSED_TIME;
  const time = Math.max(kitchenTime(state.kitchen, now), earliest);
  return {
    ...withLine(state, id, { call: { name: 'missed' } }),
    card: state.card?.name === 'question' ? null : state.card,
    missed: [...state.missed, { caller: id, at: time }],
    wereMissed: [...state.wereMissed, id],
    remindAt: Math.min(state.remindAt, now + TIMING.remindAgainMin * MINUTE),
    kitchen: { time, at: now },
  };
}

const remind = (state: CallState): CallState => ({
  ...state,
  remindAt: Infinity,
  reminders: state.reminders + (state.missed.length > 0 ? 1 : 0),
});

/* The next caller */

/** Who is on hold until the kitchen is done with someone else. */
export const nextCaller = (state: CallState): CallerId | undefined =>
  linesOf(state).find(([, { call }]) => call.name === 'next')?.[0];

/** Their question comes up as soon as the tablet is free. */
function planNext(before: CallState, state: CallState, now: number): CallState {
  const isFree = state.card === null && !waitingCaller(state) && nextCaller(state) !== undefined;
  if (!isFree) return state.nextAt === Infinity ? state : { ...state, nextAt: Infinity };
  if (state.nextAt !== Infinity) return state;
  // A question that moved to Missed is worth seeing first.
  const isMoving = state.missed.length > before.missed.length;
  return { ...state, nextAt: now + (isMoving ? TIMING.beforeNext : 0) };
}

/** Its buttons stay locked for a moment, so a late tap for the last caller can't answer it. */
function askAboutNext(state: CallState, now: number): CallState {
  const id = nextCaller(state)!;
  const asked = ask({ ...state, nextAt: Infinity }, id, now, now + TIMING.lockedFor);
  return withLine(asked, id, { messages: [...asked.lines[id]!.messages, CHAT.yourTurn] });
}

/* Answers */

/** The 3 seconds to undo are over, so the AI passes the answer on. */
function send(state: CallState, id: CallerId, now: number): CallState {
  const { card } = state;
  if (card?.name === 'sending' && card.caller === id) {
    const closed = { ...state, card: null };
    return card.answer ? tell(closed, id, card.answer, card.told, now) : closeCall(closed, id);
  }
  const reply = replyOf(state, id);
  return reply?.name === 'sending' ? tell(state, id, reply.answer, 'byText', now) : state;
}

const tell = (state: CallState, id: CallerId, answer: AnswerId, told: Told, now: number) =>
  say(
    {
      ...withLine(state, id, { call: { name: 'telling', answer, told } }),
      missed: without(state, id),
    },
    id,
    endingOf(id, answer, told),
    now,
    'finish',
  );

/** The kitchen has spoken to them, and there is nothing to send. */
const closeCall = (state: CallState, id: CallerId): CallState => ({
  ...withLine(state, id, { call: { name: 'called' } }),
  card: null,
  missed: without(state, id),
});

const toldTo = (state: CallState, id: CallerId): Told =>
  state.lines[id]!.call.name === 'missed' ? 'byText' : 'onCall';

function act(state: CallState, action: Action, now: number): CallState {
  const { card } = state;

  switch (action.type) {
    case 'start':
      return state.story === null ? start(action.story ?? 'call', now) : state;

    case 'answer':
      return answer(state, action.caller, action.answer, now);

    case 'no': {
      const { caller } = action;
      if (CALLERS[caller].about.kind !== 'order') return answer(state, caller, 'no', now);
      if (!canAnswer(state, caller, now) || card?.name === 'options') return state;
      if (card === null && state.page === 'missed') {
        // One row at a time asks what could work.
        const missed = closeOptions(state).map((question) =>
          question.caller === caller
            ? { ...question, reply: { name: 'options' as const } }
            : question,
        );
        return { ...state, missed, chat: caller };
      }
      return { ...giveTime(state, caller, now), card: { name: 'options', caller }, chat: caller };
    }

    case 'textLater': {
      const { caller } = action;
      if (card?.name !== 'question' || card.caller !== caller || now < card.lockedUntil) {
        return state;
      }
      return canHold(caller) ? state : giveUp(finishTalking(state, caller, now), caller, now);
    }

    case 'confirm': {
      if (card?.name !== 'confirm') return state;
      const { caller } = card;
      const noted = withLine({ ...state, card: null }, caller, {
        messages: [...state.lines[caller]!.messages.slice(0, -1), kitchenConfirmed],
        typing: true,
      });
      return tell(noted, caller, card.answer, toldTo(state, caller), now);
    }

    case 'goBack':
      if (card?.name === 'change') return { ...state, card: { ...card, name: 'afterCall' } };
      return card?.name === 'confirm' ? returnFrom(state, card.caller, now) : state;

    case 'undo': {
      const { caller } = action;
      if (card?.name === 'sending' && card.caller === caller) {
        if (!card.after) return returnFrom(state, caller, now);
        const back: CallState = {
          ...state,
          card: { name: 'afterCall', caller, ...card.after },
          chat: caller,
        };
        return card.answer ? takeNoteBack(back, caller) : back;
      }
      if (card || replyOf(state, caller)?.name !== 'sending') return state;
      return { ...takeNoteBack(withReply(state, caller, undefined), caller), chat: caller };
    }

    case 'call': {
      const { caller } = action;
      const line = state.lines[caller];
      if (!line) return state;
      if (card?.name === 'question' && card.caller === caller) {
        if (line.call.name !== 'waiting' || now < card.lockedUntil) return state;
        const connected = withLine(finishTalking(state, caller, now), caller, {
          call: { name: 'onCall' },
        });
        const taken: Card = { name: 'onCall', caller, timer: line.timer, calledBack: false };
        return say({ ...connected, card: taken }, caller, handOver(caller), now);
      }
      if (card || !isMissed(state, caller) || replyOf(state, caller)?.name === 'sending') {
        return state;
      }
      const timer = { startedAt: now };
      const calling = finishTalking(withReply(state, caller, undefined), caller, now);
      return withLine(
        { ...calling, card: { name: 'onCall', caller, timer, calledBack: true }, chat: caller },
        caller,
        { messages: [...calling.lines[caller]!.messages, calledBack(caller)], timer },
      );
    }

    case 'endCall': {
      if (card?.name !== 'onCall') return state;
      const { caller } = card;
      const line = state.lines[caller]!;
      const ended = withLine(hangUp(state, caller, now), caller, {
        messages: [...line.messages, ...unsaid(line)],
        typing: false,
        queue: [],
      });
      // The AI didn't hear the call, so the tablet asks how it went.
      return CALLERS[caller].about.kind === 'order'
        ? { ...ended, card: { ...card, name: 'afterCall', timer: ended.lines[caller]!.timer } }
        : closeCall(ended, caller);
    }

    case 'change':
      return card?.name === 'afterCall' ? { ...state, card: { ...card, name: 'change' } } : state;

    case 'noOrder':
      return card?.name === 'afterCall'
        ? sendAfterCall(state, card.caller, null, card, now)
        : state;

    case 'remember':
      return card?.name === 'suggestion' ? leoCalls(action.always, now) : state;

    case 'hold': {
      const id = askingToHold(state);
      return id ? holds(state, id, now) : state;
    }

    case 'textMe': {
      const id = askingToHold(state);
      if (!id) return state;
      const missed = callerReplies(miss(state, id, now), id, CHAT.wantsText);
      return say(missed, id, CHAT.willText, now, 'hangUp');
    }

    case 'openMissed':
      return card || state.missed.length === 0 ? state : { ...state, page: 'missed' };

    case 'closeMissed':
      return card ? state : { ...state, page: 'board', missed: closeOptions(state) };

    case 'skip':
      return canSkip(state) ? skip(state, now) : state;

    case 'tryAnother':
      return isOver(state) ? askAgain(state.story!, state.askedAfter, now) : state;

    case 'startOver':
      return isOver(state) ? INITIAL : state;
  }
}

function answer(state: CallState, id: CallerId, chosen: AnswerId, now: number): CallState {
  const { card } = state;
  if (!isPossible(id, chosen)) return state;
  if ((card?.name === 'afterCall' || card?.name === 'change') && card.caller === id) {
    return sendAfterCall(state, id, chosen, card, now);
  }
  if (!canAnswer(state, id, now)) return state;

  const heard = finishTalking(state, id, now);
  // A wrong answer about an allergy can hurt someone, so it takes a second tap.
  if (CALLERS[id].about.kind === 'allergy') {
    const card: Card = { name: 'confirm', caller: id, answer: chosen === 'yes' ? 'yes' : 'no' };
    return addNote({ ...heard, card, chat: id }, id, CHAT.toBeConfirmed, false);
  }
  const noted = addNote(heard, id, kitchenNote(id, chosen), true);
  const undoUntil = now + TIMING.undoWindow;
  if (card === null && state.page === 'missed') {
    return {
      ...withReply(noted, id, { name: 'sending', answer: chosen, undoUntil }),
      chat: id,
    };
  }
  return {
    ...noted,
    card: { name: 'sending', caller: id, answer: chosen, told: toldTo(state, id), undoUntil },
    // While this can still be undone, the AI has time for whoever is next.
    chat: nextCaller(state) ?? id,
  };
}

function sendAfterCall(
  state: CallState,
  id: CallerId,
  chosen: AnswerId | null,
  { timer, calledBack }: KitchenCall,
  now: number,
): CallState {
  if (chosen === 'cannot') return state;
  const sending: CallState = {
    ...state,
    card: {
      name: 'sending',
      caller: id,
      answer: chosen,
      told: 'link',
      undoUntil: now + TIMING.undoWindow,
      after: { timer, calledBack },
    },
  };
  return chosen ? addNote(sending, id, kitchenSaved, true) : sending;
}

const isPossible = (id: CallerId, chosen: AnswerId) =>
  CALLERS[id].about.kind === 'order'
    ? chosen === 'yes' || OFFERS.includes(chosen)
    : chosen === 'yes' || chosen === 'no';

/** On the question or its options, or straight from the bar or the Missed list. */
function canAnswer(state: CallState, id: CallerId, now: number): boolean {
  const { card } = state;
  switch (card?.name) {
    case undefined:
      return isMissed(state, id) && replyOf(state, id)?.name !== 'sending';
    case 'question':
      return card.caller === id && now >= card.lockedUntil;
    case 'options':
      return card.caller === id;
    default:
      return false;
  }
}

/** Back to where the answer came from: the question, the bar or the Missed list. */
function returnFrom(state: CallState, id: CallerId, now: number): CallState {
  const isWaiting = state.lines[id]!.call.name === 'waiting';
  const back: CallState = {
    ...takeNoteBack(state, id),
    card: isWaiting ? { name: 'question', caller: id, lockedUntil: 0 } : null,
    chat: id,
  };
  return giveTime(back, id, now);
}

const addNote = (state: CallState, id: CallerId, note: ChatMessage, typing: boolean) =>
  withLine(state, id, { messages: [...state.lines[id]!.messages, note], typing });

const takeNoteBack = (state: CallState, id: CallerId) =>
  withLine(state, id, { messages: state.lines[id]!.messages.slice(0, -1), typing: false });

/* Missed */

const isMissed = ({ missed }: CallState, id: CallerId) =>
  missed.some(({ caller }) => caller === id);

const without = ({ missed }: CallState, id: CallerId) =>
  missed.filter(({ caller }) => caller !== id);

const replyOf = ({ missed }: CallState, id: CallerId) =>
  missed.find(({ caller }) => caller === id)?.reply;

const withReply = (state: CallState, id: CallerId, reply: Reply | undefined): CallState => ({
  ...state,
  missed: state.missed.map((question) =>
    question.caller === id ? { ...question, reply } : question,
  ),
});

const closeOptions = ({ missed }: CallState): MissedQuestion[] =>
  missed.map((question) =>
    question.reply?.name === 'options' ? { ...question, reply: undefined } : question,
  );

function skip(state: CallState, now: number): CallState {
  const lines = { ...state.lines };
  for (const { caller } of MISSED_LATER) {
    const line = newLine({ name: 'missed' }, OPENINGS[caller], now);
    lines[caller] = { ...line, timer: { startedAt: now, stoppedAt: now } };
  }
  return {
    ...state,
    lines,
    missed: [...state.missed, ...MISSED_LATER],
    wereMissed: [...state.wereMissed, ...MISSED_LATER.map(({ caller }) => caller)],
    reminders: state.reminders + 1,
    remindAt: Infinity,
    hasSkipped: true,
    kitchen: { time: Math.max(kitchenTime(state.kitchen, now), SKIP_TO_TIME), at: now },
  };
}

/* What the viewer can do */

/** Who is being asked to hold, so the viewer can answer for them. */
export function askingToHold(state: CallState): CallerId | undefined {
  const waiting = waitingCaller(state);
  const { card } = state;
  return waiting?.wait.stage === 'asking' && card?.name !== 'sending' ? waiting.id : undefined;
}

/** Every call has ended, and nobody is in the middle of answering. */
export const isOver = (state: CallState) =>
  state.story !== null &&
  state.card === null &&
  state.missed.every(({ reply }) => reply?.name !== 'sending') &&
  linesOf(state).every(
    ([, { call, timer }]) =>
      timer.stoppedAt !== undefined && ['missed', 'answered', 'called'].includes(call.name),
  );

export const canSkip = (state: CallState) =>
  isOver(state) &&
  (state.story === 'call' || state.story === 'nobodyTaps') &&
  isMissed(state, 'sam') &&
  !state.hasSkipped;

/* The stories */

const newLine = (call: Call, messages: ChatMessage[], startedAt: number, typing = false): Line => ({
  call,
  messages,
  typing,
  queue: [],
  timer: { startedAt },
});

const open = (story: Story, id: CallerId, line: Line, time: ClockTime, now: number): CallState => ({
  ...INITIAL,
  story,
  lines: { [id]: line },
  chat: id,
  kitchen: { time, at: now },
});

function start(story: Story, now: number): CallState {
  switch (story) {
    case 'call': {
      // The AI picks up right away.
      const line = newLine({ name: 'talking' }, [], now, true);
      return say(open(story, 'sam', line, OPENING_TIME, now), 'sam', OPENINGS.sam, now, 'ask');
    }
    case 'nobodyTaps': {
      const waited = TIMING.answerWindow - TIMING.nobodyTapsFrom;
      const asked = askAgain(story, TIMING.usuallyAskedAfter, now - waited);
      return { ...asked, kitchen: { time: OPENING_TIME, at: now } };
    }
    case 'allergy': {
      const line = newLine({ name: 'talking' }, [], now);
      return say(open(story, 'maya', line, ALLERGY_TIME, now), 'maya', OPENINGS.maya, now, 'ask');
    }
    case 'twoCalls': {
      const [greeting, question, ...rest] = OPENINGS.sam;
      const line = newLine(
        { name: 'talking' },
        [greeting, question],
        now - TIMING.joinsAfter,
        true,
      );
      return say(open(story, 'sam', line, OPENING_TIME, now), 'sam', rest, now, 'ask');
    }
    case 'alerts':
      return suggest(now);
  }
}

/** Straight to the question, with the call up to there already in the chat. */
function askAgain(story: Story, askedAfter: number, now: number): CallState {
  if (story === 'alerts') return suggest(now);
  const id = story === 'allergy' ? 'maya' : 'sam';
  const startedAt = now - askedAfter;
  const line = newLine({ name: 'talking' }, OPENINGS[id], startedAt);
  const time = story === 'allergy' ? ALLERGY_TIME : OPENING_TIME;
  return { ...ask(open(story, id, line, time, startedAt), id, now), askedAfter };
}

const suggest = (now: number): CallState => ({
  ...INITIAL,
  story: 'alerts',
  card: { name: 'suggestion' },
  kitchen: { time: AFTER_CLOSING_TIME, at: now },
});

/** The next night. The AI answers by itself, or the kitchen is asked for the seventh time. */
function leoCalls(isRemembered: boolean, now: number): CallState {
  const line = newLine({ name: 'talking' }, [], now);
  const calling = { ...open('alerts', 'leo', line, OPENING_TIME, now), isRemembered };
  if (!isRemembered) return say(calling, 'leo', OPENINGS.leo, now, 'ask');
  return say(calling, 'leo', LEO_ANSWERED_BY_AI, now, 'finish');
}

/* The chat */

/** After Undo or No there is always enough time to look and tap. */
function giveTime(state: CallState, id: CallerId, now: number): CallState {
  const { call, queue, messages } = state.lines[id]!;
  if (call.name !== 'waiting') return state;
  const { wait } = call;
  const atLeastMinimum = (deadline: number) => Math.max(deadline, now + TIMING.minAfterReturn);
  switch (wait.stage) {
    case 'first':
      return waiting(state, id, firstWait(atLeastMinimum(wait.deadline), now));
    case 'asking':
      if (queue.length > 0) return state; // still asking them
      return messages.includes(CHAT.askToHold)
        ? next(state, id, 'decide', now)
        : askToHold(state, id, now);
    case 'extra':
      return waiting(state, id, { ...wait, deadline: atLeastMinimum(wait.deadline) });
  }
}

/**
 * Clears the way for the kitchen. The AI finishes the message it is on, and once a question is
 * missed, it finishes saying goodbye too.
 */
function finishTalking(state: CallState, id: CallerId, now: number): CallState {
  const line = state.lines[id]!;
  const isLeaving = line.call.name === 'missed';
  const said = isLeaving ? unsaid(line) : line.typing ? unsaid(line).slice(0, 1) : [];
  const quiet = withLine(state, id, {
    messages: [...line.messages, ...said],
    typing: false,
    queue: [],
  });
  return isLeaving ? hangUp(quiet, id, now) : quiet;
}

const unsaid = ({ queue }: Line) =>
  queue.flatMap((step) => (step.kind === 'say' ? [step.message] : []));

/** Queues messages at a natural pace. Replaces anything the chat was about to say. */
function say(
  state: CallState,
  id: CallerId,
  messages: readonly ChatMessage[],
  now: number,
  then?: Next,
): CallState {
  const line = state.lines[id]!;
  const queue: Step[] = [];
  let at = now;
  let typing = line.typing;

  for (const [index, message] of messages.entries()) {
    if (message.from === 'ai') {
      if (!typing) {
        at += TIMING.aiPause;
        queue.push({ at, kind: 'type' });
      }
      at += typingTime(message.text);
      typing = false;
    } else if (message.from === 'caller') {
      // A second question is worth waiting for, so the first answer can be read.
      const isNewQuestion = message.isNewQuestion;
      const isFirst = index === 0 && line.messages.length === 0;
      at += isNewQuestion
        ? TIMING.nextQuestionPause
        : isFirst
          ? TIMING.aiPause
          : TIMING.callerPause;
    } else if (message.from === 'link') {
      at += TIMING.linkPause;
    }
    queue.push({ at, kind: 'say', message });
  }

  if (then) {
    at += then === 'ask' ? TIMING.holdBeforeQuestion : 0;
    queue.push({ at, kind: 'then', next: then });
  }
  return withLine(state, id, { queue });
}

const typingTime = (text: string) =>
  Math.min(TIMING.typingMax, Math.max(TIMING.typingMin, text.length * TIMING.typingPerCharacter));
