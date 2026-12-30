import { at, type ClockTime } from '../lib/time';

/**
 * Everyone who can call, and what the tablet says about them. The screens and the flow only read
 * these fields, so another caller or question can be added here.
 */

export type CallerId = 'sam' | 'nina' | 'ben' | 'maya' | 'dana' | 'leo';

/** Offers are a later time, an even later one, and a smaller amount. */
export type OfferId = 'later' | 'evenLater' | 'fewer';
export type AnswerId = 'yes' | 'no' | OfferId | 'cannot';

/** An order the caller ends up placing. */
export interface PlacedOrder {
  amount: number;
  dish: string;
  /** Each, in dollars. */
  price: number;
  /** "Friday", or "tonight". */
  day: string;
  time: string;
}

export const orderTotal = ({ amount, price }: PlacedOrder) => amount * price;
/** "Friday 5 PM" */
export const orderWhen = ({ day, time }: PlacedOrder) => `${day} ${time}`;
/** "12 lamb platters, Friday 5 PM, $216" */
export const orderLine = (order: PlacedOrder) =>
  `${order.amount} ${order.dish}, ${orderWhen(order)}, $${orderTotal(order)}`;

export interface Answer {
  button: string;
  order?: PlacedOrder;
}

/** A big order. Instead of No, the kitchen can offer something else. */
export interface BigOrder {
  kind: 'order';
  order: PlacedOrder;
  offers: Record<OfferId, PlacedOrder>;
  /** Under "What could work?" */
  asked: string;
  askedShort: string;
  /** "Nine at 1 PM", for the caption about offering something else. */
  spoken: string;
}

/** Someone could get hurt, so the answer needs a second tap, and nobody is asked to hold. */
export interface Allergy {
  kind: 'allergy';
  /** What the tablet asks before it is sent, and what the AI will say. */
  confirm: Record<'yes' | 'no', { headline: string; says: string }>;
}

/** Yes or No is all there is to it. */
export interface YesOrNo {
  kind: 'yesOrNo';
}

export interface Caller {
  name: string;
  firstName: string;
  initials: string;
  /** "The AI texted him a link to pay." */
  them: 'him' | 'her' | 'them';
  about: BigOrder | Allergy | YesOrNo;
  question: {
    /** Said instead of "is waiting on the phone". */
    status?: string;
    /** The line break is where the headline splits on the full screen. */
    text: string;
    /** With the caller's name, for when more than one person is waiting. */
    named?: string;
    /** The biggest the headline may be, compared to the biggest there is. */
    size?: number;
    fact: string;
    /** Used beside the timer panel and in the Missed list, where there is less room. */
    shortFact: string;
    /** Shows a calendar before the fact. */
    isBooking?: boolean;
    /** The question on one line, in the bar and in the Missed list. */
    line: string;
  };
  onCall: { text: string; fact: string };
  /** The bar while the AI is talking to them. */
  talking?: string;
}

const lambPlatters = (amount: number, time: string): PlacedOrder => ({
  amount,
  dish: 'lamb platters',
  price: 18,
  day: 'Friday',
  time,
});
const mixedGrills = (amount: number, day: string, time: string): PlacedOrder => ({
  amount,
  dish: 'mixed grills',
  price: 22,
  day,
  time,
});
const chickenPlatters = (amount: number, time: string): PlacedOrder => ({
  amount,
  dish: 'chicken platters',
  price: 16,
  day: 'tonight',
  time,
});

