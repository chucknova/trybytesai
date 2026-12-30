import type { Icon } from '@phosphor-icons/react';
import { animate, m, useMotionValue, usePresence, usePresenceData } from 'motion/react';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { MOTION } from '../config/timing';
import { oneLine } from '../data/callers';
import { useScreen } from '../layout/screen';
import { fitBox, layoutBox, mix, mixBox, ramp, type Box } from '../motion/box';
import { isReduced } from '../motion/reduced';
import type { Leaving } from './AskCard';
import { Headline } from './Headline';
import './CallCard.css';

interface GrowCardProps {
  /** The `growId` of the button that was tapped. */
  source?: string;
  /** The button to shrink back into on Undo, if that is why the card leaves. */
  landing?: (leaving: Leaving) => string | undefined;
  icon: Icon;
  status: string;
  aside?: ReactNode;
  /** On a phone, the aside goes under the status. */
  isLongStatus?: boolean;
  /** Who is next, beside the time. */
  next?: ReactNode;
  headline: string;
  /** The biggest the headline may be, compared to the biggest there is. */
  size?: number;
  lines?: number;
  /** The end of the headline that repeats the tapped button. */
  answer?: string;
  fact: ReactNode;
  /** One or two rows of buttons. */
  children: ReactNode;
}

/** How close the sheet gets to the card's text and buttons before they fade in. */
const FADE_DISTANCE = 140;

/** The font size of `.grow__label`. */
const LABEL_SIZE = 148;

/** Everything about the card part way between a button and the full screen. */
interface Shape {
  box: Box;
  radius: number;
  /** The answer's top left corner and font size. */
  text: { x: number; y: number; size: number };
  /** 0 is a button, 1 is the open card. */
  open: number;
}

const mixShape = (from: Shape, to: Shape, t: number): Shape => ({
  box: mixBox(from.box, to.box, t),
  radius: mix(from.radius, to.radius, t),
  text: {
    x: mix(from.text.x, to.text.x, t),
    y: mix(from.text.y, to.text.y, t),
    size: mix(from.text.size, to.text.size, t),
  },
  open: mix(from.open, to.open, t),
});

/**
 * The tapped button grows until it is the whole card, and its label becomes the end of the
 * headline. Undo plays the same movement backward, from wherever it had got to.
 */
