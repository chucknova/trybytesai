import { describe, expect, it } from 'vitest';
import { kitchenTime } from '../clock/timers';
import { TIMING } from '../config/timing';
import { CALLERS, OFFERS, type AnswerId, type CallerId } from '../data/callers';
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
import { ticketsAt } from '../data/tickets';
import { at } from '../lib/time';
import { sceneOf } from '../scene';
import { soundFor } from '../sound/soundFor';
import { INITIAL, nextMoment, reduce, type Action, type Call, type CallState } from './call';

/** Drives the flow the way the app does: frame by frame, with taps in between. */
class Player {
  state: CallState = INITIAL;
  now = 0;
  sounds: string[] = [];

  private update(action?: Action) {
    const before = this.state;
    this.state = reduce(before, { now: this.now, action });
    const sound = soundFor(before, this.state);
    if (sound) this.sounds.push(sound);
  }
  wait(ms: number) {
    const end = this.now + ms;
    while (this.now < end) {
      this.now = Math.min(end, this.now + 16);
      this.update();
    }
    return this;
  }
  tap(action: Action) {
    this.update(action);
    return this;
  }
  until(isThere: (state: CallState) => boolean, limit = 60_000) {
    const start = this.now;
    while (!isThere(this.state)) {
      if (this.now - start > limit) throw new Error(`Stuck in ${callOf(this.state)}`);
      this.wait(16);
    }
    return this;
  }
  get sam(): Call | { name: 'idle' } {
    return this.state.lines.sam?.call ?? { name: 'idle' };
  }
  get card() {
    return this.state.card?.name;
  }
  get stage() {
    return this.sam.name === 'waiting' ? this.sam.wait.stage : null;
  }
  get missed() {
    return this.state.missed.map(({ caller }) => caller);
  }
  get texts() {
    return this.textsWith('sam');
  }
  textsWith(caller: CallerId) {
    return textsOf(this.state.lines[caller]?.messages ?? []);
  }
  /** The chat beside the tablet. */
  get chat() {
    const { beside } = this.scene;
    return typeof beside === 'string' ? undefined : beside;
  }
  get timeLeft() {
    const calls = Object.values(this.state.lines).map(({ call }) => call);
    const waiting = calls.find((call) => call.name === 'waiting');
    if (!waiting || !('deadline' in waiting.wait)) throw new Error('No time');
    return waiting.wait.deadline - this.now;
  }
  get scene() {
    return sceneOf(this.state);
  }
}

const answer = (id: AnswerId, caller: CallerId = 'sam'): Action => ({
  type: 'answer',
  caller,
  answer: id,
});
const no = (caller: CallerId = 'sam'): Action => ({ type: 'no', caller });
const call = (caller: CallerId = 'sam'): Action => ({ type: 'call', caller });

const undo = (caller: CallerId = 'sam'): Action => ({ type: 'undo', caller });

const callOf = ({ lines }: CallState, caller: CallerId = 'sam') => lines[caller]?.call.name;
const isAt =
  (name: Call['name'], caller: CallerId = 'sam') =>
  (state: CallState) =>
    callOf(state, caller) === name;
const isAsking = ({ lines: { sam } }: CallState) =>
  sam?.call.name === 'waiting' && sam.call.wait.stage === 'asking';
const hasEnded = ({ lines: { sam } }: CallState) => sam?.timer.stoppedAt !== undefined;
const textsOf = (messages: ChatMessage[]) => messages.map((message) => message.text);
const samEnds = (answer: AnswerId, told: Told) => textsOf(endingOf('sam', answer, told));
const watch = (story: Story) => new Player().tap({ type: 'start', story });

const asked = () => new Player().tap({ type: 'start' }).until(isAt('waiting'));
const askingSam = () => asked().until(isAsking);
const holding = () => askingSam().tap({ type: 'hold' });
const missed = () => askingSam().tap({ type: 'textMe' }).until(hasEnded);
const skipped = () => missed().tap({ type: 'skip' });

describe('starting', () => {
  it('plays the opening, then asks, within ten seconds', () => {
    const player = asked();
    expect(player.texts).toEqual(textsOf(OPENINGS.sam));
    expect(player.now).toBeLessThan(10_000);
    expect(player.timeLeft).toBeGreaterThan(TIMING.answerWindow - 20);
    expect(player.sounds).toEqual(['chime']);
  });

  it('shows typing dots before every AI message', () => {
    const player = new Player().tap({ type: 'start' });
    let dots = 0;
    let said = 0;
    while (player.sam.name === 'talking') {
      if (player.state.lines.sam!.typing) dots += 16;
      player.wait(16);
      const latest = player.state.lines.sam!.messages.at(-1)!;
      if (player.state.lines.sam!.messages.length > said) {
        said = player.state.lines.sam!.messages.length;
        if (latest.from === 'ai') {
          expect(dots).toBeGreaterThanOrEqual(TIMING.typingMin - 16);
          expect(dots).toBeLessThanOrEqual(TIMING.typingMax + 32);
        }
        dots = 0;
      }
    }
  });
});

