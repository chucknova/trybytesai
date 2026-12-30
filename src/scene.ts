import type { CallTimer, KitchenClock } from './clock/timers';
import { answerOf, CALLERS, type AnswerId, type CallerId, type PlacedOrder } from './data/callers';
import {
  CAPTION_FOR,
  CAPTIONS,
  endingCaption,
  sendingCaption,
  type Caption,
} from './data/captions';
import type { ChatMessage, Told } from './data/chats';
import {
  askingToHold,
  canSkip,
  isOver,
  nextCaller,
  type CallState,
  type Line,
  type MissedQuestion,
  type Wait,
} from './flow/call';

/** What is on screen, worked out from the flow. The components draw this and hold no flow logic. */
export interface Scene {
  caption: Caption;
  beside: ChatView | 'ringing' | 'answersThisWeek';
  tablet: TabletView;
  controls: Control[];
}

export type Control = 'start' | 'cases' | 'hold' | 'textMe' | 'skip' | 'tryAnother' | 'startOver';

export interface ChatView {
  caller: CallerId;
  status:
    | 'Talking to the AI'
    | 'On hold'
    | 'Talking to the kitchen'
    | 'Call ended'
    | 'Waiting for an answer'
    | 'Text messages';
  /** The length of the call, or the time of day once it's about texts. */
  time: { timer: CallTimer } | { clock: KitchenClock };
  messages: ChatMessage[];
  typing: boolean;
  /** Once they have asked for something the restaurant would charge for. */
  order?: OrderView;
}

export interface OrderView {
  order: PlacedOrder;
  /** Only what is `added` counts. `none` is what the kitchen or the caller turned down. */
  status: 'open' | 'added' | 'none';
  tag: string;
}

export type BarView =
  | { kind: 'talking'; caller: CallerId; timer: CallTimer; withDetail: boolean }
  | { kind: 'missed'; callers: CallerId[] }
  | { kind: 'saved'; caller: CallerId; order: PlacedOrder }
  /** Empty, but keeps the space for the saved bar, so the tickets don't move twice. */
  | { kind: 'reserved' };

/** The board is always there. The Missed list slides over it, and a card covers either one. */
export interface TabletView {
  clock: KitchenClock;
  page: CallState['page'];
  missed: MissedQuestion[];
  /** Everyone who got an answer, for when the list is empty. */
  answered: CallerId[];
  reminders: number;
  bar?: BarView;
  card: CardView | null;
}

interface KitchenCallView {
  caller: CallerId;
  timer: CallTimer;
  calledBack: boolean;
}

export type CardView =
  | {
      screen: 'question';
      caller: CallerId;
      wait: Wait;
      lockedUntil: number;
      next?: CallerId;
      /** With more than one caller, the name goes in the big text. */
      isNamed: boolean;
    }
  /** Without a wait, the caller has hung up. */
  | { screen: 'options'; caller: CallerId; wait?: Wait; next?: CallerId }
  | { screen: 'confirm'; caller: CallerId; answer: 'yes' | 'no' }
  | {
      screen: 'sending';
      caller: CallerId;
      answer: AnswerId | null;
      told: Told;
      undoUntil: number;
      next?: CallerId;
    }
  | ({ screen: 'onCall' | 'afterCall' | 'change' } & KitchenCallView)
  | { screen: 'suggestion' };

export function sceneOf(state: CallState): Scene {
  const { story, kitchen, page, missed, wereMissed, reminders, chat } = state;
  return {
    caption: captionOf(state),
    beside: chat ? chatOf(state, chat) : story === 'alerts' ? 'answersThisWeek' : 'ringing',
    tablet: {
      clock: kitchen,
      page,
      missed,
      answered: wereMissed,
      reminders,
      bar: barOf(state),
      card: cardOf(state),
    },
    controls: controlsOf(state),
  };
}

/** "5:30", or "8" when the offer is about the amount. */
function offerOf(id: CallerId, answer: AnswerId): string {
  if (answer !== 'later' && answer !== 'evenLater' && answer !== 'fewer') return '';
  const [amount, , time] = answerOf(id, answer).button.split(' ');
  return answer === 'fewer' ? amount : time;
}