export const CALLERS: Record<CallerId, Caller> = {
  sam: {
    name: 'Sam Rivera',
    firstName: 'Sam',
    initials: 'SR',
    them: 'him',
    about: {
      kind: 'order',
      order: lambPlatters(12, '5 PM'),
      offers: {
        later: lambPlatters(12, '5:30 PM'),
        evenLater: lambPlatters(12, '6\u00a0PM'),
        fewer: lambPlatters(8, '5 PM'),
      },
      asked: 'Sam asked for 12 lamb platters on Friday at 5 PM',
      askedShort: 'He asked for 12 lamb platters, Friday 5 PM',
      spoken: 'Twelve at 5 PM',
    },
    question: {
      text: '12 lamb platters,\nFriday 5 PM?',
      named: 'Sam wants 12 lamb\nplatters, Friday 5 PM?',
      fact: '9 other lamb platters are already booked, 4 to 6 PM',
      shortFact: '9 others already booked, 4 to 6 PM',
      isBooking: true,
      line: '12 lamb platters, Friday 5 PM?',
    },
    onCall: {
      text: '12 lamb platters,\nFriday 5 PM',
      fact: 'Not confirmed yet. 9 other platters are booked, 4 to 6 PM',
    },
    talking: 'He wants a big order. The AI may need to ask you about it.',
  },
  nina: {
    name: 'Nina Shah',
    firstName: 'Nina',
    initials: 'NS',
    them: 'her',
    about: {
      kind: 'order',
      order: mixedGrills(9, 'Sunday', '1 PM'),
      offers: {
        later: mixedGrills(9, 'Sunday', '1:30 PM'),
        evenLater: mixedGrills(9, 'Sunday', '2 PM'),
        fewer: mixedGrills(6, 'Sunday', '1 PM'),
      },
      asked: 'Nina asked for 9 mixed grills on Sunday at 1 PM',
      askedShort: 'She asked for 9 mixed grills, Sunday 1 PM',
      spoken: 'Nine at 1 PM',
    },
    question: {
      text: '9 mixed grills,\nSunday 1 PM?',
      fact: 'Nothing else is booked, 12 to 2 PM',
      shortFact: 'Nothing else is booked, 12 to 2 PM',
      isBooking: true,
      line: '9 mixed grills, Sunday 1 PM?',
    },
    onCall: {
      text: '9 mixed grills,\nSunday 1 PM',
      fact: 'Not confirmed yet. Nothing else is booked, 12 to 2 PM',
    },
  },
  ben: {
    name: 'Ben Ortiz',
    firstName: 'Ben',
    initials: 'BO',
    them: 'them',
    about: {
      kind: 'order',
      order: chickenPlatters(6, '8:30 PM'),
      offers: {
        later: chickenPlatters(6, '9 PM'),
        evenLater: chickenPlatters(6, '9:30 PM'),
        fewer: chickenPlatters(4, '8:30 PM'),
      },
      asked: 'Ben asked for 6 chicken platters at 8:30',
      askedShort: 'Asked for 6 chicken platters at 8:30',
      spoken: 'Six at 8:30',
    },
    question: {
      text: '6 chicken platters\nat 8:30?',
      fact: '2 others already booked, 8 to 9 PM',
      shortFact: '2 others already booked, 8 to 9 PM',
      isBooking: true,
      line: '6 chicken platters at 8:30?',
    },
    onCall: {
      text: '6 chicken platters\nat 8:30',
      fact: 'Not confirmed yet. 2 others are booked, 8 to 9 PM',
    },
  },
  maya: {
    name: 'Maya Cole',
    firstName: 'Maya',
    initials: 'MC',
    them: 'her',
    about: {
      kind: 'allergy',
      confirm: {
        yes: {
          headline: 'Tell Maya the fries\nmay contain sesame?',
          says: 'The fries are cooked in the same oil as the falafel, so they may contain sesame.',
        },
        // Only what the kitchen can know. Separate oil doesn't make the fries free of sesame.
        no: {
          headline: 'Tell Maya the fries\nhave separate oil?',
          says: "The fries aren't cooked in the same oil as the falafel. They have their own oil.",
        },
      },
    },
    question: {
      status: 'has an allergy question',
      text: 'Are the fries cooked in\nthe same oil as the falafel?',
      size: 106 / 148,
      fact: 'Her daughter is allergic to sesame. Check before you answer.',
      shortFact: 'Sesame allergy. Check before you answer.',
      line: 'Sesame allergy. Do the fries and falafel share oil?',
    },
    onCall: {
      text: 'Are the fries cooked in\nthe same oil as the falafel?',
      fact: 'Her daughter is allergic to sesame.',
    },
    talking: 'She asked about sesame. The menu has the answer.',
  },
  dana: {
    name: 'Dana Lee',
    firstName: 'Dana',
    initials: 'DL',
    them: 'her',
    about: {
      kind: 'order',
      order: mixedGrills(8, 'tonight', '8 PM'),
      offers: {
        later: mixedGrills(8, 'tonight', '8:30 PM'),
        evenLater: mixedGrills(8, 'tonight', '9 PM'),
        fewer: mixedGrills(5, 'tonight', '8 PM'),
      },
      asked: 'Dana asked for 8 mixed grills tonight at 8 PM',
      askedShort: 'She asked for 8 mixed grills, tonight 8 PM',
      spoken: 'Eight at 8 PM',
    },
    question: {
      text: '8 mixed grills,\ntonight 8 PM?',
      named: 'Dana wants 8 mixed\ngrills, tonight 8 PM?',
      size: 132 / 148,
      fact: '3 other mixed grills are already booked, 7 to 9 PM',
      shortFact: '3 others already booked, 7 to 9 PM',
      isBooking: true,
      line: '8 mixed grills, tonight 8 PM?',
    },
    onCall: {
      text: '8 mixed grills,\ntonight 8 PM',
      fact: 'Not confirmed yet. 3 others are booked, 7 to 9 PM',
    },
  },
  leo: {
    name: 'Leo Park',
    firstName: 'Leo',
    initials: 'LP',
    them: 'him',
    about: { kind: 'yesOrNo' },
    question: {
      text: 'Lamb kofta,\nno onions?',
      fact: 'The kitchen said yes all 6 times this week',
      shortFact: 'The kitchen said yes 6 times this week',
      line: 'Lamb kofta, no onions?',
    },
    onCall: { text: 'Lamb kofta,\nno onions', fact: 'Not confirmed yet.' },
    talking: 'He asked for no onions. The AI already knows the answer.',
  },
};

