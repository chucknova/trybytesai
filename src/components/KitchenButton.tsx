import type { ReactNode } from 'react';
import { flip } from '../motion/useFlip';
import { PressButton, PressShadow } from './PressButton';
import './KitchenButton.css';

interface KitchenButtonProps {
  id: string;
  label: string;
  primary?: boolean;
  /** "Take the call" keeps its width; the others share what's left. */
  fixed?: boolean;
  /** Half as tall, for two in the space of one. */
  small?: boolean;
  /** The letter that presses it on a keyboard. */
  shortcut?: string;
  onTap: () => void;
  children?: ReactNode;
}

export function KitchenButton({
  id,
  label,
  primary,
  fixed,
  small,
  shortcut,
  onTap,
  children,
}: KitchenButtonProps) {
  const className = [
    'kitchen-button',
    primary && 'kitchen-button--primary',
    fixed && 'kitchen-button--fixed',
    small && 'kitchen-button--small',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <PressButton className={className} growId={id} shortcut={shortcut} onTap={onTap} vibrate>
      <span className="kitchen-button__surface" {...flip(`${id}-surface`, 'box')}>
        <PressShadow />
        <span className="kitchen-button__face" data-face />
      </span>
      <span className="kitchen-button__label" data-label {...flip(`${id}-label`, 'center')}>
        {label}
      </span>
      {children}
    </PressButton>
  );
}
