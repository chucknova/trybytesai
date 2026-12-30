import { PressButton, PressShadow } from './PressButton';
import './SmallButton.css';

interface SmallButtonProps {
  /** Names the button, so the answer card can grow out of it, and the focus can return to it. */
  id: string;
  label: string;
  kind?: 'primary' | 'plain';
  wide?: boolean;
  shortcut?: string;
  onTap: () => void;
}

/** The buttons in the bar and in the Missed list. */
export function SmallButton({
  id,
  label,
  kind = 'plain',
  wide,
  shortcut,
  onTap,
}: SmallButtonProps) {
  return (
    <PressButton
      className={`small-button small-button--${kind}${wide ? ' small-button--wide' : ''}`}
      growId={id}
      shortcut={shortcut}
      onTap={onTap}
      vibrate
    >
      <PressShadow />
      <span className="small-button__face" data-face />
      <span className="small-button__label" data-label>
        {label}
      </span>
    </PressButton>
  );
}
