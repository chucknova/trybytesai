import {
  CalendarBlankIcon,
  CheckCircleIcon,
  PhoneCallIcon,
  PhoneIcon,
} from '@phosphor-icons/react';
import { AnimatePresence, m } from 'motion/react';
import { useRef, useState, type ReactNode } from 'react';
import { kitchenTime } from '../clock/timers';
import { useClock } from '../clock/useClock';
import { MOTION } from '../config/timing';
import {
  answerOf,
  CALLERS,
  orderLine,
  sendingLine,
  type CallerId,
  type OfferId,
} from '../data/callers';
import { ANSWERS_THIS_WEEK } from '../data/chats';
import { useFocusFollowsScreen } from '../hooks/useFocusFollowsScreen';
import { isReduced } from '../motion/reduced';
import type { Act } from '../flow/useCall';
import type { CardView, TabletView } from '../scene';
import { AskCard, type Leaving, type Place } from './AskCard';
import { BarSlot } from './BarSlot';
import { CallLength, CallTime } from './CallTime';
import { Countdown, UndoLine } from './Countdown';
import { GrowCard } from './GrowCard';
import { KitchenButton } from './KitchenButton';
import { missedButtonId } from './MissedAnswers';
import { MissedButton } from './MissedButton';
import { MissedList } from './MissedList';
import { NextCaller } from './NextCaller';
import { OrdersBoard } from './OrdersBoard';
import './TabletScreen.css';

const placeOf = (card: CardView | null): Place => {
  if (!card) return { name: 'board' };
  if (card.screen === 'suggestion') return { name: 'suggestion' };
  const isAsking = card.screen === 'question' || card.screen === 'options';
  return { name: isAsking ? 'ask' : card.screen, caller: card.caller };
};

interface TabletScreenProps {
  view: TabletView;
  act: Act;
  /** In full screen, the buttons that are otherwise under the chat. */
  viewerButtons?: ReactNode;
}

export function TabletScreen({ view, act, viewerButtons }: TabletScreenProps) {
  const { card, clock, page, missed, answered, reminders } = view;
  const place = placeOf(card);
  const placeKey = `${place.name}-${place.caller}`;
  const now = useClock((moment) => kitchenTime(clock, moment));

  // Where we came from decides how the next card arrives.
  const [trail, setTrail] = useState<{ key: string; place: Place; from?: Place }>({
    key: placeKey,
    place,
  });
  if (trail.key !== placeKey) setTrail({ key: placeKey, place, from: trail.place });

  // Under a card, the board keeps its last bar, so nothing moves behind it.
  const [lastBar, setLastBar] = useState(view.bar);
  if (view.bar && view.bar !== lastBar) setLastBar(view.bar);
  const bar = view.bar ?? (card ? lastBar : undefined);

  const isListOpen = page === 'missed';
  const leaving: Leaving = { to: place, missed: missed.map(({ caller }) => caller) };

  const root = useRef<HTMLDivElement>(null);
  useFocusFollowsScreen(root, card ? `${card.screen}-${place.caller}` : page, leaving.missed);

  return (
    <div className="tablet-root" ref={root}>
      <div
        className="tablet-board"
        role="group"
        aria-label="Orders"
        tabIndex={-1}
        data-surface="board"
        inert={card !== null || isListOpen}
      >
        <OrdersBoard
          now={now}
          viewerButtons={viewerButtons}
          missed={
            <MissedButton
              count={missed.length}
              reminders={reminders}
              onTap={() => act({ type: 'openMissed' })}
            />
          }
          bar={<BarSlot bar={bar} covered={card !== null || isListOpen} act={act} />}
        />
      </div>
      <AnimatePresence initial={false}>
        {isListOpen && (
          <m.div
            key="missed"
            className="tablet-list"
            role="group"
            aria-label="Missed questions"
            tabIndex={-1}
            data-surface="missed"
            inert={card !== null}
            variants={{
              closed: { x: '100%', opacity: isReduced ? 0 : 1, transition: MOTION.listSlide },
              open: { x: 0, opacity: 1, transition: MOTION.listSlide },
            }}
            initial="closed"
            animate="open"
            exit="closed"
          >
            <MissedList missed={missed} answered={answered} now={now} act={act} />
          </m.div>
        )}
      </AnimatePresence>
      <m.div
        className="tablet-dim"
        initial={false}
        animate={{ opacity: card ? MOTION.dim : 0 }}
        transition={MOTION.edge}
      />
      <AnimatePresence initial={false} custom={leaving}>
        {card && <Card key={placeKey} card={card} from={trail.from} page={page} act={act} />}
      </AnimatePresence>
    </div>
  );
}

