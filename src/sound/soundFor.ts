import { answerOf, type CallerId } from '../data/callers';
import type { CallState } from '../flow/call';
import type { Sound } from './player';

type Heard = Pick<CallState, 'lines' | 'card' | 'reminders'>;

/** The sound that goes with a change in the flow, if there is one. */
export function soundFor(before: Heard, { lines, card, reminders }: Heard): Sound | null {
  if (reminders > before.reminders) return 'chime';

  for (const [id, { call }] of Object.entries(lines) as [CallerId, Line][]) {
    const last = before.lines[id]?.call;
    if (call.name === 'waiting') {
      if (last?.name !== 'waiting') return 'chime'; // the question arrives
      // The big timer opens. After Undo it is only back where the kitchen has seen it.
      const opens =
        call.wait.stage === 'first' &&
        call.wait.bigTimer &&
        last.wait.stage === 'first' &&
        !last.wait.bigTimer;
      const wasAway = before.card?.name === 'sending' || before.card?.name === 'confirm';
      if (opens && !wasAway && card !== null) return 'chime';
    }
    const isSaved = call.name === 'answered' && answerOf(id, call.answer).order !== undefined;
    if (isSaved && last?.name === 'telling') return 'saved';
  }
  return null;
}

type Line = NonNullable<CallState['lines'][CallerId]>;
