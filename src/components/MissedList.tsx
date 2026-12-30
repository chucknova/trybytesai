import { CheckCircleIcon } from '@phosphor-icons/react';
import { AnimatePresence, animate, m, useIsPresent, useMotionValue } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { MOTION } from '../config/timing';
import {
  answerOf,
  CALLERS,
  listOf,
  orderLine,
  sendingLine,
  type AnswerId,
  type CallerId,
} from '../data/callers';
import type { MissedQuestion, Reply } from '../flow/call';
import type { Act } from '../flow/useCall';
import { useScreen } from '../layout/screen';
import type { ClockTime } from '../lib/time';
import { isReduced } from '../motion/reduced';
import { useHasMounted } from '../motion/useHasMounted';
import { Countdown } from './Countdown';
import { MissedAnswers, missedButtonId } from './MissedAnswers';
import { PressButton } from './PressButton';
import { RollingNumber } from './RollingNumber';
import { TopBar } from './TopBar';
import './MissedList.css';

interface MissedListProps {
  missed: MissedQuestion[];
  /** Everyone who got an answer, for when the list is empty. */
  answered: CallerId[];
  now: ClockTime;
  act: Act;
}

/** Every question nobody answered in time, oldest first. */
export function MissedList({ missed, answered, now, act }: MissedListProps) {
  const { row } = useScreen();
  const isEmpty = missed.length === 0;
  const close = () => act({ type: 'closeMissed' });
  const list = useRef<HTMLDivElement>(null);
  useFocusAfterRow(list, missed.length);

  const tops: number[] = [];
  let bottom = 0;
  const heights = missed.map(({ reply }) =>
    reply?.name === 'options' ? row.optionsHeight : row.height,
  );
  for (const height of heights) {
    tops.push(bottom);
    bottom += height + row.gap;
  }

  return (
    <div className="missed-list" ref={list}>
      <TopBar
        title="Missed questions"
        count={
          isEmpty ? (
            'Everyone has an answer'
          ) : (
            <>
              <RollingNumber value={missed.length} /> waiting for an answer
            </>
          )
        }
        now={now}
      >
        {!isEmpty && (
          <PressButton className="top-bar__button" onTap={close} vibrate>
            Back to orders
          </PressButton>
        )}
      </TopBar>
      <div className="missed-list__body">
        <m.p
          className="missed-list__hint"
          initial={false}
          animate={{ opacity: isEmpty ? 0 : 1 }}
          transition={MOTION.labelFade}
          aria-hidden={isEmpty}
        >
          Call them, or tap Yes or No and the AI will text them.
        </m.p>
        <ul className="missed-list__rows" style={{ height: bottom - row.gap }}>
          <AnimatePresence initial={false}>
            {missed.map((question, index) => (
              <Row
                key={question.caller}
                {...question}
                index={index}
                top={tops[index]}
                height={heights[index]}
                now={now}
                act={act}
              />
            ))}
          </AnimatePresence>
        </ul>
        {isEmpty && (
          <m.div
            className="missed-list__empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={MOTION.rowsClose}
          >
            <span className="missed-list__check">
              <CheckCircleIcon size={64} weight="fill" aria-hidden />
            </span>
            <h2 className="missed-list__nothing">Nothing missed</h2>
            <p className="missed-list__answered">
              {listOf(answered.map((id) => CALLERS[id].firstName))}
              {answered.length > 2 ? ' all' : ''} got an answer.
            </p>
            <PressButton className="missed-list__back" growId="backToOrders" onTap={close} vibrate>
              Back to orders
            </PressButton>
          </m.div>
        )}
      </div>
    </div>
  );
}

interface RowProps extends MissedQuestion {
  index: number;
  top: number;
  height: number;
  now: ClockTime;
  act: Act;
}

