import { AnimatePresence, m } from 'motion/react';
import { useState } from 'react';
import { MOTION } from '../config/timing';
import { isReduced } from '../motion/reduced';
import './RollingNumber.css';

/** How far a number travels, in % of its height. Without movement, the two only crossfade. */
const ROLL = isReduced ? 0 : 55;

/** A number that rolls: the next one comes from above when it goes down, from below when it goes up. */
export function RollingNumber({ value }: { value: number }) {
  const [last, setLast] = useState({ value, direction: -1 });
  if (last.value !== value) setLast({ value, direction: value < last.value ? -1 : 1 });

  return (
    <span className="rolling-number">
      <AnimatePresence initial={false} custom={last.direction}>
        <m.span
          key={value}
          custom={last.direction}
          variants={{
            next: (direction: number) => ({ y: `${direction * ROLL}%`, opacity: 0 }),
            now: { y: 0, opacity: 1 },
            past: (direction: number) => ({ y: `${direction * -ROLL}%`, opacity: 0 }),
          }}
          initial="next"
          animate="now"
          exit="past"
          transition={{ ...MOTION.numberRoll, opacity: MOTION.bubbleFade }}
        >
          {value}
        </m.span>
      </AnimatePresence>
    </span>
  );
}
