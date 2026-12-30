import type { Icon } from '@phosphor-icons/react';
import { PressButton } from './PressButton';
import './IconButton.css';

interface IconButtonProps {
  icon: Icon;
  label: string;
  onTap: () => void;
}

export function IconButton({ icon: ButtonIcon, label, onTap }: IconButtonProps) {
  return (
    <PressButton className="icon-button" label={label} onTap={onTap}>
      <ButtonIcon size={24} weight="fill" aria-hidden />
    </PressButton>
  );
}
