import { useEffect, useRef, useState } from 'react';
import { createStoryClock } from '../clock/storyClock';
import { ClockContext } from '../clock/useClock';
import { TAP } from '../config/timing';
import { INITIAL, isOver, nextMoment, reduce, type CallState } from '../flow/call';
import type { Act } from '../flow/useCall';
import { isReduced } from '../motion/reduced';
import { sceneOf } from '../scene';
import { Device } from './Device';
import { tapOn } from './finger';
import { useInView } from './useInView';

/** Sam's call, up to the moment the tablet asks about it, with 16 seconds left as in Figma. */
const START = (() => {
  let now = 0;
  let state: CallState = reduce(INITIAL, { now, action: { type: 'start', story: 'call' } });
  while (state.card?.name !== 'question') {
    now = nextMoment(state);
    state = reduce(state, { now });
  }
  return { state, now: now + 4_000 };
})();

const PHONE_MARGIN = 24;
/** Then it asks again, for whoever comes next. Longer in the middle of something. */
const ASKS_AGAIN_AFTER = { over: 7_000, unfinished: 20_000 };
const SOON = 60_000;

/** The first tablet really works. Time stands still until someone taps. */
export function LiveTablet() {
  const [clock] = useState(() => createStoryClock(START.now));
  const [state, setState] = useState(START.state);
  const [isTouched, setIsTouched] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [root, isInView] = useInView<HTMLDivElement>('0px');
  const finger = useRef<HTMLSpanElement>(null);
  const changedAt = useRef(0);

  useEffect(() => {
    changedAt.current = clock.now();
  }, [clock, state]);

  useEffect(() => {
    clock.run(isTouched && isInView);
    return () => clock.run(false);
  }, [clock, isTouched, isInView]);

  useEffect(
    () =>
      clock.subscribe(() => {
        const now = clock.now();
        const next = nextMoment(state);
        if (now >= next) return setState(reduce(state, { now }));
        const wait = ASKS_AGAIN_AFTER[isOver(state) ? 'over' : 'unfinished'];
        if (next - now < SOON || now - changedAt.current < wait) return;
        // Not a tap, so it may not take the focus or scroll the page.
        setIsResetting(true);
        setIsTouched(false);
        setState(START.state);
        clock.restart(START.now);
      }),
    [clock, state],
  );
  useEffect(() => {
    if (!isResetting) return;
    const frame = requestAnimationFrame(() => setIsResetting(false));
    return () => cancelAnimationFrame(frame);
  }, [isResetting]);

  // Shows where to tap, a few times.
  useEffect(() => {
    if (isTouched || !isInView || isReduced) return;
    let hints = 0;
    let playing: Animation[] = [];
    let timer = setTimeout(function hint() {
      playing = tapOn(root.current!, finger.current!, 'yes');
      hints += 1;
      if (hints < TAP.hints) timer = setTimeout(hint, TAP.hintEvery);
    }, TAP.hintAfter);
    return () => {
      clearTimeout(timer);
      playing.forEach((animation) => animation.cancel());
    };
  }, [root, isTouched, isInView]);

  const act: Act = (action) => {
    setIsTouched(true);
    clock.run(true);
    setState((current) => reduce(current, { now: clock.sync(), action }));
  };

  return (
    <div className="cover__tablet device" ref={root} inert={isResetting}>
      <ClockContext value={clock}>
        <Device view={sceneOf(state).tablet} act={act} phoneMargin={PHONE_MARGIN} />
      </ClockContext>
      <span className="finger" ref={finger} aria-hidden />
    </div>
  );
}