describe('answering on the call', () => {
  it.each([
    ['yes', 216],
    ['later', 216],
    ['evenLater', 216],
    ['fewer', 144],
  ] as const)('%s ends with a saved order', (id, total) => {
    const player = asked().wait(3_000);
    if (id !== 'yes') player.tap(no()).wait(1_000);
    player.tap(answer(id)).until(isAt('answered'));

    const ending = samEnds(id, 'onCall');
    expect(player.texts.slice(-ending.length)).toEqual(ending);
    expect(player.texts.join()).toContain(`$${total}`);
    expect(player.scene.tablet).toMatchObject({ card: null, bar: { kind: 'saved' }, missed: [] });
    expect(player.chat?.status).toBe('Call ended');
    expect(player.scene.controls).toEqual(['tryAnother', 'startOver']);
    expect(player.sounds).toEqual(['chime', 'saved']);
  });

  it("doesn't call the order saved before Sam agrees", () => {
    const player = asked().tap(no()).tap(answer('later')).until(isAt('telling'));
    while (player.sam.name === 'telling') {
      expect(player.scene.tablet).toMatchObject({ bar: { kind: 'talking' } });
      player.wait(16);
    }
    expect(player.texts).toContain('5:30 is fine, yeah.');
  });

  it("can't do it ends with no order, no bar and no sound", () => {
    const player = asked().tap(no()).tap(answer('cannot')).until(isAt('answered'));
    expect(player.scene.tablet).toMatchObject({ card: null, bar: undefined });
    expect(player.sounds).toEqual(['chime']);
  });

  it("never puts Friday's order on tonight's board", () => {
    const player = asked().tap(answer('yes')).until(isAt('answered'));
    const before = ticketsAt(at(18, 48));
    expect(ticketsAt(kitchenTime(player.state.kitchen, player.now))).toBe(before);
  });

  it('takes the call, ends it, and asks how it went', () => {
    const player = asked().wait(1_000).tap(call()).wait(4_000);
    expect(player.texts.slice(-2)).toEqual(textsOf(handOver('sam')));
    expect(player.chat?.status).toBe('Talking to the kitchen');
    player.tap({ type: 'endCall' });
    expect(player.scene.tablet.card).toMatchObject({ screen: 'afterCall', calledBack: false });
    player.wait(60_000).tap({ type: 'noOrder' }).wait(3_100);
    expect(player.scene.tablet).toMatchObject({ card: null, bar: undefined });
    expect(player.scene.controls).toEqual(['tryAnother', 'startOver']);
  });
});

describe('the order on the call', () => {
  const order = (player: Player) => player.chat?.order;

  it('is there once Sam asks, and counts from the moment the kitchen says yes', () => {
    const player = new Player().tap({ type: 'start' });
    expect(order(player)).toBeUndefined();
    player.until(isAt('waiting'));
    expect(order(player)).toMatchObject({ status: 'open', order: { amount: 12 } });
    player.tap(answer('yes')).wait(500);
    expect(order(player)?.status).toBe('open'); // it can still be undone
    player.until(isAt('telling'));
    expect(order(player)).toMatchObject({ status: 'added', tag: 'Kitchen said yes' });
  });

  it('waits for Sam to agree to something else', () => {
    const player = asked().tap(no()).tap(answer('fewer')).until(isAt('telling'));
    expect(order(player)).toMatchObject({ status: 'open', order: { amount: 8 } });
    player.until(isAt('answered'));
    expect(order(player)).toMatchObject({ status: 'added', tag: 'Sam said yes' });
  });

  it('never counts when it was turned down', () => {
    const player = asked().tap(no()).tap(answer('cannot')).until(isAt('answered'));
    expect(order(player)?.status).toBe('none');
    expect(player.state.lines.sam!.messages.some(({ from }) => from === 'link')).toBe(false);
  });

  it("isn't there for a question about allergies", () => {
    const player = watch('allergy').until(isAt('waiting', 'maya'));
    expect(order(player)).toBeUndefined();
  });

  it.each(['yes', 'later', 'fewer'] as const)('links to what was agreed on: %s', (id) => {
    const player = asked();
    if (id !== 'yes') player.tap(no());
    player.tap(answer(id)).until(isAt('answered'));
    const link = player.state.lines.sam!.messages.find(({ from }) => from === 'link');
    expect(link?.order).toEqual(order(player)?.order);
  });
});

