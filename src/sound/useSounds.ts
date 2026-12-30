import { useEffect, useRef } from 'react';
import type { CallState } from '../flow/call';
import { play } from './player';
import { soundFor } from './soundFor';

/** Plays the sounds that go with the flow. */
export function useSounds(state: CallState) {
  const last = useRef(state);
  useEffect(() => {
    const sound = soundFor(last.current, state);
    last.current = state;
    if (sound) play(sound);
  }, [state]);
}