interface CardProps<View extends CardView> {
  card: View;
  from?: Place;
  page: TabletView['page'];
  act: Act;
}

function Card({ card, ...props }: CardProps<CardView>) {
  switch (card.screen) {
    case 'question':
    case 'options':
      return <AskCard view={card} from={props.from} act={props.act} />;
    case 'sending':
      return <Sending card={card} {...props} />;
    case 'confirm':
      return <Confirm card={card} {...props} />;
    case 'suggestion':
      return <Suggestion act={props.act} />;
    default:
      return <KitchenCall card={card} {...props} />;
  }
}

type View<Screen extends CardView['screen']> = Extract<CardView, { screen: Screen }>;

const isAsk = (place: Place | undefined, caller: CallerId) =>
  place?.name === 'ask' && place.caller === caller;

function Sending({ card, from, page, act }: CardProps<View<'sending'>>) {
  const { caller, answer, told, undoUntil, next } = card;
  const { firstName } = CALLERS[caller];
  const button = answer ? answerOf(caller, answer).button : 'No order';
  const headline = sendingLine(caller, answer, told);
  const isAfterCall = told === 'link';
  const choice = answer === 'yes' ? 'yes' : 'no';
  const missedButton = missedButtonId(page, caller, choice);
  const [cameFromAsk] = useState(isAsk(from, caller));
  const tapped = answer ?? 'noOrder';

  /** Back to the question, the bar or the row. Once the answer is sent, there is no way back. */
  const landing = ({ to, missed }: Leaving) => {
    if (isAfterCall) {
      if (to.name !== 'afterCall') return undefined;
      return answer === null || answer === 'yes' ? tapped : 'change';
    }
    if (isAsk(to, caller)) return choice;
    return to.name === 'board' && missed.includes(caller) ? missedButton : undefined;
  };

  return (
    <GrowCard
      source={isAfterCall || cameFromAsk ? tapped : missedButton}
      landing={landing}
      icon={CheckCircleIcon}
      status={isAfterCall ? 'Saving your answer' : 'Sending your answer'}
      next={next && <NextCaller caller={next} />}
      aside={<Countdown until={undoUntil} to="undo" />}
      headline={headline}
      answer={headline.endsWith(button) ? button : headline.split(' ').at(-1)}
      fact={
        answer === null
          ? "Wrong button? Undo it, or the order won't be saved."
          : `Wrong button? Undo it before the AI ${told === 'onCall' ? 'tells' : 'texts'} ${firstName}.`
      }
    >
      <div className="answer-row">
        <KitchenButton
          id="undo"
          label="Undo"
          shortcut="u"
          onTap={() => act({ type: 'undo', caller })}
        >
          <UndoLine until={undoUntil} />
        </KitchenButton>
      </div>
    </GrowCard>
  );
}

/** The second tap on an allergy answer. */
function Confirm({ card: { caller, answer }, from, page, act }: CardProps<View<'confirm'>>) {
  const { firstName, about } = CALLERS[caller];
  const missedButton = missedButtonId(page, caller, answer);
  const [source] = useState(isAsk(from, caller) ? answer : missedButton);
  if (about.kind !== 'allergy') return null;
  const { headline, says } = about.confirm[answer];

  const landing = ({ to, missed }: Leaving) => {
    if (isAsk(to, caller)) return answer;
    return to.name === 'board' && missed.includes(caller) ? missedButton : undefined;
  };

  return (
    <GrowCard
      source={source}
      landing={landing}
      icon={PhoneCallIcon}
      status={`You tapped ${answer === 'yes' ? 'Yes' : 'No'}`}
      aside="Not sent yet"
      headline={headline}
      size={124 / 148}
      fact={`The AI will say: "${says}"`}
    >
      <div className="answer-row answer-row--question">
        <KitchenButton
          id="confirm"
          label={`Tell ${firstName}`}
          primary
          onTap={() => act({ type: 'confirm' })}
        />
        <KitchenButton
          id="goBack"
          label="Go back"
          shortcut="b"
          onTap={() => act({ type: 'goBack' })}
        />
      </div>
    </GrowCard>
  );
}

