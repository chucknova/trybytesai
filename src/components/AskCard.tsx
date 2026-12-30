import { CalendarBlankIcon, ChatTextIcon, PhoneCallIcon } from '@phosphor-icons/react';
import {
  animate,
  m,
  useMotionValue,
  usePresence,
  usePresenceData,
  useTransform,
} from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MOTION } from '../config/timing';
import { useClock } from '../clock/useClock';
import { answerOf, CALLERS, OFFERS, oneLine, type CallerId } from '../data/callers';
import type { Act } from '../flow/useCall';
import { useScreen, type Screen } from '../layout/screen';
import { fitBox, mixBox, ramp, type Box } from '../motion/box';
import { isReduced } from '../motion/reduced';
import { flip, useFlip } from '../motion/useFlip';
import { statusLine, type CardView } from '../scene';
import { TimeBar, TimeToAnswer } from './Countdown';
import { Headline } from './Headline';
import { KitchenButton } from './KitchenButton';
import { Line } from './Line';
import { NextCaller } from './NextCaller';
import { TimerPanel } from './TimerPanel';
import './CallCard.css';

export type CardName = 'board' | 'ask' | Exclude<CardView['screen'], 'question' | 'options'>;

/** What the tablet shows, and who it is about. */
export interface Place {
  name: CardName;
  caller?: CallerId;
}
type AskView = Extract<CardView, { screen: 'question' | 'options' }>;

/** What a card can tell when it leaves: what comes next, and who is still waiting. */
export interface Leaving {
  to: Place;
  missed: CallerId[];
}

interface AskCardProps {
  view: AskView;
  /** What the tablet showed before. Undefined when there was nothing before it. */
  from?: Place;
  act: Act;
}

const SQUARE = [0, 0, 0, 0];

/** The orange around the card: the whole screen, with a rounded hole. */
function edgePath({ width, height, edge, edgeRadius: r }: Screen) {
  const right = width - edge;
  const bottom = height - edge;
  const corner = `A${r} ${r} 0 0 1`;
  return `path(evenodd, 'M0 0H${width}V${height}H0ZM${edge + r} ${edge}H${right - r}${corner} ${right} ${edge + r}V${bottom - r}${corner} ${right - r} ${bottom}H${edge + r}${corner} ${edge} ${bottom - r}V${edge + r}${corner} ${edge + r} ${edge}Z')`;
}

