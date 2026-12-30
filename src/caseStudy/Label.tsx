import type { Icon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';

/** The small orange icon and name above a heading. */
export const Label = ({ icon: Icon, children }: { icon: Icon; children: ReactNode }) => (
  <p className="label">
    <span className="label__icon">
      <Icon weight="fill" aria-hidden />
    </span>
    {children}
  </p>
);
