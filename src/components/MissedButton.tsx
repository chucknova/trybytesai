import { animate, AnimatePresence, m, useMotionValue, useTransform } from 'motion/react';
import { useEffect, useRef } from 'react';
import { MOTION } from '../config/timing';
import { isReduced } from '../motion/reduced';
import { PressButton } from './PressButton';
import { RollingNumber } from './RollingNumber';

interface MissedButtonProps {
  count: number;
  /** Goes up by one each time the tablet chimes about them. */
  reminders: number;
  onTap: () => void;
}

/** "1 missed", in the top bar for as long as there is something to answer. */
export function MissedButton({ count, reminders, onTap }: MissedButtonProps) {
  const lastReminder = useRef(reminders);
  const pulse = useMotionValue(0); // up to 1 and back, for each reminder
  const scale = useTransform(pulse, [0, 1], [1, MOTION.remindScale]);
  const dip = useTransform(pulse, [0, 1], [1, isReduced ? 0.4 : 1]);
  const haloScale = useTransform(pulse, [0, 1], [1, isReduced ? 1 : 1.25]);

  useEffect(() => {
    const isNew = reminders > lastReminder.current;
    lastReminder.current = reminders;
    if (!isNew) return;
    const motion = animate(pulse, [0, 1, 0], MOTION.remind);
    return () => motion.stop();
  }, [reminders, pulse]);

  return (
    <AnimatePresence initial={false}>
      {count > 0 && (
        <m.div
          key="missed"
          className="top-bar__missed"
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{
            scale: 1,
            opacity: 1,
            transition: {
              ...MOTION.missedPop,
              opacity: { duration: 0.1, delay: MOTION.missedPop.delay },
            },
          }}
          exit={{ scale: 0.6, opacity: 0, transition: MOTION.cardLeave }}
        >
          <m.span className="top-bar__halo" style={{ scale: haloScale, opacity: pulse }} />
          <m.div style={{ scale, opacity: dip }}>
            <PressButton
              className="top-bar__button"
              growId="openMissed"
              shortcut="m"
              onTap={onTap}
              vibrate
            >
              <span className="top-bar__dot" />
              <span>
                <RollingNumber value={count} /> missed
              </span>
            </PressButton>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