function captionOf(state: CallState): Caption {
  const { card, chat, page, missed, story } = state;
  if (card && card.name !== 'question') {
    switch (card.name) {
      case 'suggestion':
        return CAPTIONS.suggestion;
      case 'options':
        return CAPTION_FOR.options(card.caller);
      case 'confirm':
        return CAPTIONS.confirm;
      case 'sending':
        if (nextCaller(state) === 'dana') return CAPTIONS.knowsNext;
        if (card.told === 'link' || !card.answer) return CAPTION_FOR.afterCall(card.caller);
        return sendingCaption(card.caller, card.answer, offerOf(card.caller, card.answer));
      case 'onCall':
        if (card.calledBack) return CAPTION_FOR.callBack(card.caller);
        return card.caller === 'maya' ? CAPTIONS.allergyCall : CAPTION_FOR.onCall(card.caller);
      case 'afterCall':
      case 'change':
        return CAPTION_FOR.afterCall(card.caller);
    }
  }
  if (!chat) return CAPTIONS.idle;

  if (!card && page === 'missed') {
    if (missed.length === 0) return CAPTIONS.nothingMissed;
    const reply = missed.find(({ caller }) => caller === chat)?.reply;
    if (reply?.name === 'options') return CAPTION_FOR.inListNo(chat);
    if (reply) {
      return reply.answer === 'yes' ? CAPTION_FOR.inListYes(chat) : CAPTION_FOR.inListNo(chat);
    }
    return missed.length > 1 ? CAPTIONS.missedList : CAPTIONS.oneInList;
  }

  const { call } = state.lines[chat]!;
  if (!card && !isTalking(state.lines[chat]!) && openQuestions(state).length > 1) {
    return CAPTIONS.severalMissed;
  }
  switch (call.name) {
    case 'talking':
      if (story === 'allergy') return CAPTIONS.menuKnows;
      if (story !== 'alerts') return CAPTIONS.talking;
      return state.isRemembered ? CAPTIONS.notInterrupted : CAPTIONS.askedAgain;
    case 'next':
      return CAPTIONS.knowsNext;
    case 'waiting':
      return waitingCaption(state, chat, call.wait);
    case 'onCall':
      return CAPTION_FOR.onCall(chat);
    case 'missed':
      return story === 'allergy' ? CAPTIONS.allergyMissed : CAPTION_FOR.missed(chat);
    case 'called':
      return story === 'allergy' ? CAPTIONS.allergyCalled : CAPTION_FOR.called(chat);
    case 'telling':
    case 'answered': {
      const { answer, told } = call;
      if (state.isRemembered) return CAPTIONS.notInterrupted;
      if (story === 'allergy') return CAPTIONS.allergyAnswered;
      if (told === 'link') return CAPTION_FOR.linkSent(chat);
      if (call.name === 'telling') return sendingCaption(chat, answer, offerOf(chat, answer));
      return told === 'byText' && answer === 'yes' && story !== 'alerts'
        ? CAPTION_FOR.textedYes(chat)
        : endingCaption(chat, answer, offerOf(chat, answer));
    }
  }
}

function waitingCaption({ story }: CallState, id: CallerId, wait: Wait): Caption {
  if (wait.stage !== 'first') return CAPTION_FOR[wait.stage === 'asking' ? 'asking' : 'extra'](id);
  if (wait.bigTimer) return CAPTIONS.bigTimer;
  if (story === 'allergy') return CAPTIONS.allergyQuestion;
  if (story === 'alerts') return CAPTIONS.askedAgain;
  if (story !== 'twoCalls') return CAPTIONS.question;
  return id === 'dana' ? CAPTIONS.secondOfTwo : CAPTIONS.firstOfTwo;
}

/** The phone line is open, or the AI is still typing its texts. */
const isTalking = ({ call, timer }: Line) =>
  timer.stoppedAt === undefined || call.name === 'telling';

function chatOf(state: CallState, caller: CallerId): ChatView {
  const { messages, typing, timer } = state.lines[caller]!;
  const status = statusOf(state, caller);
  const isAboutTexts = status === 'Waiting for an answer' || status === 'Text messages';
  return {
    caller,
    status,
    time: isAboutTexts ? { clock: state.kitchen } : { timer },
    messages,
    typing,
    order: orderOf(state, caller),
  };
}

/** The order on this call, and whether it counts yet. */
function orderOf(state: CallState, caller: CallerId): OrderView | undefined {
  const { about, firstName } = CALLERS[caller];
  const { call, messages } = state.lines[caller]!;
  if (about.kind !== 'order' || !messages.some(({ from }) => from === 'caller')) return undefined;
  if (call.name === 'called') return { order: about.order, status: 'none', tag: 'No order' };
  if (!('answer' in call)) {
    return { order: about.order, status: 'open', tag: 'Not confirmed yet' };
  }

  const { button, order } = answerOf(caller, call.answer);
  if (!order) return { order: about.order, status: 'none', tag: button };
  if (call.told === 'link') return { order, status: 'added', tag: 'Kitchen saved it' };
  if (call.answer === 'yes') return { order, status: 'added', tag: 'Kitchen said yes' };
  // Something else was offered, so it is up to the caller.
  const lastNote = messages.map(({ from }) => from).lastIndexOf('note');
  return messages.slice(lastNote).some(({ from }) => from === 'caller')
    ? { order, status: 'added', tag: `${firstName} said yes` }
    : { order, status: 'open', tag: 'Kitchen offered this' };
}

