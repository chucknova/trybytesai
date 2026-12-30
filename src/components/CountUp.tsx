import { animate, PresenceContext } from 'motion/react';
import { useContext, useLayoutEffect, useRef } from 'react';
import { MOTION } from '../config/timing';
import { isReduced } from '../motion/reduced';

/** Counts up to a whole number when it arrives with its bar. */
export function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isEntering = useContext(PresenceContext)?.initial !== false;

  useLayoutEffect(() => {
    if (!isEntering || isReduced) return;
    const element = ref.current!;
    element.textContent = '0';
    const motion = animate(0, to, {
      ...MOTION.countUp,
      onUpdate: (value) => (element.textContent = `${Math.round(value)}`),
    });
    return () => {
      motion.stop();
      element.textContent = `${to}`;
    };
    // Only on arrival.
  }, []);

  return <span ref={ref}>{to}</span>;
}
