import {
  answerOf,
  CALLERS,
  orderTotal,
  type AnswerId,
  type CallerId,
  type PlacedOrder,
} from './callers';

/** Everything that is said in the chats, and what the chat notes about the kitchen. */

export interface ChatMessage {
  from: 'ai' | 'caller' | 'note' | 'link';
  text: string;
  /** For a link: the order it pays for. */
  order?: PlacedOrder;
  /** A note about something that isn't settled yet. */
  isWaiting?: boolean;
  /** Leaves time to read the answer to their last question. */
  isNewQuestion?: boolean;
}

const ai = (text: string): ChatMessage => ({ from: 'ai', text });
const caller = (text: string): ChatMessage => ({ from: 'caller', text });
const note = (text: string): ChatMessage => ({ from: 'note', text });
const payLink = (order: PlacedOrder): ChatMessage => ({
  from: 'link',
  text: 'Pay for your Cedar Grill order',
  order,
});
const textTo = (id: CallerId, words: string) =>
  ai(`Hi ${CALLERS[id].firstName}, it's Cedar Grill. ${words}`);

/** What is said before the kitchen is asked, by everyone whose call can be watched. */
export const OPENINGS = {
  sam: [
    ai('Cedar Grill, hi. What can I get you?'),
    caller('Hi, I need 12 lamb platters for Friday at 5. Can you do that?'),
    ai("That's a big one, so let me check with the kitchen. One moment."),
  ],
  maya: [
    caller('Is there sesame in the garlic sauce?'),
    ai("No, there's no sesame in it. It's garlic, oil, lemon and salt."),
    {
      ...caller(
        'My daughter is allergic to sesame. Are the fries cooked in the same oil as the falafel?',
      ),
      isNewQuestion: true,
    },
    ai(
      "I don't have a confirmed answer, and I don't want to guess. Let me get someone who can check.",
    ),
  ],
  dana: [
    caller('Hi, can I get 8 mixed grills for pickup at 8 tonight?'),
    ai("I need to ask the kitchen. They're answering another call, and you're next."),
  ],
  leo: [
    caller('Can I get the lamb kofta with no onions?'),
    ai('Let me check with the kitchen. One moment.'),
  ],
  // Their calls are over by the time they show up in Missed.
  nina: [
    caller('Can I get 9 mixed grills for Sunday at 1?'),
    ai("They're still busy, so I'll text you the answer instead."),
    caller('Perfect, thanks.'),
  ],
  ben: [
    caller('Can I get 6 chicken platters at 8:30?'),
    ai("They're still busy, so I'll text you the answer instead."),
    caller('Sure, thank you.'),
  ],
} satisfies Record<CallerId, ChatMessage[]>;

/** Leo's call when the AI may answer by itself. */
export const LEO_ANSWERED_BY_AI = [
  OPENINGS.leo[0],
  ai('Yes, no problem. Anything else?'),
  note("The kitchen wasn't asked"),
  caller("No, that's all. Thanks."),
];

/** The pieces that are the same for everyone. */
export const CHAT = {
  askToHold: ai("They're still busy. Do you want to hold, or should I text you the answer?"),
  holds: caller("I'll hold a bit."),
  wantsText: caller('Text me, please.'),
  willText: [ai("Will do. I'll text you as soon as they answer.")],
  yourTurn: ai("Thanks for waiting. I'm asking them now."),
  toBeConfirmed: { ...note('Waiting for the kitchen to confirm'), isWaiting: true },
};

/** When nobody answered in time. */
export const stillBusy = (id: CallerId): ChatMessage[] =>
  id === 'maya'
    ? [
        ai(
          "Nobody can check right now, so I'll text you as soon as they do. I'll keep the fries off your order until then.",
        ),
        caller("Yes, that's fine. Thank you."),
      ]
    : [ai("They're still busy, so I'll text you the answer instead."), caller('OK, thanks.')];

export const handOver = (id: CallerId): ChatMessage[] => [
  ai(
    `I'm putting you through to the kitchen. They already have your ${
      CALLERS[id].about.kind === 'order' ? 'order details' : 'question'
    }.`,
  ),
  note('The kitchen joined the call'),
];

export const kitchenConfirmed = note('The kitchen confirmed');
export const kitchenSaved = note('The kitchen saved the order');
export const calledBack = (id: CallerId) =>
  note(`The kitchen called ${CALLERS[id].firstName} back`);

/** "5:30" from "5:30 PM", and "6" from "6 PM". */
const short = (time: string) => time.replace(/\s[AP]M$/, '');
const isTonight = ({ day }: PlacedOrder) => day === 'tonight';
const dayAt = ({ day, time }: PlacedOrder) => `${day} at ${time}`;
/** "platters" from "lamb platters" */
const lastWord = (dish: string) => dish.split(' ').at(-1);

