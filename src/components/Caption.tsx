import { m } from 'motion/react';
import { MOTION } from '../config/timing';
import type { Caption as CaptionText } from '../data/captions';
import { useHasMounted } from '../motion/useHasMounted';
import './Caption.css';

/** More than fits on one line of its own, so it wraps like the rest of the heading. */
const LONG = 18;

export function Caption({ heading: [strong, soft], body }: CaptionText) {
  const hasMounted = useHasMounted();
  return (
    <m.div
      key={strong + body}
      className="caption"
      initial={hasMounted.current ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={MOTION.captionFade}
    >
      <h2 className="caption__title">
        {strong}
        {soft && ' '}
        {soft && (
          <span
            className={soft.length > LONG ? 'caption__soft caption__soft--long' : 'caption__soft'}
          >
            {soft}
          </span>
        )}
      </h2>
      <p className="caption__body">{body}</p>
    </m.div>
  );
}