describe('after the call', () => {
  const after = () => missed().tap(call()).wait(9_000).tap({ type: 'endCall' });

  it('saves the order, and texts a link to pay', () => {
    const player = after().tap(answer('yes'));
    expect(player.missed).toEqual(['sam']);
    player.until(isAt('answered'));
    expect(player.missed).toEqual([]);
    expect(player.texts.slice(-4)).toEqual([kitchenSaved.text, ...samEnds('yes', 'link')]);
    expect(player.scene.tablet.bar).toMatchObject({ kind: 'saved', order: { amount: 12 } });
  });

  it('saves what they agreed on instead', () => {
    const player = after().tap({ type: 'change' }).tap({ type: 'goBack' });
    expect(player.card).toBe('afterCall');
    player.tap({ type: 'change' }).tap(answer('fewer')).until(isAt('answered'));
    expect(player.scene.tablet.bar).toMatchObject({ kind: 'saved', order: { amount: 8 } });
    expect(player.texts.join()).toContain('$144');
  });

  it('goes back to the same question on Undo, for as long as it takes', () => {
    for (const tap of [answer('yes'), { type: 'noOrder' } as const]) {
      const player = after();
      const { texts, card } = player;
      expect(card).toBe('afterCall');
      player.tap(tap).wait(2_900).tap(undo());
      expect(player.card).toBe('afterCall');
      expect(player.texts).toEqual(texts);
      expect(player.wait(600_000).card).toBe('afterCall');
    }
  });
});

describe('undo', () => {
  it('goes back to the question and takes the note back', () => {
    const player = asked().wait(4_000).tap(answer('yes')).wait(2_000).tap(undo());
    expect(player.card).toBe('question');
    expect(player.texts).not.toContain(kitchenNote('sam', 'yes').text);
    expect(player.state.lines.sam!.typing).toBe(false);
    expect(player.timeLeft).toBeCloseTo(14_000, -2);
  });

  it('is too late after 3 seconds', () => {
    const player = asked().tap(answer('yes')).wait(3_001).tap(undo());
    expect(player.sam.name).toBe('telling');
  });

  it('gives at least 8 seconds, and goes back to the question from an offer too', () => {
    const player = asked().wait(18_000).tap(answer('yes')).wait(2_900).tap(undo());
    expect(player.timeLeft).toBe(TIMING.minAfterReturn);
    player.tap(no()).tap(answer('fewer')).tap(undo());
    expect(player.card).toBe('question');
  });

  it('works again and again, with one note at a time', () => {
    const player = asked();
    for (let i = 0; i < 5; i++) player.tap(answer('yes')).wait(200).tap(undo()).wait(200);
    player.tap(answer('yes')).until(isAt('answered'));
    expect(player.texts.filter((text) => text === kitchenNote('sam', 'yes').text)).toHaveLength(1);
  });
});

describe('the first 20 seconds', () => {
  it('opens the panel and chimes again at 10 seconds, without a word to Sam', () => {
    const player = asked().wait(9_900);
    expect(player.scene.tablet).toMatchObject({ card: { wait: { bigTimer: false } } });
    player.wait(200);
    expect(player.scene.tablet).toMatchObject({ card: { wait: { bigTimer: true } } });
    player.wait(5_000).tap(answer('yes')).wait(500).tap(undo()).wait(3_000);
    expect(player.sounds).toEqual(['chime', 'chime']);
    expect(player.texts).toEqual(textsOf(OPENINGS.sam));
  });

  it("keeps running in options, and doesn't restart", () => {
    const player = asked().wait(5_000);
    const before = player.timeLeft;
    expect(player.tap(no()).timeLeft).toBe(before);
  });

  it('raises the time to 8 seconds after a late No', () => {
    expect(asked().wait(17_000).tap(no()).timeLeft).toBe(TIMING.minAfterReturn);
  });

  it('plays the same however slow the frames are', () => {
    const smooth = asked().wait(70_000);
    const slow = reduce(reduce(INITIAL, { now: 0, action: { type: 'start' } }), {
      now: smooth.now,
    });
    expect(slow).toEqual(smooth.state);
    expect(callOf(slow)).toBe('missed');
  });
});

