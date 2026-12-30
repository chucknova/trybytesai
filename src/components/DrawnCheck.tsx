import { m, PresenceContext } from 'motion/react';
import { useContext } from 'react';
import { MOTION } from '../config/timing';
import { isReduced } from '../motion/reduced';

/** Phosphor's filled CheckCircle, with the check as a line so it can draw itself. */
export function DrawnCheck({ size }: { size: number }) {
  const isEntering = useContext(PresenceContext)?.initial !== false;
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" aria-hidden>
      <circle cx="128" cy="128" r="104" fill="currentcolor" />
      <m.path
        className="drawn-check"
        d="M88 136L112 160L168 104"
        initial={isEntering && !isReduced ? { pathLength: 0, opacity: 0 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{
          ...MOTION.drawCheck,
          opacity: { duration: 0.01, delay: MOTION.drawCheck.delay },
        }}
      />
    </svg>
  );
}
