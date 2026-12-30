import { createContext, useContext, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { createClock } from './Clock';

export const ClockContext = createContext(createClock());

/** A value worked out from the clock. Only renders again when the value changes. */
export function useClock<T extends string | number | boolean>(select: (now: number) => T): T {
  const clock = useContext(ClockContext);
  return useSyncExternalStore(clock.subscribe, () => select(clock.now()));
}

/** Draws straight to an element on every frame, for movement that must be smooth. */
export function useClockFrame<E extends Element>(draw: (element: E, now: number) => void) {
  const clock = useContext(ClockContext);
  const ref = useRef<E>(null);
  const latestDraw = useRef(draw);

  useLayoutEffect(() => {
    latestDraw.current = draw;
  });

  useLayoutEffect(() => {
    const onFrame = () => {
      if (ref.current) latestDraw.current(ref.current, clock.now());
    };
    onFrame();
    return clock.subscribe(onFrame);
  }, [clock]);

  return ref;
}