describe('when the time runs out', () => {
  it('asks Sam, who holds after 4 seconds if the viewer does nothing', () => {
    const player = askingSam();
    expect(player.card).toBe('question');
    expect(player.scene.controls).toEqual(['hold', 'textMe']);
    expect(player.chat?.status).toBe('Talking to the AI');
    player
      .until(({ lines }) => lines.sam!.messages.includes(CHAT.askToHold))
      .wait(TIMING.samDecides - 32);
    expect(player.stage).toBe('asking');
    player.wait(64);
    expect(player.stage).toBe('extra');
    expect(player.texts.slice(-2)).toEqual([CHAT.askToHold.text, CHAT.holds.text]);
    expect(player.timeLeft).toBeGreaterThan(TIMING.extraWindow - 100);
    expect(player.scene.controls).toEqual([]);
  });

  it('lets the viewer answer for Sam before the AI has finished asking', () => {
    expect(holding().texts.slice(-2)).toEqual([CHAT.askToHold.text, CHAT.holds.text]);
    const player = missed();
    expect(player.texts.slice(-3)).toEqual([
      CHAT.askToHold.text,
      CHAT.wantsText.text,
      CHAT.willText[0].text,
    ]);
    expect(player.missed).toEqual(['sam']);
  });

  it('asks only once: after 25 more seconds the question goes to Missed', () => {
    const player = holding().wait(TIMING.extraWindow - 50);
    expect(player.card).toBe('question');
    player.wait(100);
    expect(player.scene.tablet).toMatchObject({
      card: null,
      bar: { kind: 'missed', callers: ['sam'] },
      missed: [{ caller: 'sam', at: at(18, 50) }],
    });
    player.until(hasEnded);
    expect(player.texts.slice(-2)).toEqual(textsOf(stillBusy('sam')));
    expect(player.chat?.status).toBe('Call ended');
    expect(player.scene.controls).toEqual(['skip', 'tryAnother', 'startOver']);
  });

  it.each([askingSam, holding])('a tap still wins, and finishes the message first', (start) => {
    const player = start().wait(1_200).tap(answer('yes'));
    const { texts } = player;
    expect(texts.indexOf(kitchenNote('sam', 'yes').text)).toBe(texts.length - 1);
    expect(texts).toContain(CHAT.askToHold.text);
    expect(player.scene.controls).toEqual([]);
    player.until(isAt('answered'));
    expect(player.texts.slice(-3)).toEqual(samEnds('yes', 'onCall'));
  });

  it('asks Sam again after Undo only if he never heard the question', () => {
    const early = askingSam().tap(answer('yes')).tap(undo()).until(hasEnded, 90_000);
    const late = askingSam().wait(3_000).tap(answer('yes')).tap(undo());
    late.until(hasEnded, 90_000);
    for (const { texts } of [early, late]) {
      expect(texts.filter((text) => text === CHAT.askToHold.text)).toHaveLength(1);
    }
  });

  it('gives at least 8 of the extra seconds after Undo', () => {
    const player = holding().wait(24_000).tap(answer('yes')).wait(2_500).tap(undo());
    expect(player.stage).toBe('extra');
    expect(player.timeLeft).toBe(TIMING.minAfterReturn);
  });

  it("doesn't move someone who is choosing an option, and texts what they choose", () => {
    const player = asked().tap(no()).until(isAt('missed')).wait(10_000);
    expect(player.card).toBe('options');
    expect(player.missed).toEqual(['sam']);
    player.tap(answer('later'));
    expect(player.scene.tablet.card).toMatchObject({ screen: 'sending', told: 'byText' });
    expect(player.chat?.status).toBe('Text messages');
    player.until(isAt('answered'));
    expect(player.texts.slice(-4)).toEqual(samEnds('later', 'byText'));
    expect(player.missed).toEqual([]);
  });

  it('never runs out while an answer is on its way', () => {
    const player = asked().wait(19_000).tap(answer('yes')).until(isAt('answered'));
    expect(player.texts.slice(-3)).toEqual(samEnds('yes', 'onCall'));
  });
});