function statusOf(state: CallState, caller: CallerId): ChatView['status'] {
  const { card, page, hasSkipped } = state;
  const { call, timer } = state.lines[caller]!;
  const isAbout = card && 'caller' in card && card.caller === caller;
  if (timer.stoppedAt === undefined) {
    if (isAbout && card.name === 'onCall') return 'Talking to the kitchen';
    const isAnswering = isAbout && (card.name === 'sending' || card.name === 'confirm');
    const isHolding =
      call.name === 'next' ||
      (call.name === 'waiting' && (call.wait.stage !== 'asking' || isAnswering));
    return isHolding ? 'On hold' : 'Talking to the AI';
  }
  if (isAbout && (card.name === 'afterCall' || card.name === 'change')) return 'Call ended';
  if (call.name === 'missed') {
    if (isAbout && card.name === 'sending') return card.answer ? 'Text messages' : 'Call ended';
    // After the skip the call is long over, so its time never comes back.
    return page === 'missed' || hasSkipped ? 'Waiting for an answer' : 'Call ended';
  }
  return 'told' in call && call.told !== 'onCall' ? 'Text messages' : 'Call ended';
}

function cardOf(state: CallState): CardView | null {
  const { card, lines } = state;
  if (!card) return null;
  if (card.name === 'suggestion') return { screen: 'suggestion' };

  const { caller } = card;
  const { call } = lines[caller]!;
  const wait = call.name === 'waiting' ? call.wait : undefined;
  const next = nextCaller(state);
  switch (card.name) {
    case 'question':
      return wait
        ? {
            screen: 'question',
            caller,
            wait,
            lockedUntil: card.lockedUntil,
            next,
            isNamed: state.story === 'twoCalls',
          }
        : null;
    case 'options':
      return { screen: 'options', caller, wait, next };
    case 'confirm':
      return { screen: 'confirm', caller, answer: card.answer };
    case 'sending': {
      const { answer, told, undoUntil } = card;
      return { screen: 'sending', caller, answer, told, undoUntil, next };
    }
    default:
      return { screen: card.name, caller, timer: card.timer, calledBack: card.calledBack };
  }
}

/** Missed questions that nobody is answering at this moment. */
const openQuestions = ({ missed }: CallState) =>
  missed.filter(({ reply }) => reply?.name !== 'sending').map(({ caller }) => caller);

function barOf(state: CallState): BarView | undefined {
  const { lines, chat } = state;
  const callers = (Object.keys(lines) as CallerId[]).sort(
    (a, b) => Number(b === chat) - Number(a === chat), // the one beside the tablet goes first
  );

  for (const caller of callers) {
    const { call, timer } = lines[caller]!;
    if (call.name === 'talking' || call.name === 'waiting') {
      return { kind: 'talking', caller, timer, withDetail: true };
    }
    if (call.name === 'telling' && call.told === 'onCall') {
      // The kitchen has answered, so there is nothing left to warn it about.
      return { kind: 'talking', caller, timer, withDetail: false };
    }
  }

  const missed = openQuestions(state);
  if (missed.length > 0) return { kind: 'missed', callers: missed };

  for (const caller of callers) {
    const { call } = lines[caller]!;
    const order = 'answer' in call ? answerOf(caller, call.answer).order : undefined;
    if (!order) continue;
    return call.name === 'telling' ? { kind: 'reserved' } : { kind: 'saved', caller, order };
  }
}

function controlsOf(state: CallState): Control[] {
  if (state.story === null) return ['start', 'cases'];
  if (askingToHold(state)) return ['hold', 'textMe'];
  if (!isOver(state)) return [];
  return canSkip(state) ? ['skip', 'tryAnother', 'startOver'] : ['tryAnother', 'startOver'];
}

/** What the tablet calls a caller: with "on the phone" only when nobody else is waiting. */
export const statusLine = (id: CallerId, isOnPhone: boolean, isAnyoneNext: boolean) => {
  const { name, question } = CALLERS[id];
  if (!isOnPhone) return `${name} is waiting for an answer`;
  if (question.status) return `${name} ${question.status}`;
  return `${name} is waiting${isAnyoneNext ? '' : ' on the phone'}`;
};
