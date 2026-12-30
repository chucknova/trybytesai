import { BellIcon, SidebarSimpleIcon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { formatClock, type ClockTime } from '../lib/time';
import './TopBar.css';

interface TopBarProps {
  title: string;
  count?: ReactNode;
  now: ClockTime;
  /** The button beside the bell. */
  children?: ReactNode;
}

export function TopBar({ title, count, now, children }: TopBarProps) {
  return (
    <header className="top-bar">
      <SidebarSimpleIcon size={28} aria-hidden />
      <div className="top-bar__text">
        <h1 className="top-bar__title">{title}</h1>
        <p className="top-bar__count">{count}</p>
      </div>
      {children}
      <BellIcon size={28} weight="fill" aria-hidden />
      <p className="top-bar__clock">{formatClock(now)}</p>
    </header>
  );
}