/** What the chat says the kitchen did. */
export function kitchenNote(id: CallerId, answer: AnswerId): ChatMessage {
  const { button, order } = answerOf(id, answer);
  switch (answer) {
    case 'yes':
    case 'no':
      return note(`The kitchen tapped ${button}`);
    case 'cannot':
      return note("The kitchen can't do it");
    case 'fewer':
      return note(`The kitchen offered ${order!.amount} ${lastWord(order!.dish)}`);
    default:
      return note(`The kitchen offered ${button.split(' ').at(-1)}`);
  }
}

/** How the AI passes the answer on: during the call, in a text, or as a link after talking. */
export type Told = 'onCall' | 'byText' | 'link';

export function endingOf(id: CallerId, answer: AnswerId, told: Told): ChatMessage[] {
  const { about } = CALLERS[id];
  switch (about.kind) {
    case 'order':
      return orderEnding(id, answer, told, answerOf(id, answer).order ?? about.order);
    case 'allergy': {
      const isYes = answer === 'yes';
      const { says } = about.confirm[isYes ? 'yes' : 'no'];
      return [
        told === 'onCall' ? ai(says) : textTo(id, says),
        caller(
          isYes
            ? 'OK, no fries then. Thanks for checking.'
            : "Great, I'll have the fries. Thank you.",
        ),
      ];
    }
    case 'yesOrNo':
      return answer === 'yes'
        ? [
            told === 'onCall'
              ? ai('Yes, no problem. Anything else?')
              : textTo(id, 'Yes, we can make the lamb kofta with no onions.'),
            caller(told === 'onCall' ? "No, that's all. Thanks." : 'Great, thanks!'),
          ]
        : [
            told === 'onCall'
              ? ai("Sorry, they can't leave the onions out. Is that OK?")
              : textTo(id, "Sorry, we can't leave the onions out. Is that OK?"),
            caller("That's OK, thanks for checking."),
          ];
  }
}

function orderEnding(
  id: CallerId,
  answer: AnswerId,
  told: Told,
  order: PlacedOrder,
): ChatMessage[] {
  const { amount, dish, day, time } = order;
  const total = `$${orderTotal(order)}`;
  const onDay = isTonight(order) ? 'tonight' : `on ${day}`;

  if (told === 'link') {
    return [
      textTo(id, `Here's the link to pay ${total} for ${amount} ${dish}, ${dayAt(order)}.`),
      payLink(order),
      caller('Paid, thank you!'),
    ];
  }

  const onCall = told === 'onCall';
  const link = ai(
    onCall
      ? `Great. That's ${total}, and I'm texting you a link to pay.`
      : `Great. That's ${total}. Here's the link to pay.`,
  );
  switch (answer) {
    case 'yes':
      return onCall
        ? [
            ai(
              `The kitchen can do it. ${amount} ${dish}, ${dayAt(order)}, ${total}. I'm texting you a link to pay.`,
            ),
            payLink(order),
            caller('Amazing, paying now.'),
          ]
        : [
            textTo(
              id,
              `We can do ${amount} ${dish} for ${dayAt(order)}. That's ${total}. Here's the link to pay.`,
            ),
            payLink(order),
            caller('Paid, thank you!'),
          ];
    case 'fewer':
      return [
        onCall
          ? ai(`For ${time} they can do ${amount} ${lastWord(dish)}. Would that work?`)
          : textTo(
              id,
              `For ${dayAt(order)} we can do ${amount} ${lastWord(dish)}. Would that work?`,
            ),
        caller(`${amount} is enough, yes.`),
        link,
        payLink(order),
      ];
    case 'later':
    case 'evenLater':
      return [
        onCall
          ? ai(`They can have all ${amount} ready at ${time}. Does that work?`)
          : id === 'nina'
            ? textTo(id, `We can do all ${amount} at ${time} ${onDay}. Does that work?`)
            : textTo(id, `We can have all ${amount} ready at ${time} ${onDay}. Does that work?`),
        caller(
          onCall
            ? `${short(time)} is fine, yeah.`
            : id === 'nina'
              ? "Yes, that's great."
              : 'Yes, that works.',
        ),
        link,
        payLink(order),
      ];
    default:
      return [
        onCall
          ? ai(`Sorry, they can't take that on for ${day}. Should I check another day?`)
          : textTo(id, `Sorry, we can't take that on for ${day}. Should I check another day?`),
        caller(`No, it has to be ${day}. Thanks${onCall ? ' for checking' : ''}.`),
      ];
  }
}

/** The answers the kitchen gave to the same question, for the owner's suggestion. */
export const ANSWERS_THIS_WEEK = {
  count: '6x',
  title: 'No onions in the kofta',
  detail: 'Asked 6 times this week',
  answer: 'Kitchen said yes',
  times: [
    'Wednesday 7:02 PM',
    'Thursday 6:35 PM',
    'Friday 8:10 PM',
    'Saturday 7:44 PM',
    'Sunday 1:20 PM',
    'Tuesday 6:21 PM',
  ],
};
