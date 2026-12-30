import { ticketStatus, ticketTitle, type Ticket } from '../data/tickets';
import type { ClockTime } from '../lib/time';
import './TicketCard.css';

export function TicketCard({ ticket, now }: { ticket: Ticket; now: ClockTime }) {
  const { label, dueSoon } = ticketStatus(ticket, now);

  return (
    <li className="ticket">
      <div className="ticket__header">
        <h2 className="ticket__title">{ticketTitle(ticket)}</h2>
        <p className="ticket__number">#{ticket.id}</p>
      </div>
      <ul className="ticket__items">
        {ticket.items.map((item) => (
          <li key={item.name}>
            {item.quantity} {item.name}
          </li>
        ))}
      </ul>
      <p className={dueSoon ? 'chip chip--warning' : 'chip'}>{label}</p>
    </li>
  );
}
