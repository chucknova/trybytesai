import { CALLERS, type AnswerId, type CallerId } from './callers';

/** The heading beside the tablet: a dark part, then an optional softer part. */
export interface Caption {
  heading: [string, string?];
  body: string;
}

/**
 * From the Figma frames, except the ones marked as drafts, which have no frame. The frames are about
 * one caller each. Where another caller can get there too, the name is filled in.
 */
export const CAPTIONS = {
  // Draft
  idle: {
    heading: ['The phone', 'rings.'],
    body: "Start the call, then watch the tablet when Sam asks for something the AI can't say yes to by itself.",
  },

  /* On the phone */

  talking: {
    heading: ['The AI answers', 'the phone.'],
    body: 'The kitchen keeps working. A bar at the bottom of the tablet tells the shift lead that a call is going on and may need an answer.',
  },
  question: {
    heading: ['The tablet asks', 'the kitchen.'],
    body: 'The AI asks Sam to wait and puts his question on the tablet. The shift lead has 20 seconds to tap an answer.',
  },
  bigTimer: {
    heading: ['10 seconds left', 'to answer.'],
    body: 'The tablet chimes again and the timer gets bigger, so people can see it from across the kitchen.',
  },

  /* Allergy questions */

  menuKnows: {
    heading: ['The menu has', 'the answer.'],
    body: 'The AI already knows the ingredients and allergens on the menu. It tells Maya, and nobody in the kitchen is interrupted.',
  },
  allergyQuestion: {
    heading: ["The menu doesn't say."],
    body: "The AI doesn't guess, so it asks the kitchen. The allergy is shown under the question, so the shift lead knows to check first.",
  },
  confirm: {
    heading: ['One more check', "before it's sent."],
    body: 'Allergy answers need a second tap. The tablet shows what the AI will say, so someone in a rush can catch a mistake.',
  },
  allergyMissed: {
    heading: ['Nobody can check', 'right now.'],
    body: "Maya's question goes to Missed, and the fries stay off her order until someone has checked. The answer still needs a second tap.",
  },
  // Draft
  allergyAnswered: {
    heading: ["Maya's answer", 'is checked.'],
    body: 'Someone in the kitchen looked, and confirmed it with a second tap. The AI only passed it on.',
  },
  // Draft
  allergyCall: {
    heading: ['The kitchen takes', 'the call.'],
    body: "The shift lead talks to Maya. Her question is on the screen, so she doesn't have to repeat it.",
  },
  // Draft
  allergyCalled: {
    heading: ['The kitchen', 'hangs up.'],
    body: "Maya heard it from someone who could check, so the tablet goes back to tonight's orders.",
  },

  /* Two calls at once */

  firstOfTwo: {
    heading: ['One question', 'at a time.'],
    body: 'Sam called first, so his question shows first. His name is in the big text, and the tablet says Dana is next.',
  },
  knowsNext: {
    heading: ['Dana knows', "she's next."],
    body: "While the kitchen answers Sam, the AI tells Dana why she's waiting. Her 20 seconds don't start until her question is on the screen.",
  },
  secondOfTwo: {
    heading: ["Dana's question", 'comes up.'],
    body: "Her name and order are in the big text. The buttons stay faded for one second, so a second tap meant for Sam can't answer Dana.",
  },

  /* Too many alerts */

  suggestion: {
    heading: ['The AI suggests.', 'The owner decides.'],
    body: "The AI keeps track of the kitchen's answers. When one never changes, it asks the owner after closing if it can answer by itself.",
  },
  notInterrupted: {
    heading: ['Nobody is interrupted.'],
    body: 'The next caller asks for no onions, and the AI says yes by itself. The owner can turn this off at any time.',
  },
  // Draft
  askedAgain: {
    heading: ['The kitchen', 'is asked again.'],
    body: 'The owner wants to keep deciding, so the next caller who asks for no onions still has to wait for a tap.',
  },

  /* Missed */

  severalMissed: {
    heading: ['See what', 'was missed.'],
    body: 'When more than one question is missed, the bar says how many. See all opens the list, and so does the button at the top.',
  },
  missedList: {
    heading: ['All of them', 'in one place.'],
    body: 'The oldest is first. Each one can be called or answered from here, and the tablet chimes once more after 10 minutes.',
  },
  // Draft: the frame is about three questions
  oneInList: {
    heading: ['Everything missed', 'in one place.'],
    body: 'It can be called or answered from here, and the tablet chimes once more after 10 minutes.',
  },
  nothingMissed: {
    heading: ['Everyone has', 'an answer.'],
    body: 'When the list is empty, the tablet says so, and the shift lead can go back to the orders.',
  },
} satisfies Record<string, Caption>;