/** While the kitchen talks to a caller, and what the tablet asks when they hang up. */
function KitchenCall({
  card,
  from,
  page,
  act,
}: CardProps<View<'onCall' | 'afterCall' | 'change'>>) {
  const { screen, caller, timer, calledBack } = card;
  const { name, firstName, question, onCall, about } = CALLERS[caller];
  const [cameFromAsk] = useState(isAsk(from, caller));
  const order = about.kind === 'order' ? about : undefined;
  const calendar = <CalendarBlankIcon size={32} weight="fill" aria-hidden />;
  const status = `You ${calledBack ? 'called' : 'talked to'} ${name}`;

  if (screen === 'onCall' || !order) {
    return (
      <GrowCard
        source={cameFromAsk ? 'takeCall' : missedButtonId(page, caller, 'call')}
        icon={PhoneIcon}
        status={`You're talking to ${name}`}
        aside={<CallTime timer={timer} />}
        headline={onCall.text}
        size={question.size}
        fact={
          <>
            {question.isBooking && calendar}
            {onCall.fact}
          </>
        }
      >
        <div className="answer-row">
          <KitchenButton
            id="endCall"
            label="End call"
            primary
            onTap={() => act({ type: 'endCall' })}
          />
        </div>
      </GrowCard>
    );
  }

  if (screen === 'afterCall') {
    return (
      <GrowCard
        source="endCall"
        icon={PhoneIcon}
        status={status}
        aside={<CallLength timer={timer} />}
        headline={`Did ${firstName}\nplace the order?`}
        fact={
          <>
            {calendar}
            {orderLine(order.order)}
          </>
        }
      >
        <div className="answer-row answer-row--question answer-row--stack">
          <KitchenButton
            id="yes"
            label="Yes, save it"
            primary
            shortcut="y"
            onTap={() => act({ type: 'answer', caller, answer: 'yes' })}
          />
          <KitchenButton id="change" label="Change it" onTap={() => act({ type: 'change' })} />
          <KitchenButton
            id="noOrder"
            label="No order"
            shortcut="n"
            onTap={() => act({ type: 'noOrder' })}
          />
        </div>
      </GrowCard>
    );
  }

  const offer = (answer: OfferId) => (
    <KitchenButton
      id={answer}
      label={answerOf(caller, answer).button}
      onTap={() => act({ type: 'answer', caller, answer })}
    />
  );
  return (
    <GrowCard
      source="change"
      landing={({ to }) => (to.name === 'afterCall' ? 'change' : undefined)}
      icon={PhoneIcon}
      status={status}
      aside={<CallLength timer={timer} />}
      headline="What changed?"
      lines={1}
      fact={order.asked}
    >
      <div className="answer-row answer-row--option">
        {offer('later')}
        {offer('evenLater')}
      </div>
      <div className="answer-row answer-row--option">
        {offer('fewer')}
        <KitchenButton
          id="goBack"
          label="Go back"
          shortcut="b"
          onTap={() => act({ type: 'goBack' })}
        />
      </div>
    </GrowCard>
  );
}

/** After closing: the AI asks the owner if it may answer something by itself. */
function Suggestion({ act }: { act: Act }) {
  const { answer, times } = ANSWERS_THIS_WEEK;
  return (
    <GrowCard
      icon={CheckCircleIcon}
      status="A suggestion for the owner"
      aside="10:42 PM, after closing"
      isLongStatus
      headline={'Always say yes to no\nonions in the kofta?'}
      size={132 / 148}
      fact={
        <>
          <span className="evidence" role="img" aria-label={answer}>
            {times.map((time) => (
              <CheckCircleIcon key={time} size={40} weight="fill" aria-hidden />
            ))}
          </span>
          The kitchen said yes all {times.length} times this week
        </>
      }
    >
      <div className="answer-row answer-row--stack">
        <KitchenButton
          id="remember"
          label="Yes, remember it"
          primary
          shortcut="y"
          onTap={() => act({ type: 'remember', always: true })}
        />
        <KitchenButton
          id="keepAsking"
          label="Keep asking"
          shortcut="n"
          onTap={() => act({ type: 'remember', always: false })}
        />
      </div>
    </GrowCard>
  );
}
