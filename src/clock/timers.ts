import type { ClockTime } from '../lib/time';

/** How long the phone call has been going. Stops when the call ends. */
export interface CallTimer {
  startedAt: number;
  stoppedAt?: number;
}

export const callTime = (timer: CallTimer, now: number) =>
  Math.max(0, (timer.stoppedAt ?? now) - timer.startedAt);

/** The clock on the tablet: it showed `time` at the moment `at`, and moves on from there. */
export interface KitchenClock {
  time: ClockTime;
  at: number;
}

const MINUTE = 60_000;

export const kitchenTime = (clock: KitchenClock, now: number): ClockTime =>
  clock.time + Math.max(0, Math.floor((now - clock.at) / MINUTE));