const HE = { him: 'he', her: 'she', them: 'they' };
const HIS = { him: 'his', her: 'her', them: 'their' };
const capital = (word: string) => word[0].toUpperCase() + word.slice(1);

const words = (id: CallerId) => {
  const { firstName: name, them } = CALLERS[id];
  return {
    name,
    them,
    he: HE[them],
    He: capital(HE[them]),
    his: HIS[them],
    His: capital(HIS[them]),
  };
};

/** The ones that can be about any caller. */
export const CAPTION_FOR = {
  // Draft
  asking: (id: CallerId): Caption => {
    const { name, he, them } = words(id);
    return {
      heading: ['Nobody taps', 'in time.'],
      body: `The AI asks ${name} if ${he} wants to hold or get a text. Answer for ${them} with the buttons below the chat.`,
    };
  },
  extra: (id: CallerId): Caption => {
    const { name, he, He } = words(id);
    return {
      heading: ['25 extra seconds', 'to answer.'],
      body: `The time runs out, so the AI asks ${name} if ${he} wants to hold or get a text. ${He} holds, and the kitchen gets 25 more seconds.`,
    };
  },
  options: (id: CallerId): Caption => ({
    heading: ['Someone taps No.'],
    body: `The tablet asks what the kitchen could do instead, so the AI has something to offer ${words(id).name}.`,
  }),
  missed: (id: CallerId): Caption => {
    const { name, them } = words(id);
    return {
      heading: [`${name}'s question`, 'goes to Missed.'],
      body: `Still no answer, so the AI will text ${name}. The shift lead can call ${them} later, or tap Yes or No and the AI texts ${them}.`,
    };
  },
  onCall: (id: CallerId): Caption => {
    const { name, he, His } = words(id);
    const isOrder = CALLERS[id].about.kind === 'order';
    return {
      heading: ['The kitchen takes', 'the call.'],
      body: `The shift lead taps Take the call, and the AI connects them to ${name}. ${His} ${isOrder ? 'order' : 'question'} is on the screen, so ${he} doesn't have to repeat it.`,
    };
  },
  callBack: (id: CallerId): Caption => {
    const { name, His } = words(id);
    return {
      heading: [`Call ${name}`, 'back.'],
      body:
        CALLERS[id].about.kind === 'order'
          ? `Call is the main button, because a big order is quicker to sort out by talking. ${His} order stays on the screen.`
          : `Call is the main button, because some questions are quicker to sort out by talking. ${His} question stays on the screen.`,
    };
  },
  afterCall: (id: CallerId): Caption => {
    const { name } = words(id);
    return {
      heading: ['After the call,', 'save the order.'],
      body: `The shift lead talked to ${name}, not the AI. So the tablet asks how it went, and the AI texts ${name} a link to pay.`,
    };
  },
  // Draft
  called: (id: CallerId): Caption => ({
    heading: ['The kitchen', 'hangs up.'],
    body: `The shift lead spoke to ${words(id).name} directly, so the tablet goes back to tonight's orders.`,
  }),
  // Draft
  linkSent: (id: CallerId): Caption => {
    const { name, He } = words(id);
    return {
      heading: [`${name}'s order`, 'is saved.'],
      body: `${He} settled it with the shift lead, and the AI texts the link to pay, so nobody types an order in by hand.`,
    };
  },
  inListYes: (id: CallerId): Caption => ({
    heading: ['Or just', 'tap Yes.'],
    body: `The AI texts ${words(id).name}, so nobody has to pick up a phone. There are 3 seconds to undo, and the other questions stay open.`,
  }),
  inListNo: (id: CallerId): Caption => {
    const { about } = CALLERS[id];
    const { name } = words(id);
    return {
      heading: ['Tap No,', 'offer something else.'],
      body:
        about.kind === 'order'
          ? `${about.spoken} won't work, so the kitchen picks what it can do. The AI texts that to ${name}.`
          : `The AI texts the answer to ${name}, so nobody has to pick up a phone.`,
    };
  },
  textedYes: (id: CallerId): Caption => {
    const { name, he } = words(id);
    return {
      heading: ['Or just', 'tap Yes.'],
      body: `Nobody has to pick up a phone. The AI texts ${name} the answer with a link to pay, and ${he} comes off the Missed list.`,
    };
  },
};

