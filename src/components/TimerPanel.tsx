import { AnimatePresence, m } from 'motion/react';
import { useClock } from '../clock/useClock';
import { MOTION, TIMING } from '../config/timing';
import type { Wait } from '../flow/call';
import { secondsLeft } from '../lib/time';
import { askingLines, refilled, TimeRing } from './Countdown';
import { RollingNumber } from './RollingNumber';
import './TimerPanel.css';

const SECONDS_LEFT = ['seconds left', 'to answer'];

/** The big timer: the last 10 seconds, the moment the AI asks the caller to hold, and the extra 25. */
export function TimerPanel({ wait, firstName }: { wait: Wait; firstName: string }) {
  const isRefilling = useClock((now) => refilled(wait, now) < 1);
  const seconds = useClock((now) => {
    if (wait.stage === 'asking') return 0;
    const refill = refilled(wait, now);
    return refill < 1
      ? Math.round((TIMING.extraWindow / 1000) * refill)
      : secondsLeft(wait.deadline, now);
  });
  const label = wait.stage === 'asking' ? askingLines(firstName) : SECONDS_LEFT;

  return (
    <div className="timer-panel">
      <div className="timer-panel__ring">
        <TimeRing wait={wait} />
        <p className="timer-panel__number">
          {/* Counts straight up while the ring refills, then rolls once a second. */}
          {isRefilling ? seconds : <RollingNumber value={seconds} />}
        </p>
      </div>
      <div className="timer-panel__labels">
        <AnimatePresence initial={false}>
          <m.p
            key={label[0]}
            className="timer-panel__label"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={MOTION.labelFade}
          >
            {label[0]}
            <br />
            {label[1]}
          </m.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
