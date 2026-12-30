import { m } from 'motion/react';
import type { ReactNode } from 'react';
import { MOTION } from '../config/timing';

interface LineProps {
  /** Its place in the queue. Without one, the line is simply there. */
  turn?: number;
  className?: string;
  children: ReactNode;
}

/** One line of text that rises in when it's its turn. */
export function Line({ turn, className, children }: LineProps) {
  const delay = (turn ?? 0) * MOTION.lineStagger;
  return (
    <m.span
      className={className ? `line ${className}` : 'line'}
      initial={turn === undefined ? false : { opacity: 0, y: MOTION.lineRise }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...MOTION.spring, delay, opacity: { ...MOTION.cardFade, delay } }}
    >
      {children}
    </m.span>
  );
}
