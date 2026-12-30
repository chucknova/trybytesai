import { CALLERS } from '../data/callers';
import type { Scene } from '../scene';

/** What the last announcement was about, to tell when there is something new to say. */
export interface Announcement {
  text: string;
  missed: number;
}

export const NOTHING_SAID: Announcement = { text: '', missed: 0 };

/**
 * What a screen reader speaks when the tablet changes by itself. The question isn't here: it is
 * spoken because focus moves to it. The time is mentioned once, not every second.
 */
export function announce(last: Announcement, { tablet: { card, missed } }: Scene): Announcement {
  const count = missed.length;
  if (count > last.missed) {
    const text =
      count === 1
        ? `${CALLERS[missed[0].caller].name}'s question moved to Missed.`
        : `${count} missed questions.`;
    return { text, missed: count };
  }
  const wait = card && 'wait' in card ? card.wait : undefined;
  if (wait) {
    const isLate = wait.stage === 'first' && wait.bigTimer;
    return { text: isLate ? '10 seconds left to answer.' : '', missed: count };
  }
  // Fewer than before is the answer to a tap, so it isn't news.
  return { text: count < last.missed ? '' : last.text, missed: count };
}