describe('missed', () => {
  it.each(['yes', 'later', 'evenLater', 'fewer', 'cannot'] as const)('texts %s', (id) => {
    const player = missed();
    if (id !== 'yes') player.tap(no());
    player.tap(answer(id));
    expect(player.missed).toEqual(['sam']); // until it can't be undone
    player.until(isAt('telling'));
    expect(player.missed).toEqual([]);
    player.until(isAt('answered'));
    const ending = samEnds(id, 'byText');
    expect(player.texts.slice(-ending.length)).toEqual(ending);
    expect(player.chat?.status).toBe('Text messages');
    expect(player.scene.tablet.bar?.kind).toBe(id === 'cannot' ? undefined : 'saved');
  });

  it('goes back to the bar or the list on Undo, whichever it came from', () => {
    const player = missed().tap(no()).tap(answer('later')).wait(500).tap(undo());
    expect(player.state).toMatchObject({ card: null, page: 'board' });
    expect(player.scene.tablet.bar).toEqual({ kind: 'missed', callers: ['sam'] });
    player.tap({ type: 'openMissed' }).tap(answer('yes')).wait(500).tap(undo());
    expect(player.state).toMatchObject({ card: null, page: 'missed' });
    expect(player.missed).toEqual(['sam']);
  });

  it('finishes the goodbye first when someone taps before Sam has hung up', () => {
    const player = holding().until(isAt('missed')).wait(200).tap(answer('yes'));
    expect(player.texts.slice(-3)).toEqual([
      ...textsOf(stillBusy('sam')),
      kitchenNote('sam', 'yes').text,
    ]);
    expect(player.state.lines.sam!.timer.stoppedAt).toBe(player.now);
    player.until(isAt('answered'));
    expect(player.texts.slice(-3)).toEqual(samEnds('yes', 'byText'));
  });

  it.each(['board', 'missed'] as const)('calls Sam back from the %s', (page) => {
    const player = missed();
    if (page === 'missed') player.tap({ type: 'openMissed' });
    expect(player.chat?.status).toBe(page === 'missed' ? 'Waiting for an answer' : 'Call ended');
    player.tap(call()).wait(3_000);
    expect(player.texts[player.texts.length - 1]).toBe(calledBack('sam').text);
    expect(player.missed).toEqual(['sam']); // until the call ends
    player.tap({ type: 'endCall' }).tap({ type: 'noOrder' }).wait(3_100);
    expect(player.state).toMatchObject({ card: null, page, missed: [] });
    expect(player.scene.controls).toEqual(['tryAnother', 'startOver']);
  });

  it('skips to 7:06 PM: one chime, two more questions, later tickets', () => {
    const player = missed();
    player.sounds = [];
    player.tap({ type: 'skip' }).wait(30 * 60_000);
    expect(player.sounds).toEqual(['chime']);
    expect(player.missed).toEqual(['sam', 'nina', 'ben']);
    const tickets = ticketsAt(skippedTime()).map((ticket) => ticket.id);
    expect(tickets).toEqual([1054, 1056, 1055, 1057, 1058, 1059]);
    expect(player.scene.controls).toEqual(['tryAnother', 'startOver']);
  });

  it('chimes once more by itself after 10 minutes, only while something is missed', () => {
    const waiting = missed();
    waiting.sounds = [];
    waiting.wait(9 * 60_000);
    expect(waiting.sounds).toEqual([]);
    waiting.wait(20 * 60_000);
    expect(waiting.sounds).toEqual(['chime']);

    const answered = missed().tap(answer('yes')).until(isAt('answered'));
    answered.sounds = [];
    expect(answered.wait(20 * 60_000).sounds).toEqual([]);
  });

  it('answers and undoes in the rows, with the chat of that caller', () => {
    const player = skipped().tap({ type: 'openMissed' });
    const { messages } = player.state.lines.sam!;
    expect(player.chat?.caller).toBe('sam');

    player.tap(answer('yes', 'nina')).wait(500);
    expect(player.state.missed[1].reply).toMatchObject({ name: 'sending', answer: 'yes' });
    expect(player.state.card).toBeNull();
    expect(player.chat).toMatchObject({ caller: 'nina', status: 'Waiting for an answer' });
    player.tap(undo('nina')).wait(10_000);
    expect(player.missed).toEqual(['sam', 'nina', 'ben']);
    expect(player.textsWith('nina')).toEqual(textsOf(OPENINGS.nina));

    player.tap(no('nina'));
    expect(player.state.missed[1].reply).toEqual({ name: 'options' });
    player.tap(answer('fewer', 'nina')).wait(3_100);
    expect(player.missed).toEqual(['sam', 'ben']);
    player.tap(call('ben')).tap({ type: 'endCall' }).tap({ type: 'noOrder' }).wait(3_100);
    expect(player.missed).toEqual(['sam']);
    expect(player.state.lines.sam!.messages).toBe(messages);
    expect(player.state.page).toBe('missed');
  });

  it('opens the options in one row at a time, and closes them on the way out', () => {
    const player = skipped().tap({ type: 'openMissed' }).tap(no('nina')).tap(no('ben'));
    expect(player.state.missed.map(({ reply }) => reply?.name)).toEqual([
      undefined,
      undefined,
      'options',
    ]);
    player.tap({ type: 'closeMissed' });
    expect(player.state.missed.every(({ reply }) => reply === undefined)).toBe(true);
  });

  it('can answer several rows within the same 3 seconds', () => {
    const player = skipped().tap({ type: 'openMissed' });
    player.tap(answer('yes')).wait(400).tap(answer('yes', 'nina')).wait(400).tap(undo());
    player.tap(answer('yes', 'ben')).wait(3_100);
    expect(player.missed).toEqual(['sam']);
    player.wait(20_000);
    for (const id of ['nina', 'ben'] as const) {
      expect(player.textsWith(id).slice(-3)).toEqual(textsOf(endingOf(id, 'yes', 'byText')));
    }
  });

  it('says how many in the bar, and only names the last one', () => {
    const player = skipped();
    const callers = () => (player.scene.tablet.bar as { callers?: CallerId[] }).callers;
    expect(callers()).toEqual(['sam', 'nina', 'ben']);
    player.tap({ type: 'openMissed' }).tap(answer('yes')).tap({ type: 'closeMissed' });
    expect(callers()).toEqual(['nina', 'ben']); // Sam is being answered
    player.wait(20_000).tap({ type: 'openMissed' }).tap(answer('yes', 'nina')).wait(20_000);
    expect(callers()).toEqual(['ben']);
  });

  it('can be emptied from the list, which stays open', () => {
    const player = skipped().tap({ type: 'openMissed' });
    for (const caller of ['sam', 'nina', 'ben'] as const) {
      player.tap(answer('yes', caller)).wait(3_100);
    }
    expect(player.state).toMatchObject({ page: 'missed', missed: [], card: null });
    player.tap({ type: 'closeMissed' }).tap({ type: 'openMissed' });
    expect(player.state.page).toBe('board');
  });

  const skippedTime = () => kitchenTime(skipped().state.kitchen, 0);
});

