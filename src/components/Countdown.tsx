import { useClock, useClockFrame } from '../clock/useClock';
import { MOTION, TIMING } from '../config/timing';
import type { Wait } from '../flow/call';
import { secondsLeft } from '../lib/time';

/** "3 sec to undo", from the shared clock. */
export function Countdown({ until, to }: { until: number; to: string }) {
  const seconds = useClock((now) => secondsLeft(until, now));
  return (
    <>
      {seconds} sec to {to}
    </>
  );
}

export const askingLines = (firstName: string) => [`Asking ${firstName}`, 'to hold'];

/** "12 sec to answer", or what the AI is doing when there is no time left. */
export function TimeToAnswer({ wait, firstName }: { wait: Wait; firstName: string }) {
  return wait.stage === 'asking' ? (
    askingLines(firstName).join(' ')
  ) : (
    <Countdown until={wait.deadline} to="answer" />
  );
}

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** How far the time has filled up again after the caller said they'll hold. 1 is all the way. */
export function refilled(wait: Wait, now: number): number {
  if (wait.stage !== 'extra' || MOTION.refill === 0) return 1;
  const sinceHold = now - (wait.deadline - TIMING.extraWindow);
  return easeOut(Math.min(1, Math.max(0, sinceHold / (MOTION.refill * 1000))));
}

/** The part of the time that is left, for the bar and the ring. */
function timeLeft(wait: Wait, now: number): number {
  if (wait.stage === 'asking') return 0;
  const total = wait.stage === 'first' ? TIMING.answerWindow : TIMING.extraWindow;
  return fractionLeft(wait.deadline, total, now) * refilled(wait, now);
}

const fractionLeft = (until: number, total: number, now: number) =>
  Math.min(1, Math.max(0, (until - now) / total));

/** Without a wait it only keeps its place, so nothing below it moves. */
export function TimeBar({ wait }: { wait?: Wait }) {
  // Slides out instead of squashing with scaleX, which would flatten the rounded end.
  const ref = useClockFrame<HTMLDivElement>((bar, now) => {
    bar.style.transform = `translateX(${((wait ? timeLeft(wait, now) : 0) - 1) * 100}%)`;
  });

  return (
    <div className={`call-card__time-bar ${wait ? '' : 'call-card__time-bar--gone'}`}>
      <div className="call-card__time-left" ref={ref} />
    </div>
  );
}

export function TimeRing({ wait }: { wait: Wait }) {
  const ref = useClockFrame<SVGCircleElement>((ring, now) => {
    ring.style.strokeDasharray = `${timeLeft(wait, now)} 1`;
  });

  return (
    <svg className="timer-panel__svg" viewBox="0 0 244 244" aria-hidden>
      <circle className="timer-panel__track" cx="122" cy="122" r="109.8" />
      <circle className="timer-panel__left" cx="122" cy="122" r="109.8" pathLength="1" ref={ref} />
    </svg>
  );
}

/** The thin line inside Undo. */
export function UndoLine({ until }: { until: number }) {
  const ref = useClockFrame<HTMLSpanElement>((line, now) => {
    line.style.transform = `scaleX(${fractionLeft(until, TIMING.undoWindow, now)})`;
  });
  return <span className="undo-line" ref={ref} />;
}
