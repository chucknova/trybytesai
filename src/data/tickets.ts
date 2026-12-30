import { at, formatTime, type ClockTime } from '../lib/time';

interface TicketBase {
  id: number;
  items: { quantity: number; name: string }[];
}

export type Ticket = TicketBase &
  (
    | { kind: 'pickup' | 'delivery'; dueAt: ClockTime }
    | { kind: 'table'; table: number; startedAt: ClockTime }
  );

/** A "Due in" label turns amber at this many minutes or fewer. */
const DUE_SOON_MINUTES = 7;

/** When the shift opens on the tablet. */
export const OPENING_TIME = at(18, 48);
/** The clock reads at least this when a question is missed. */
export const MISSED_TIME = at(18, 50);
/** Where the button that skips ahead goes. */
export const SKIP_TO_TIME = at(19, 6);
/** When Maya calls, and the earliest her question can be missed. */
export const ALLERGY_TIME = at(19, 10);
export const ALLERGY_MISSED_TIME = at(19, 12);
/** When the owner looks at the AI's suggestion. */
export const AFTER_CLOSING_TIME = at(22, 42);

const EARLY_TICKETS: Ticket[] = [
  {
    id: 1051,
    kind: 'pickup',
    dueAt: at(18, 55),
    items: [
      { quantity: 2, name: 'Chicken shawarma' },
      { quantity: 1, name: 'Fries' },
      { quantity: 1, name: 'Garlic sauce' },
    ],
  },
  {
    id: 1052,
    kind: 'delivery',
    dueAt: at(19, 0),
    items: [
      { quantity: 1, name: 'Mixed grill' },
      { quantity: 2, name: 'Lentil soup' },
      { quantity: 1, name: 'Hummus' },
    ],
  },
  {
    id: 1053,
    kind: 'table',
    table: 4,
    startedAt: at(18, 41),
    items: [
      { quantity: 3, name: 'Lamb kofta' },
      { quantity: 1, name: 'Fattoush' },
      { quantity: 2, name: 'Rice' },
    ],
  },
  {
    id: 1054,
    kind: 'pickup',
    dueAt: at(19, 5),
    items: [
      { quantity: 4, name: 'Falafel wrap' },
      { quantity: 2, name: 'Pickles' },
    ],
  },
  {
    id: 1055,
    kind: 'table',
    table: 9,
    startedAt: at(18, 45),
    items: [
      { quantity: 2, name: 'Lamb platter' },
      { quantity: 2, name: 'Mint lemonade' },
    ],
  },
  {
    id: 1056,
    kind: 'delivery',
    dueAt: at(19, 15),
    items: [
      { quantity: 1, name: 'Chicken platter' },
      { quantity: 1, name: 'Baba ghanoush' },
      { quantity: 3, name: 'Pita' },
    ],
  },
];

const stillCooking = (id: number) => EARLY_TICKETS.find((ticket) => ticket.id === id)!;

/** When the first three orders have gone out and the next three have come in. */
const NEXT_ORDERS_AT = at(19, 1);

const LATER_TICKETS: Ticket[] = [
  stillCooking(1054),
  stillCooking(1056),
  stillCooking(1055),
  {
    id: 1057,
    kind: 'pickup',
    dueAt: at(19, 20),
    items: [
      { quantity: 2, name: 'Lamb kofta' },
      { quantity: 1, name: 'Fries' },
    ],
  },
  {
    id: 1058,
    kind: 'table',
    table: 2,
    startedAt: at(19, 1),
    items: [
      { quantity: 1, name: 'Mixed grill' },
      { quantity: 2, name: 'Hummus' },
      { quantity: 4, name: 'Pita' },
    ],
  },
  {
    id: 1059,
    kind: 'delivery',
    dueAt: at(19, 30),
    items: [
      { quantity: 3, name: 'Chicken shawarma' },
      { quantity: 1, name: 'Fattoush' },
    ],
  },
];

/** And the same again, a few minutes later. */
const LAST_ORDERS_AT = at(19, 8);

const LAST_TICKETS: Ticket[] = [
  stillCooking(1056),
  ...LATER_TICKETS.slice(3),
  {
    id: 1060,
    kind: 'table',
    table: 6,
    startedAt: at(19, 8),
    items: [
      { quantity: 2, name: 'Falafel wrap' },
      { quantity: 2, name: 'Lentil soup' },
    ],
  },
  {
    id: 1061,
    kind: 'pickup',
    dueAt: at(19, 35),
    items: [
      { quantity: 1, name: 'Lamb platter' },
      { quantity: 1, name: 'Fries' },
      { quantity: 1, name: 'Garlic sauce' },
    ],
  },
];

export function ticketsAt(now: ClockTime): Ticket[] {
  if (now >= AFTER_CLOSING_TIME) return [];
  if (now >= LAST_ORDERS_AT) return LAST_TICKETS;
  return now >= NEXT_ORDERS_AT ? LATER_TICKETS : EARLY_TICKETS;
}

export function ticketTitle(ticket: Ticket): string {
  switch (ticket.kind) {
    case 'pickup':
      return `Pickup ${formatTime(ticket.dueAt)}`;
    case 'delivery':
      return `Delivery ${formatTime(ticket.dueAt)}`;
    case 'table':
      return `Table ${ticket.table}`;
  }
}

export function ticketStatus(ticket: Ticket, now: ClockTime): { label: string; dueSoon: boolean } {
  if (ticket.kind === 'table') {
    return { label: `Started ${formatTime(ticket.startedAt)}`, dueSoon: false };
  }
  const minutes = ticket.dueAt - now;
  return {
    label: minutes > 0 ? `Due in ${minutes} min` : 'Due now',
    dueSoon: minutes <= DUE_SOON_MINUTES,
  };
}
