import { TIMING } from '../config/timing';

const SAME_SPOT = 48; // px, about a fingertip

interface Tap {
  timeStamp: number;
  clientX: number;
  clientY: number;
}

/**
 * Screens change the moment a button is tapped, so the second half of a double tap would land on
 * whatever is there next, like Undo. This spots those taps.
 */
export function createTapFilter() {
  let lastTap: Tap | null = null;
  let lastCounted = -Infinity;

  return function isAccidental({ timeStamp, clientX, clientY }: Tap): boolean {
    const sameSpot =
      lastTap !== null &&
      timeStamp - lastTap.timeStamp < TIMING.sameSpotTapGap &&
      Math.hypot(clientX - lastTap.clientX, clientY - lastTap.clientY) < SAME_SPOT;
    const tooSoon = timeStamp - lastCounted < TIMING.anyTapGap;

    // A tap ignored only for coming too soon doesn't count against the next one on its spot.
    if (sameSpot || !tooSoon) lastTap = { timeStamp, clientX, clientY };
    if (sameSpot || tooSoon) return true;
    lastCounted = timeStamp;
    return false;
  };
}