function Row({ caller, at, reply, index, top, height, now, act }: RowProps) {
  const y = useMotionValue(0);
  const last = useRef({ index, top });
  const isPresent = useIsPresent();
  const hasMounted = useHasMounted();
  const row = useRef<HTMLLIElement>(null);
  useFocusInRow(row, caller, reply);

  // When a row above has gone or changed height, this one moves from where it was.
  useLayoutEffect(() => {
    const moved = last.current.top - top;
    const hasFewerAbove = last.current.index !== index;
    last.current = { index, top };
    if (moved === 0 || isReduced) return;
    y.jump(y.get() + moved);
    animate(y, 0, hasFewerAbove ? MOTION.rowsClose : MOTION.settle);
  }, [index, top, y]);

  const isSending = reply?.name === 'sending';
  return (
    <m.li
      ref={row}
      className="missed-row"
      inert={!isPresent}
      style={{ top, height, y }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={MOTION.rowsClose}
    >
      <m.div
        className="missed-row__sending"
        initial={false}
        animate={{ opacity: isSending ? 1 : 0 }}
        transition={MOTION.cardFade}
      />
      <m.div
        key={reply?.name ?? 'question'}
        className="missed-row__content"
        initial={hasMounted.current ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={MOTION.cardFade}
      >
        {isSending && (
          <span className="missed-row__check">
            <CheckCircleIcon size={42} weight="fill" aria-hidden />
          </span>
        )}
        <RowText caller={caller} reply={reply} minutes={now - at} />
        <MissedAnswers page="missed" caller={caller} reply={reply} act={act} />
      </m.div>
    </m.li>
  );
}

function RowText({ caller, reply, minutes }: { caller: CallerId; reply?: Reply; minutes: number }) {
  const { name, question, about } = CALLERS[caller];
  let when: ReactNode = minutes > 0 ? `${minutes} min ago` : 'Just now';
  let title = question.line;
  let fact = question.shortFact;
  if (reply?.name === 'options') {
    title = 'What could work?';
    if (about.kind === 'order') fact = about.askedShort;
  }
  if (reply?.name === 'sending') {
    when = <Countdown until={reply.undoUntil} to="undo" />;
    title = sendingLine(caller, reply.answer, 'byText').replace('\n', ' ');
    fact = sentFact(caller, reply.answer);
  }
  return (
    <div className="missed-row__text">
      <p className="missed-row__who">
        <span className="missed-row__name">{name}</span>
        <span className="missed-row__when">{when}</span>
      </p>
      <h2 className="missed-row__question">{title}</h2>
      <p className="missed-row__fact">{fact}</p>
    </div>
  );
}

/** The order they would get, or what they asked for when there is none. */
function sentFact(caller: CallerId, answer: AnswerId) {
  const { order } = answerOf(caller, answer);
  return order ? orderLine(order) : CALLERS[caller].question.line;
}

/** When an answered row leaves with the focus in it, the next button in the list gets it. */
function useFocusAfterRow(list: RefObject<HTMLElement | null>, count: number) {
  const before = useRef(count);
  useEffect(() => {
    const isFewer = count < before.current;
    before.current = count;
    const focused = document.activeElement;
    const isLost = !focused || focused === document.body || focused.closest('[inert]') !== null;
    if (!isFewer || !isLost || list.current!.closest('[inert]')) return;
    [...list.current!.querySelectorAll<HTMLElement>('.missed-list__body button')]
      .find((button) => !button.closest('[inert]'))
      ?.focus({ preventScroll: true });
  }, [list, count]);
}

/** The tapped button goes when the row changes, so the focus moves to what replaces it. */
function useFocusInRow(row: RefObject<HTMLLIElement | null>, caller: CallerId, reply?: Reply) {
  const now = reply?.name;
  const before = useRef(now);
  useEffect(() => {
    const previous = before.current;
    if (previous === now) return;
    before.current = now;
    if (now === undefined && previous === 'options') return; // another row was opened
    const next = now === 'sending' ? 'undo' : now === 'options' ? 'later' : 'yes';
    // On a phone the row may have grown past the edge of the screen.
    row.current?.scrollIntoView({
      block: 'nearest',
      behavior: isReduced ? 'auto' : 'smooth',
    });
    row.current
      ?.querySelector<HTMLElement>(`[data-grow="${missedButtonId('missed', caller, next)}"]`)
      ?.focus({ preventScroll: true });
  }, [row, caller, now]);
}