describe('going again', () => {
  it('Try another answer returns to a fresh question', () => {
    const player = asked();
    const callTimeWhenAsked = player.now;
    player.until(isAt('missed')).until(hasEnded).tap({ type: 'skip' }).tap({ type: 'openMissed' });
    player.tap({ type: 'tryAnother' });
    expect(player.card).toBe('question');
    expect(player.timeLeft).toBe(TIMING.answerWindow);
    expect(player.texts).toEqual(textsOf(OPENINGS.sam));
    expect(player.state).toMatchObject({ missed: [], page: 'board', hasSkipped: false });
    const callTime = player.now - player.state.lines.sam!.timer.startedAt;
    expect(Math.abs(callTime - callTimeWhenAsked)).toBeLessThanOrEqual(16); // one frame
  });

  it('Start over goes back to the beginning', () => {
    const player = asked().tap(answer('yes')).until(isAt('answered')).tap({ type: 'startOver' });
    expect(player.state).toBe(INITIAL);
  });
});

describe('an allergy question', () => {
  const askedByMaya = () => watch('allergy').until(isAt('waiting', 'maya'));

  it('answers from the menu first, without interrupting the kitchen', () => {
    const player = watch('allergy').until(({ lines }) => lines.maya!.messages.length === 2);
    expect(player.scene.tablet).toMatchObject({ card: null, bar: { kind: 'talking' } });
    expect(player.scene.caption.body).toContain('nobody in the kitchen is interrupted');
    player.until(isAt('waiting', 'maya'));
    expect(player.textsWith('maya')).toEqual(textsOf(OPENINGS.maya));
  });

  it.each(['yes', 'no'] as const)('says nothing about %s before the second tap', (id) => {
    const player = askedByMaya().tap(answer(id, 'maya')).wait(120_000);
    expect(player.card).toBe('confirm');
    expect(player.textsWith('maya').at(-1)).toBe(CHAT.toBeConfirmed.text);
    player.tap({ type: 'confirm' });
    expect(player.scene.tablet.card).toBeNull();
    player.until(isAt('answered', 'maya'));
    expect(player.textsWith('maya').slice(-3)).toEqual([
      kitchenConfirmed.text,
      ...textsOf(endingOf('maya', id, 'onCall')),
    ]);
  });

  it('never says the fries are free of sesame', () => {
    for (const told of ['onCall', 'byText'] as const) {
      const [said] = textsOf(endingOf('maya', 'no', told));
      expect(said).toContain("aren't cooked in the same oil");
      expect(said).not.toMatch(/sesame|safe|allerg/i);
    }
  });

  it('goes back to the question, with time to read it again', () => {
    const player = askedByMaya().wait(18_000).tap(answer('yes', 'maya')).wait(5_000);
    player.tap({ type: 'goBack' });
    expect(player.card).toBe('question');
    expect(player.timeLeft).toBe(TIMING.minAfterReturn);
    expect(player.textsWith('maya')).toEqual(textsOf(OPENINGS.maya));
  });

  it.each([
    ['when time runs out', undefined],
    ['with Text her later', { type: 'textLater', caller: 'maya' }],
  ] as const)('goes to Missed %s, without asking her to hold', (_, tap) => {
    const player = askedByMaya();
    if (tap) player.tap(tap);
    player.until(isAt('missed', 'maya')).wait(20_000);
    expect(player.textsWith('maya').slice(-2)).toEqual(textsOf(stillBusy('maya')));
    expect(player.textsWith('maya')).not.toContain(CHAT.askToHold.text);
    expect(player.missed).toEqual(['maya']);
    expect(player.scene.controls).toEqual(['tryAnother', 'startOver']);
  });

  it.each(['board', 'missed'] as const)('still needs the second tap from the %s', (page) => {
    const player = askedByMaya().until(isAt('missed', 'maya')).wait(20_000);
    if (page === 'missed') player.tap({ type: 'openMissed' });
    player.tap(answer('no', 'maya')).wait(60_000);
    expect(player.card).toBe('confirm');
    player.tap({ type: 'goBack' });
    expect(player.state).toMatchObject({ card: null, page });
    player.tap(answer('no', 'maya')).tap({ type: 'confirm' }).until(isAt('answered', 'maya'));
    expect(player.missed).toEqual([]);
    expect(player.textsWith('maya').slice(-2)).toEqual(textsOf(endingOf('maya', 'no', 'byText')));
  });

  it('can be answered on the phone, and there is no order to save', () => {
    const player = askedByMaya().tap(call('maya')).wait(4_000).tap({ type: 'endCall' });
    expect(player.scene.tablet).toMatchObject({ card: null, bar: undefined });
    expect(player.scene.controls).toEqual(['tryAnother', 'startOver']);
  });
});