/** The question from the caller, and the other times and amounts the kitchen can offer. */
export function AskCard({ view, from, act }: AskCardProps) {
  const { wait } = view;
  const screen = useScreen();
  const { width, height, edge: edgeSize } = screen;
  const caller = CALLERS[view.caller];
  const showPanel =
    view.screen === 'question' && (view.wait.stage !== 'first' || view.wait.bigTimer);
  // The edge means someone is on the phone, so it goes when they hang up.
  const hasEdge = wait !== undefined && !showPanel;
  const [isPresent, remove] = usePresence();
  const to = (usePresenceData() as Leaving).to.name;

  // Once shown, these stay: the panel, and the white that shows when the edge goes.
  const [hasPanel, setHasPanel] = useState(showPanel);
  if (showPanel && !hasPanel) setHasPanel(true);
  const [hasBackdrop, setHasBackdrop] = useState(!hasEdge);
  if (!hasEdge && !hasBackdrop) setHasBackdrop(true);

  // From the board, or from the answer to the caller before.
  const arrives = from !== undefined && (from.name === 'board' || from.caller !== view.caller);
  const edge = useMotionValue(arrives || !hasEdge ? 0 : 1);
  const rise = useMotionValue(arrives ? 1 : 0);
  const card = useMotionValue(arrives ? 0 : 1);
  const content = useMotionValue(from === undefined || arrives ? 1 : 0);
  const panel = useMotionValue(showPanel ? 1 : 0);

  // At 0 the edge is just outside the screen, so it grows inward from the bezel.
  const outsideX = isReduced ? 1 : width / (width - 2 * edgeSize);
  const outsideY = isReduced ? 1 : height / (height - 2 * edgeSize);
  const edgeX = useTransform(edge, [0, 1], [outsideX, 1]);
  const edgeY = useTransform(edge, [0, 1], [outsideY, 1]);
  const edgeOpacity = useTransform(edge, (value) => (isReduced ? value : value < 0.01 ? 0 : 1));
  const cardY = useTransform(rise, [0, 1], [0, MOTION.cardRise]);
  const panelX = useTransform(panel, [0, 1], [isReduced ? 0 : screen.panel.width, 0]);
  const panelOpacity = useTransform(panel, (value) => (isReduced ? value : 1));

  const root = useRef<HTMLDivElement>(null);
  const fold = useRef<HTMLDivElement>(null);
  const foldTint = useRef<HTMLDivElement>(null);
  useFlip(root, showPanel ? 'panel' : 'bar', MOTION.panel);

  // The time bar and the panel hand over to each other.
  useEffect(() => {
    if (!isPresent) return;
    const motions = [
      animate(edge, hasEdge ? 1 : 0, hasEdge ? MOTION.edge : MOTION.panel),
      animate(panel, showPanel ? 1 : 0, MOTION.panel),
    ];
    return () => motions.forEach((motion) => motion.stop());
  }, [isPresent, showPanel, hasEdge, edge, panel]);

  useLayoutEffect(() => {
    if (isPresent) {
      const motions = [
        animate(rise, 0, MOTION.spring),
        animate(card, 1, MOTION.cardFade),
        animate(content, 1, MOTION.contentReturn),
      ];
      return () => motions.forEach((motion) => motion.stop());
    }

    if (to !== 'board') {
      // The answer card is growing over this one. Stay underneath, in case of a quick Undo.
      const fade = animate(content, 0, MOTION.othersFade);
      const stay = animate(0, 1, { duration: 0.6, onComplete: remove });
      return () => [fade, stay].forEach((motion) => motion.stop());
    }

    if (isReduced) {
      const fades = [
        animate(edge, 0, MOTION.edge),
        animate(panel, 0, MOTION.panel),
        animate(card, 0, { ...MOTION.cardLeave, onComplete: remove }),
      ];
      return () => fades.forEach((fade) => fade.stop());
    }

    // Time's up: the orange folds down into the amber bar.
    const barHeight = screen.barHeight.missed;
    const bar: Box = { x: 0, y: height - barHeight, width, height: barHeight };
    const bottomEdge: Box = { x: 0, y: height - edgeSize, width, height: edgeSize };
    const start = panel.get() > 0.5 ? screen.panel : bottomEdge;
    const sheet = fold.current!;
    const drawFold = (t: number) => {
      fitBox(sheet, mixBox(start, bar, t), bar, SQUARE);
      foldTint.current!.style.opacity = `${ramp(t, 0.35, 0.9)}`;
      sheet.style.opacity = `${1 - ramp(t, 0.9, 0.995)}`; // hands over to the real bar
    };
    drawFold(0);
    sheet.style.visibility = 'visible';
    panel.set(0);
    const motions = [
      animate(edge, 0, MOTION.edge),
      animate(content, 0, MOTION.othersFade),
      animate(card, 0, MOTION.cardLeave),
      animate(0, 1, {
        ...MOTION.settle,
        onUpdate: drawFold,
        onComplete: remove,
      }),
    ];
    return () => {
      motions.forEach((motion) => motion.stop());
      sheet.style.visibility = 'hidden';
      sheet.style.opacity = '1';
    };
    // `to` only matters at the moment of leaving.
  }, [isPresent]);

  const status = statusLine(view.caller, wait !== undefined, view.next !== undefined);
  const isQuestion = view.screen === 'question';

  return (
    <div
      ref={root}
      // Takes the focus when it opens, which is what makes a screen reader speak it, once.
      role={isQuestion ? 'alertdialog' : 'dialog'}
      aria-label={isQuestion ? `${status}. ${oneLine(caller.question.text)}` : 'What could work?'}
      aria-describedby="ask-fact"
      tabIndex={-1}
      className={`call-card call-card--ask call-card--${showPanel ? 'panel' : 'waiting'}`}
      inert={!isPresent}
    >
      <m.div className="call-card__base" style={{ opacity: card }}>
        {hasBackdrop && <div className="call-card__backdrop" />}
        <m.div className="call-card__card" style={{ y: cardY }}>
          <m.div className="call-card__content" style={{ opacity: content }}>
            <div className="call-card__status">
              <span className="call-card__icon" {...flip('icon', 'move')}>
                {wait ? (
                  <PhoneCallIcon size={28} weight="fill" aria-hidden />
                ) : (
                  <ChatTextIcon size={28} weight="fill" aria-hidden />
                )}
              </span>
              <p className="call-card__who" {...flip('who', 'move')}>
                {status}
              </p>
              {view.next && <NextCaller caller={view.next} count />}
              <p className="call-card__aside" aria-hidden={showPanel}>
                {wait && <TimeToAnswer wait={wait} firstName={caller.firstName} />}
              </p>
            </div>
            <TimeBar wait={wait} />
            {view.screen === 'question' ? (
              <Question
                key="question"
                view={view}
                showPanel={showPanel}
                enter={arrives}
                act={act}
              />
            ) : (
              <Options key="options" caller={view.caller} enter={from !== undefined} act={act} />
            )}
          </m.div>
        </m.div>
      </m.div>
      <m.div
        className="call-card__edge"
        style={{
          scaleX: edgeX,
          scaleY: edgeY,
          opacity: edgeOpacity,
          clipPath: edgePath(screen),
        }}
      />
      {hasPanel && wait && (
        <m.div className="call-card__panel" style={{ x: panelX, opacity: panelOpacity }}>
          <TimerPanel wait={wait} firstName={caller.firstName} />
        </m.div>
      )}
      <div className="call-card__fold" ref={fold}>
        <div className="call-card__fold-tint" ref={foldTint} />
      </div>
    </div>
  );
}