/** What the kitchen can offer instead, in button order. */
export const OFFERS: AnswerId[] = ['later', 'evenLater', 'fewer', 'cannot'];

/** "12 at 5:30". A whole hour is written out too, so the buttons line up: "12 at 6:00". */
const offerButton = ({ amount, time }: PlacedOrder) => {
  const clock = time.replace(/\s[AP]M$/, '');
  return `${amount} at ${clock.includes(':') ? clock : `${clock}:00`}`;
};

export function answerOf(caller: CallerId, answer: AnswerId): Answer {
  const { about } = CALLERS[caller];
  switch (answer) {
    case 'yes':
      return { button: 'Yes', order: about.kind === 'order' ? about.order : undefined };
    case 'no':
      return { button: 'No' };
    case 'cannot':
      return { button: "Can't do it" };
    default: {
      if (about.kind !== 'order') throw new Error(`${caller} can't be offered anything`);
      const order = about.offers[answer];
      return { button: offerButton(order), order };
    }
  }
}

/** A question nobody answered in time. */
export interface Missed {
  caller: CallerId;
  at: ClockTime;
}

/** Who else calls while Sam's question is in Missed. */
export const MISSED_LATER: Missed[] = [
  { caller: 'nina', at: at(18, 57) },
  { caller: 'ben', at: at(19, 2) },
];

/** The same text on one line. */
export const oneLine = (text: string) => text.replace('\n', ' ');

/** "Sam, Nina and Ben" */
export const listOf = (names: string[]) =>
  names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

/** The big text on the tablet while an answer can still be undone. */
export function sendingLine(
  id: CallerId,
  answer: AnswerId | null,
  told: 'onCall' | 'byText' | 'link',
) {
  if (answer === null) return 'No order';
  const { firstName } = CALLERS[id];
  const { button } = answerOf(id, answer);
  const isOffer = answer === 'later' || answer === 'evenLater' || answer === 'fewer';
  if (told === 'link') return isOffer ? `Saving\n${button}` : 'Saving the order';
  if (isOffer) return `Offering ${firstName}\n${button}`;
  return `${told === 'byText' ? 'Texting' : 'Telling'} ${firstName} ${answer === 'yes' ? 'yes' : 'no'}`;
}

/** What the bar at the bottom says about someone. */
export const BAR = {
  talking: (id: CallerId) => `AI is talking to ${CALLERS[id].name}`,
  saved: (id: CallerId, order: PlacedOrder) =>
    `${CALLERS[id].firstName} ordered ${order.amount} ${order.dish} for ${orderWhen(order)}`,
  savedDetail: (id: CallerId, { day }: PlacedOrder) =>
    `Saved for ${day}. The AI texted ${CALLERS[id].them} a link to pay.`,
};
