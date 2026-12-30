import { callTime, kitchenTime, type CallTimer, type KitchenClock } from '../clock/timers';
import { useClock } from '../clock/useClock';
import { formatClock, formatDuration, formatLength } from '../lib/time';

/** How long the call has been going, as 0:14. */
export function CallTime({ timer }: { timer: CallTimer }) {
  return useClock((now) => formatDuration(callTime(timer, now)));
}

/** How long a call was, as 2 min 10 sec. */
export function CallLength({ timer }: { timer: CallTimer }) {
  return useClock((now) => formatLength(callTime(timer, now)));
}

/** What the clock in the kitchen says, as 7:05 PM. */
export function TimeOfDay({ clock }: { clock: KitchenClock }) {
  return useClock((now) => formatClock(kitchenTime(clock, now)));
}
