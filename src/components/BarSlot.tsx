import { AnimatePresence, animate, m, useMotionValue } from 'motion/react';
import { useLayoutEffect, useState } from 'react';
import { MOTION } from '../config/timing';
import { BAR, CALLERS, orderTotal } from '../data/callers';
import type { Act } from '../flow/useCall';
import { useScreen } from '../layout/screen';
import { isReduced } from '../motion/reduced';
import type { BarView } from '../scene';
import { CallBar } from './CallBar';
import { CallTime } from './CallTime';
import { CountUp } from './CountUp';
import { MissedBar } from './MissedBar';
import './BarSlot.css';

interface BarSlotProps {
  bar?: BarView;
  /** A card hides the board, so the slot can change without anyone seeing it. */
  covered: boolean;
  act: Act;
}

/** Someone else's bar is a new one. The list of names only changes inside its bar. */
const barKey = (bar: BarView) => {
  if (bar.kind === 'missed') return bar.callers.length > 1 ? 'several' : bar.callers[0];
  return 'caller' in bar ? `${bar.kind}-${bar.caller}` : bar.kind;
};

const slidesIn = ({ kind }: BarView) => kind === 'saved' || kind === 'missed';

/** The space for the call bar. Its height is the only size on the tablet that animates. */
export function BarSlot({ bar, covered, act }: BarSlotProps) {
  const { barHeight } = useScreen();
  const target = bar ? barHeight[bar.kind] : 0;
  const height = useMotionValue(target);

  // Whatever changes together with a card coming or going, happens under that card.
  const [lastCovered, setLastCovered] = useState(covered);
  const [lastBar, setLastBar] = useState(bar);
  const [isUnseen, setIsUnseen] = useState(covered);
  if (bar !== lastBar || covered !== lastCovered) {
    setLastBar(bar);
    setLastCovered(covered);
    setIsUnseen(covered || lastCovered);
  }

  useLayoutEffect(() => {
    if (height.get() === target) return;
    if (isUnseen || isReduced) {
      height.set(target);
      return;
    }
    const motion = animate(height, target, MOTION.settle);
    return () => motion.stop();
  }, [height, target, isUnseen]);

  return (
    <m.div className="bar-slot" style={{ height }}>
      <AnimatePresence initial={false} custom={isUnseen}>
        {bar && (
          <m.div
            key={barKey(bar)}
            className={`bar-slot__bar bar-slot__bar--${bar.kind}`}
            custom={isUnseen}
            variants={{
              below: (unseen: boolean) =>
                slidesIn(bar) && !unseen ? { y: '100%', opacity: isReduced ? 0 : 1 } : { y: 0 },
              there: { y: 0, opacity: 1, transition: MOTION.settle },
              // The old bar waits underneath until the new one has covered it.
              covered: (unseen: boolean) => ({
                opacity: 0.999,
                transition: { duration: unseen ? 0 : 0.4 },
              }),
            }}
            initial="below"
            animate="there"
            exit="covered"
          >
            <Bar bar={bar} act={act} />
          </m.div>
        )}
      </AnimatePresence>
    </m.div>
  );
}

function Bar({ bar, act }: { bar: BarView; act: Act }) {
  switch (bar.kind) {
    case 'talking':
      return (
        <CallBar
          tone="live"
          title={BAR.talking(bar.caller)}
          detail={bar.withDetail ? CALLERS[bar.caller].talking : undefined}
          value={<CallTime timer={bar.timer} />}
        />
      );
    case 'saved':
      return (
        <CallBar
          tone="saved"
          title={BAR.saved(bar.caller, bar.order)}
          detail={BAR.savedDetail(bar.caller, bar.order)}
          value={
            <>
              $<CountUp to={orderTotal(bar.order)} />
            </>
          }
        />
      );
    case 'missed':
      return <MissedBar callers={bar.callers} act={act} />;
    case 'reserved':
      return null;
  }
}