export function GrowCard({
  source,
  landing,
  icon: StatusIcon,
  status,
  aside,
  isLongStatus,
  next,
  headline,
  size,
  lines,
  answer,
  fact,
  children,
}: GrowCardProps) {
  const [isPresent, remove] = usePresence();
  const leaving = usePresenceData() as Leaving;
  // On its way back into a button, it stays above the card with that button.
  const isShrinking = !isPresent && landing?.(leaving) !== undefined;

  const { width, height, radius: fullRadius, content: area } = useScreen();

  const root = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const tint = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const answerText = useRef<HTMLSpanElement>(null);
  const content = useMotionValue(1);
  const leave = useMotionValue(0);
  const opacity = useMotionValue(1);
  const shape = useRef<Shape>(null);

  useLayoutEffect(() => {
    const screen = root.current!.parentElement!;
    const answerBox = answerText.current && layoutBox(answerText.current, screen);
    const headlineBox = layoutBox(root.current!.querySelector('h2')!, screen);
    const restSize = parseFloat(getComputedStyle(root.current!.querySelector('h2')!).fontSize);
    const rest = answerBox ?? headlineBox;
    const fullBox: Box = { x: 0, y: 0, width, height };
    const full: Shape = {
      box: fullBox,
      radius: fullRadius,
      text: { x: rest.x, y: rest.y, size: restSize },
      open: 1,
    };

    /** How much of the content area the growing sheet isn't behind yet. */
    const uncovered = (box: Box) =>
      Math.max(box.x - area.left, box.y - area.top, area.right - (box.x + box.width));

    let sameLabel = false;

    const draw = (next: Shape) => {
      shape.current = next;
      const { box, radius, text, open } = next;
      fitBox(sheet.current!, box, fullBox, [radius, radius, radius, radius]);
      tint.current!.style.opacity = `${1 - ramp(open, 0.4, 0.8)}`;
      label.current!.style.transform = `translate(${text.x}px, ${text.y}px) scale(${text.size / LABEL_SIZE})`;
      label.current!.style.opacity = sameLabel ? '0' : `${1 - ramp(open, 0.35, 0.6)}`;
      if (answerText.current) {
        answerText.current.style.transform = `translate(${text.x - rest.x}px, ${text.y - rest.y}px) scale(${text.size / restSize})`;
        answerText.current.style.opacity = sameLabel ? '1' : `${ramp(open, 0.55, 0.8)}`;
      }
      content.set(1 - ramp(uncovered(box), 0, FADE_DISTANCE));
    };

    /** The card as it looks when it is still that button. Also dresses it in its colors. */
    const shapeOf = (button: HTMLElement): Shape => {
      const face = getComputedStyle(button.querySelector('[data-face]')!);
      const labelElement = button.querySelector<HTMLElement>('[data-label]')!;
      const labelStyle = getComputedStyle(labelElement);
      const labelBox = layoutBox(labelElement, screen);

      tint.current!.style.background = face.backgroundColor;
      label.current!.style.color = labelStyle.color;
      label.current!.textContent = labelElement.textContent;
      sameLabel =
        answerText.current !== null &&
        labelElement.textContent === answer &&
        labelStyle.color === getComputedStyle(answerText.current).color;

      return {
        box: layoutBox(button, screen),
        radius: parseFloat(face.borderTopLeftRadius),
        text: { x: labelBox.x, y: labelBox.y, size: parseFloat(labelStyle.fontSize) },
        open: 0,
      };
    };

    const find = (id?: string) =>
      id ? screen.querySelector<HTMLElement>(`[data-grow="${id}"]`) : null;
    const travel = (from: Shape, target: Shape, onComplete?: () => void) => {
      draw(from);
      return animate(0, 1, {
        ...MOTION.grow,
        onUpdate: (t) => draw(mixShape(from, target, t)),
        onComplete,
      });
    };

    if (isReduced) {
      if (isPresent) {
        if (!shape.current) opacity.set(0);
        draw(full);
      }
      const fade = animate(opacity, isPresent ? 1 : 0, {
        ...MOTION.cardFade,
        onComplete: isPresent ? undefined : remove,
      });
      return () => fade.stop();
    }

    if (isPresent) {
      const button = find(source);
      if (!shape.current && !button) {
        draw(full);
        if (source) return;
        // Nobody tapped anything on the tablet, so it rises in like a question does.
        const rise = animate(leave, [MOTION.cardRise, 0], MOTION.spring);
        const fade = animate(opacity, [0, 1], MOTION.cardFade);
        return () => [rise, fade].forEach((motion) => motion.stop());
      }
      opacity.set(1);
      leave.set(0);
      const motion = travel(button ? shapeOf(button) : shape.current!, full);
      return () => motion.stop();
    }

    const button = find(landing?.(leaving));
    if (button) {
      const target = shapeOf(button);
      const motion = travel(shape.current!, target, remove);
      return () => motion.stop();
    }

    if (!['board', 'ask'].includes(leaving.to.name)) {
      // The next card grows over this one, so it stays until it's covered.
      const fade = animate(content, 0, MOTION.othersFade);
      const stay = animate(0, 1, { duration: 0.6, onComplete: remove });
      return () => [fade, stay].forEach((motion) => motion.stop());
    }

    const motions = [
      animate(leave, MOTION.cardRise, MOTION.cardLeave),
      animate(opacity, 0, { ...MOTION.cardLeave, onComplete: remove }),
    ];
    return () => motions.forEach((motion) => motion.stop());
    // The rest is fixed for as long as the card is up.
  }, [isPresent]);

  return (
    <m.div
      ref={root}
      role="dialog"
      aria-label={`${status}. ${oneLine(headline)}`}
      aria-describedby="grow-fact"
      tabIndex={-1}
      className={`call-card call-card--grow${isLongStatus ? ' call-card--long-status' : ''}`}
      style={{ y: leave, opacity, zIndex: isShrinking ? 3 : undefined }}
      inert={!isPresent}
    >
      <div className="grow__sheet" ref={sheet}>
        <div className="grow__tint" ref={tint} />
      </div>
      <div className="call-card__card">
        <m.div className="call-card__status" style={{ opacity: content }}>
          <span className="call-card__icon">
            <StatusIcon size={28} weight="fill" aria-hidden />
          </span>
          <p className="call-card__who">{status}</p>
          {next}
          <p className="call-card__aside">{aside}</p>
        </m.div>
        <div className="call-card__question">
          {answer ? (
            <Headline
              text={headline}
              size={size}
              lines={lines}
              answer={{ text: answer, ref: answerText, restOpacity: content }}
            />
          ) : (
            <m.div style={{ opacity: content }}>
              <Headline text={headline} size={size} lines={lines} />
            </m.div>
          )}
          <m.p className="call-card__fact" id="grow-fact" style={{ opacity: content }}>
            {fact}
          </m.p>
        </div>
        <m.div className="call-card__answers" style={{ opacity: content }}>
          {children}
        </m.div>
      </div>
      <span className="grow__label" ref={label} aria-hidden />
    </m.div>
  );
}