describe('two calls at once', () => {
  const asking = () => watch('twoCalls').until(isAt('waiting'));
  const isDanaAsked = isAt('waiting', 'dana');

  it('shows Sam first, and Dana next, without starting her 20 seconds', () => {
    const player = asking().wait(15_000);
    expect(player.scene.tablet.card).toMatchObject({ caller: 'sam', next: 'dana' });
    expect(callOf(player.state, 'dana')).toBe('next');
    player.tap(answer('yes')).wait(1_000);
    expect(player.scene.tablet.card).toMatchObject({ screen: 'sending', next: 'dana' });
    expect(player.chat).toMatchObject({ caller: 'dana', status: 'On hold' });
    player.until(isDanaAsked);
    expect(player.timeLeft).toBeGreaterThan(TIMING.answerWindow - 20);
  });

  it.each<[string, (player: Player) => void]>([
    ['yes', (player) => player.tap(answer('yes'))],
    ['an offer', (player) => player.tap(no()).tap(answer('later'))],
    ["can't do it", (player) => player.tap(no()).tap(answer('cannot'))],
    ['taking the call', (player) => player.tap(call()).tap({ type: 'endCall' }).tap(answer('yes'))],
    ['no answer', () => {}],
  ])("asks about Dana after %s, and finishes Sam's call too", (_, act) => {
    const player = asking();
    act(player);
    player.until(isDanaAsked);
    expect(player.scene.tablet.card).toMatchObject({ screen: 'question', caller: 'dana' });
    expect(player.textsWith('dana').at(-1)).toBe(CHAT.yourTurn.text);
    player.wait(1_100).tap(answer('yes', 'dana')).wait(30_000);
    expect(callOf(player.state, 'dana')).toBe('answered');
    expect(['answered', 'missed']).toContain(callOf(player.state));
    expect(player.scene.controls).toEqual(['tryAnother', 'startOver']);
  });

  it("ignores a tap meant for Sam, for one second after Dana's question comes up", () => {
    const player = asking().tap(answer('yes')).until(isDanaAsked);
    const tapAll = () =>
      player.tap(answer('yes', 'dana')).tap(no('dana')).tap(call('dana')).tap(answer('yes'));
    tapAll().wait(900);
    tapAll();
    expect(player.card).toBe('question');
    player.wait(100).tap(answer('yes', 'dana'));
    expect(player.card).toBe('sending');
  });

  it('waits while someone is choosing for Sam, and after Undo', () => {
    const player = asking().tap(answer('yes')).wait(2_900).tap(undo()).wait(5_000);
    expect(player.scene.tablet.card).toMatchObject({ screen: 'question', caller: 'sam' });
    player.tap(no()).wait(60_000);
    expect(player.scene.tablet.card).toMatchObject({ screen: 'options', caller: 'sam' });
    expect(callOf(player.state, 'dana')).toBe('next');
  });

  it('can miss both', () => {
    const player = asking().wait(150_000);
    expect(player.missed).toEqual(['sam', 'dana']);
    expect(player.scene.controls).toEqual(['tryAnother', 'startOver']);
  });
});

describe('too many alerts', () => {
  it('lets the AI answer Leo when the owner agrees, without a sound', () => {
    const player = watch('alerts').wait(60_000);
    expect(player.scene).toMatchObject({
      beside: 'answersThisWeek',
      tablet: { card: { screen: 'suggestion' } },
    });
    player.tap({ type: 'remember', always: true }).until(isAt('answered', 'leo'));
    expect(player.textsWith('leo')).toEqual(textsOf(LEO_ANSWERED_BY_AI));
    expect(player.sounds).toEqual([]);
    expect(player.scene.controls).toEqual(['tryAnother', 'startOver']);
  });

  it.each(['yes', 'no'] as const)('asks the kitchen again if not, which says %s', (id) => {
    const player = watch('alerts').tap({ type: 'remember', always: false });
    player.until(isAt('waiting', 'leo'));
    expect(player.sounds).toEqual(['chime']);
    player.tap(id === 'yes' ? answer('yes', 'leo') : no('leo')).until(isAt('answered', 'leo'));
    expect(player.textsWith('leo').slice(-2)).toEqual(textsOf(endingOf('leo', id, 'onCall')));
    player.tap({ type: 'tryAnother' });
    expect(player.card).toBe('suggestion');
  });
});

describe('nobody taps in time', () => {
  it('starts just before the big timer', () => {
    const player = watch('nobodyTaps');
    expect(player.timeLeft).toBe(TIMING.nobodyTapsFrom);
    player.wait(90_000);
    expect(player.missed).toEqual(['sam']);
    expect(player.scene.controls).toEqual(['skip', 'tryAnother', 'startOver']);
  });
});

