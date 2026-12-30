import { useCallback, useContext, useEffect, useReducer } from 'react';
import { ClockContext } from '../clock/useClock';
import type { Story } from '../data/stories';
import { INITIAL, nextMoment, reduce, type Action } from './call';

export type Act = (action: Action) => void;

/** Runs the flow on the shared clock, from the start or straight into a story. */
export function useCall(story?: Story) {
  const clock = useContext(ClockContext);
  const [state, dispatch] = useReducer(reduce, INITIAL, (initial) =>
    story ? reduce(initial, { now: clock.sync(), action: { type: 'start', story } }) : initial,
  );
  const moment = nextMoment(state);

  useEffect(() => {
    if (moment === Infinity) return;
    return clock.subscribe(() => {
      if (clock.now() >= moment) dispatch({ now: clock.now() });
    });
  }, [clock, moment]);

  const act = useCallback<Act>((action) => dispatch({ now: clock.sync(), action }), [clock]);
  return { state, act };
}
