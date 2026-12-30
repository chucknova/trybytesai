import { m } from 'motion/react';
import type { ReactNode } from 'react';
import { MOTION } from '../config/timing';
import { isReduced } from '../motion/reduced';
import './PressButton.css';

const PRESSED = isReduced ? { opacity: 0.8 } : { scale: MOTION.pressScale };

interface PressButtonProps {
  className: string;
  onTap: () => void;
  /** Names the button, so the answer card can grow out of it. */
  growId?: string;
  vibrate?: boolean;
  /** The letter that presses it on a keyboard. */
  shortcut?: string;
  /** For buttons that only show an icon. */
  label?: string;
  children: ReactNode;
}

/** Every button: gives way on pointer down, with its shadow pulled in, and springs back. */
export function PressButton({
  className,
  onTap,
  growId,
  vibrate,
  shortcut,
  label,
  children,
}: PressButtonProps) {
  return (
    <m.button
      type="button"
      className={`press ${className}`}
      data-grow={growId}
      data-shortcut={shortcut}
      aria-keyshortcuts={shortcut?.toUpperCase()}
      aria-label={label}
      whileTap="pressed"
      variants={{ pressed: { ...PRESSED, transition: MOTION.press } }}
      transition={MOTION.spring}
      onClick={() => {
        if (vibrate) navigator.vibrate?.(MOTION.vibrate);
        onTap();
      }}
    >
      {children}
    </m.button>
  );
}

/** Goes inside a PressButton. A separate layer, so only its opacity changes. */
export function PressShadow() {
  return (
    <m.span
      className="press__shadow"
      variants={{ pressed: { opacity: 0.25, transition: MOTION.press } }}
      initial={{ opacity: 1 }}
      transition={MOTION.spring}
    />
  );
}