interface QuestionProps {
  view: Extract<AskView, { screen: 'question' }>;
  showPanel: boolean;
  enter: boolean;
  act: Act;
}

function Question({ view, showPanel, enter, act }: QuestionProps) {
  const { caller, lockedUntil, isNamed } = view;
  const { question, about, them } = CALLERS[caller];
  const { compact } = useScreen();
  const [enterFrom] = useState(enter ? 1 : undefined);
  const isLocked = useClock((now) => now < lockedUntil);
  const takeCall = () => act({ type: 'call', caller });
  return (
    <>
      <div className="call-card__question">
        <Headline
          text={(isNamed && question.named) || question.text}
          size={question.size}
          besidePanel={showPanel}
          enterFrom={enterFrom}
        />
        <p className="call-card__fact" id="ask-fact" {...flip('fact', 'move')}>
          <Line turn={enterFrom && enterFrom + 2} className="call-card__fact-line">
            {question.isBooking && <CalendarBlankIcon size={32} weight="fill" aria-hidden />}
            {showPanel || compact ? question.shortFact : question.fact}
          </Line>
        </p>
      </div>
      <div
        className={`call-card__answers${isLocked ? ' call-card__answers--locked' : ''}`}
        inert={isLocked}
      >
        <div
          className={`answer-row answer-row--question${about.kind === 'allergy' ? ' answer-row--split' : ''}`}
        >
          <KitchenButton
            id="yes"
            label="Yes"
            primary
            shortcut="y"
            onTap={() => act({ type: 'answer', caller, answer: 'yes' })}
          />
          <KitchenButton
            id="no"
            label="No"
            shortcut="n"
            onTap={() => act({ type: 'no', caller })}
          />
          {about.kind === 'allergy' ? (
            <div className="answer-column" {...flip('column', 'move')}>
              <KitchenButton
                id="takeCall"
                label="Take the call"
                small
                shortcut="t"
                onTap={takeCall}
              />
              <KitchenButton
                id="textLater"
                label={`Text ${them} later`}
                small
                shortcut="l"
                onTap={() => act({ type: 'textLater', caller })}
              />
            </div>
          ) : (
            <KitchenButton
              id="takeCall"
              label="Take the call"
              fixed
              shortcut="t"
              onTap={takeCall}
            />
          )}
        </div>
      </div>
    </>
  );
}

interface OptionsProps {
  caller: CallerId;
  enter: boolean;
  act: Act;
}

function Options({ caller, enter, act }: OptionsProps) {
  const { about } = CALLERS[caller];
  const [enterFrom] = useState(enter ? 0 : undefined);
  const rows = [OFFERS.slice(0, 2), OFFERS.slice(2)];
  return (
    <>
      <div className="call-card__question">
        <Headline text="What could work?" lines={1} enterFrom={enterFrom} />
        <p className="call-card__fact" id="ask-fact">
          <Line turn={enterFrom === undefined ? undefined : enterFrom + 1}>
            {about.kind === 'order' && about.asked}
          </Line>
        </p>
      </div>
      <div className="call-card__answers">
        {rows.map((row, index) => (
          <Line key={row[0]} turn={enterFrom === undefined ? undefined : enterFrom + 1 + index}>
            <div className="answer-row answer-row--option">
              {row.map((answer) => (
                <KitchenButton
                  key={answer}
                  id={answer}
                  label={answerOf(caller, answer).button}
                  onTap={() => act({ type: 'answer', caller, answer })}
                />
              ))}
            </div>
          </Line>
        ))}
      </div>
    </>
  );
}
