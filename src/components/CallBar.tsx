import { PhoneCallIcon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { DrawnCheck } from './DrawnCheck';
import './CallBar.css';

interface CallBarProps {
  /** Live while the AI is talking, saved once there's an order. */
  tone: 'live' | 'saved';
  title: string;
  detail?: string;
  value: ReactNode;
}

export function CallBar({ tone, title, detail, value }: CallBarProps) {
  return (
    <section className={`call-bar call-bar--${tone}`}>
      <span className="call-bar__icon">
        {tone === 'saved' ? (
          <DrawnCheck size={32} />
        ) : (
          <PhoneCallIcon size={32} weight="fill" aria-hidden />
        )}
      </span>
      <div className="call-bar__text">
        <h2 className="call-bar__title">{title}</h2>
        {detail && <p className="call-bar__detail">{detail}</p>}
      </div>
      <p className="call-bar__value">{value}</p>
    </section>
  );
}
