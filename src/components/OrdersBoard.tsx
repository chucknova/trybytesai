import type { ReactNode } from 'react';
import { ticketsAt } from '../data/tickets';
import type { ClockTime } from '../lib/time';
import { TicketCard } from './TicketCard';
import { TopBar } from './TopBar';
import './OrdersBoard.css';

interface OrdersBoardProps {
  now: ClockTime;
  /** The "missed" button, when there is something in Missed. */
  missed?: ReactNode;
  /** In full screen, the buttons that are otherwise under the chat. */
  viewerButtons?: ReactNode;
  /** The call bar along the bottom, when there is one. */
  bar?: ReactNode;
}

export function OrdersBoard({ now, missed, viewerButtons, bar }: OrdersBoardProps) {
  const tickets = ticketsAt(now);

  return (
    <div className="board">
      <TopBar title="Orders" count={`${tickets.length} in progress`} now={now}>
        {viewerButtons}
        {missed}
      </TopBar>
      <ul className="board__tickets">
        {tickets.map((ticket) => (
          <TicketCard key={ticket.id} ticket={ticket} now={now} />
        ))}
      </ul>
      {bar}
    </div>
  );
}