const UNDO_OFFER = 'The kitchen has 3 seconds to undo a wrong tap.';
const NO_PICK_UP =
  'The restaurant keeps the order, and nobody in the kitchen had to pick up the phone.';

/** While an answer can still be undone, and while the AI passes it on. */
export function sendingCaption(id: CallerId, answer: AnswerId, offer: string): Caption {
  const { name } = words(id);
  switch (answer) {
    case 'yes':
      return {
        heading: ['Someone taps Yes.'],
        body: `Nobody has to pick up the phone. There are 3 seconds to undo a wrong tap, then the AI gives ${name} the answer.`,
      };
    case 'later':
    case 'evenLater':
      return {
        heading: [`They offer ${offer}`, 'instead.'],
        body: `${UNDO_OFFER} ${name} hasn't heard the new time yet.`,
      };
    // Draft
    case 'fewer':
      return {
        heading: [`They offer ${offer}`, 'instead.'],
        body: `${UNDO_OFFER} ${name} hasn't heard the new number yet.`,
      };
    // Draft
    case 'no':
    case 'cannot':
      return {
        heading: ["They can't", 'do it.'],
        body: `${UNDO_OFFER} ${name} hasn't heard the answer yet.`,
      };
  }
}

export function endingCaption(id: CallerId, answer: AnswerId, offer: string): Caption {
  const { name, He } = words(id);
  const about = CALLERS[id].about;
  if (answer === 'yes' && about.kind === 'order') {
    const { them } = CALLERS[id];
    return about.order.day === 'tonight'
      ? {
          // Draft
          heading: [`${name}'s order`, 'is placed.'],
          body: `The AI texts ${them} a link to pay, and nobody in the kitchen had to pick up the phone.`,
        }
      : {
          heading: [`${name}'s order`, 'is placed.'],
          body: `The AI texts ${them} a link to pay. The order is for ${about.order.day}, so it stays off tonight's tickets and nobody cooks it early.`,
        };
  }
  switch (answer) {
    // Draft
    case 'yes':
      return {
        heading: [`${name} has`, 'an answer.'],
        body: 'It took one tap, but the kitchen was interrupted for a question it always answers the same way.',
      };
    case 'later':
    case 'evenLater':
    case 'fewer':
      return { heading: [`${name} says yes`, `to ${offer}.`], body: NO_PICK_UP };
    // Draft
    case 'no':
      return {
        heading: [`${name} has`, 'an answer.'],
        body: `${He} hears it right away, and nobody in the kitchen had to pick up the phone.`,
      };
    // Draft
    case 'cannot':
      return {
        heading: [`${name} doesn't`, 'order.'],
        body: `${He} gets a clear answer right away, and nobody in the kitchen had to pick up the phone.`,
      };
  }
}