describe('any tapping at all', () => {
  const CALLER_IDS = Object.keys(CALLERS) as CallerId[];
  const ANSWERS: AnswerId[] = ['yes', 'no', ...OFFERS];
  const STORIES: Story[] = ['call', 'nobodyTaps', 'allergy', 'twoCalls', 'alerts'];
  const ACTIONS: Action[] = [
    ...STORIES.map((story): Action => ({ type: 'start', story })),
    ...CALLER_IDS.flatMap((caller) => [
      ...ANSWERS.map((id) => answer(id, caller)),
      no(caller),
      call(caller),
      undo(caller),
    ]),
    ...[true, false].map((always): Action => ({ type: 'remember', always })),
    ...CALLER_IDS.map((caller): Action => ({ type: 'textLater', caller })),
    ...(
      [
        'endCall',
        'hold',
        'textMe',
        'openMissed',
        'closeMissed',
        'skip',
        'confirm',
        'goBack',
        'change',
        'noOrder',
      ] as const
    ).map((type) => ({ type })),
  ];

  const RESTARTS: Action[] = [{ type: 'tryAnother' }, { type: 'startOver' }];

  it('never sends two answers, gets stuck, or runs out of order', () => {
    let seed = 7;
    const random = () => (seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647;
    const starts = [
      () => new Player(),
      askingSam,
      missed,
      skipped,
      () => watch('allergy').until(isAt('waiting', 'maya')),
      () => watch('twoCalls').until(isAt('waiting')),
      () => watch('alerts'),
    ];
    const answers = new Set([
      ...CALLER_IDS.flatMap((id) =>
        ANSWERS.flatMap((choice) => {
          const isOrder = CALLERS[id].about.kind === 'order';
          return !isOrder && OFFERS.includes(choice) ? [] : [kitchenNote(id, choice).text];
        }),
      ),
      kitchenConfirmed.text,
      kitchenSaved.text,
    ]);
    const seen = new Set<string>();

    for (let run = 0; run < 700; run++) {
      const player = starts[run % starts.length]();
      for (let i = 0; i < 80; i++) {
        player.now += random() < 0.6 ? random() * 200 : random() * 6_000;
        const actions = random() < 0.02 ? RESTARTS : ACTIONS;
        player.tap(actions[Math.floor(random() * actions.length)]);
        const { state } = player;
        expect(nextMoment(state)).toBeGreaterThan(player.now);
        expect(new Set(player.missed).size).toBe(player.missed.length);
        const lines = Object.entries(state.lines) as [CallerId, CallState['lines']['sam']][];
        for (const [id, line] of lines) {
          const { call, queue } = line!;
          seen.add([id, call.name, state.card?.name ?? 'no card', state.page].join());
          const texts = player.textsWith(id);
          expect(texts.filter((text) => answers.has(text)).length).toBeLessThanOrEqual(1);
          expect(new Set(texts).size).toBe(texts.length);
          expect(queue.every((step, n) => n === 0 || step.at >= queue[n - 1].at)).toBe(true);
          expect(player.missed.includes(id)).toBe(call.name === 'missed');
        }
        expect(lines.filter(([, line]) => line!.call.name === 'waiting').length).toBeLessThan(2);
        expect(() => player.scene).not.toThrow();
      }

      // Left alone, it always reaches a place with a way out.
      const leaveAlone = () => {
        player.now += 120_000;
        player.tap({ type: 'hold' });
      };
      if (player.state.story === null) player.tap({ type: 'start' });
      for (let i = 0; i < 6; i++) {
        const { card } = player.state;
        if (card?.name === 'suggestion') player.tap({ type: 'remember', always: true });
        if (card?.name === 'confirm') player.tap({ type: 'confirm' });
        if (card?.name === 'options') player.tap(answer('cannot', card.caller));
        if (card?.name === 'onCall') player.tap({ type: 'endCall' });
        if (card?.name === 'change') player.tap({ type: 'goBack' });
        if (player.card === 'afterCall') player.tap({ type: 'noOrder' });
        leaveAlone();
      }
      expect(player.scene.controls).toContain('startOver');
    }
    expect([...seen].some((state) => state.includes(',change,'))).toBe(true);
    expect([...seen]).toEqual(
      expect.arrayContaining([
        'sam,waiting,options,board',
        'sam,missed,options,board',
        'sam,missed,onCall,missed',
        'sam,missed,afterCall,board',
        'sam,telling,no card,missed',
        'sam,called,no card,board',
        'maya,waiting,confirm,board',
        'maya,missed,confirm,missed',
        'dana,next,sending,board',
        'leo,answered,no card,board',
      ]),
    );
  }, 30_000); // thousands of taps, so it needs longer on a busy computer
});
