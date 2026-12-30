import {
  CheckCircleIcon,
  HandTapIcon,
  PhoneIcon,
  QuestionIcon,
  UsersThreeIcon,
} from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { TwoTone } from '../components/Caption';
import { SECTIONS } from './content';
import { Label } from './Label';
import { Reveal } from './Reveal';

/** Why the tablet exists. From Figma, word for word, except what the AI can't decide. */

const KNOWS = [
  'How much a lamb platter costs',
  'When the restaurant is open',
  'How pickup and delivery work',
];
const KITCHEN_DECIDES = [
  'Can we fit 12 more with 9 already booked?',
  'Is there enough lamb?',
  'Are enough people working?',
];

export const Problem = () => (
  <article className="part problem">
    <div className="problem__text">
      <Reveal as="header" className="opener">
        <Label icon={PhoneIcon}>The problem</Label>
        <h2 className="title" id="why-title">
          <TwoTone heading={SECTIONS.why.heading} />
        </h2>
        <p className="text">{SECTIONS.why.body}</p>
      </Reveal>
      <h3 className="problem__knows">What the AI knows</h3>
      <ul className="checks">
        {KNOWS.map((fact, index) => (
          <Reveal as="li" key={fact} index={index}>
            <CheckCircleIcon weight="fill" aria-hidden />
            {fact}
          </Reveal>
        ))}
      </ul>
    </div>
    <div className="card problem__card">
      <Reveal className="floating caller">
        <span className="caller__icon">
          <PhoneIcon weight="fill" aria-hidden />
        </span>
        <figure>
          <figcaption>Sam Rivera, a customer on the phone</figcaption>
          <blockquote>"I need 12 lamb platters for Friday at 5. Can you do that?"</blockquote>
        </figure>
      </Reveal>
      <Reveal className="floating unknown" index={2}>
        <h3>What the AI can't decide alone</h3>
        <ul>
          {KITCHEN_DECIDES.map((fact, index) => (
            <Reveal as="li" key={fact} index={4 + index * 2}>
              {fact}
            </Reveal>
          ))}
        </ul>
      </Reveal>
    </div>
  </article>
);

interface WayProps {
  index: number;
  label: string;
  title: string;
  body: string;
  example: ReactNode;
  cost: string;
}

const Way = ({ index, label, title, body, example, cost }: WayProps) => (
  <Reveal className="card way" index={index}>
    <p className="small">{label}</p>
    <h3 className="card__title">{title}</h3>
    <p className="card__text">{body}</p>
    <div className="glow">
      <div className="floating way__example">{example}</div>
    </div>
    <p className="way__cost">{cost}</p>
  </Reveal>
);

export const Today = () => (
  <article className="part">
    <Reveal as="header" className="opener">
      <Label icon={PhoneIcon}>How it works today</Label>
      <h2 className="title">
        <TwoTone heading={['Today, someone', 'has to stop and talk.']} />
      </h2>
      <p className="text">
        Bytes' help docs show two ways to handle a call the AI can't finish. Both need a person who
        is free to talk to Sam.
      </p>
    </Reveal>
    <div className="pair">
      <Way
        index={0}
        label="Way 1"
        title="Hand over the call"
        body="The AI alerts the team, and someone takes over the call."
        example={
          <>
            <span className="caller__icon caller__icon--ringing">
              <PhoneIcon weight="fill" aria-hidden />
            </span>
            <div>
              <p className="way__name">Sam Rivera</p>
              <p className="small">Waiting for a person</p>
            </div>
          </>
        }
        cost="Someone has to leave what they are doing and pick up the phone."
      />
      <Way
        index={1}
        label="Way 2"
        title="Leave a note"
        body="The AI writes down what Sam wants and saves it in Inbox."
        example={
          <div className="way__note">
            <p className="way__name">
              Sam Rivera <span className="small">8:22 AM</span>
            </p>
            <p>Needs 12 lamb platters by 5 PM Friday.</p>
          </div>
        }
        cost="Someone has to find time to call back. By then, Sam may have ordered somewhere else."
      />
    </div>
    <Reveal>
      <p className="statement statement--alone">
        What if the kitchen could answer without stopping to talk?
      </p>
    </Reveal>
  </article>
);

const Steps = ({ title, steps, isNew }: { title: string; steps: string[]; isNew?: boolean }) => (
  <Reveal className={isNew ? 'card steps steps--new' : 'card steps'} index={isNew ? 2 : 0}>
    <h3 className="card__title">{title}</h3>
    <ol>
      {steps.map((step, index) => (
        <Reveal as="li" key={step} index={(isNew ? 4 : 1) + index * 1.6}>
          <span className="steps__number" aria-hidden>
            {index + 1}
          </span>
          {step}
        </Reveal>
      ))}
    </ol>
  </Reveal>
);

export const Proposal = () => (
  <article className="part">
    <Reveal as="header" className="opener">
      <Label icon={HandTapIcon}>What I'm proposing</Label>
      <h2 className="title">
        <TwoTone heading={['One tap,', 'on the same call.']} />
      </h2>
      <p className="text">
        It works like a new waiter who leans into the kitchen and asks, "Chef, can we do 12 for
        Friday?" Then they go straight back to the customer.
      </p>
    </Reveal>
    <div className="pair">
      <Steps
        title="Today"
        steps={[
          'Sam asks for 12 lamb platters',
          'The AI hands over the call or leaves a note',
          'Someone stops to pick up or call back',
          'Sam waits, or orders somewhere else',
        ]}
      />
      <Steps
        isNew
        title="What I'm proposing"
        steps={[
          'Sam asks for 12 lamb platters',
          'The AI asks the shift lead on a tablet',
          'The shift lead taps Yes',
          'The AI finishes the order on the same call',
        ]}
      />
    </div>
  </article>
);

const Person = (props: { index: number; place: string; name: string; children: string }) => (
  <Reveal className="person" index={props.index}>
    <p className="small">{props.place}</p>
    <h3 className="card__title">{props.name}</h3>
    <p className="card__text">{props.children}</p>
  </Reveal>
);

export const WhoUsesIt = () => (
  <article className="part">
    <Reveal as="header" className="opener">
      <Label icon={UsersThreeIcon}>Who it's for</Label>
      <h2 className="title">
        <TwoTone heading={['Who uses', 'the tablet?']} />
      </h2>
      <p className="text">
        The shift lead. They stand where the kitchen meets the counter, so they see every order and
        can ask either side.
      </p>
    </Reveal>
    <div className="people">
      <Person index={0} place="In the kitchen" name="The cook">
        Hands are busy. Tells the shift lead what is possible, but never touches the tablet.
      </Person>
      <Reveal className="card person person--lead" index={1}>
        <p className="small">Between the two</p>
        <h3 className="card__title">The shift lead</h3>
        <p className="card__text">
          Answers the tablet. Sees every order, and can ask the cook or the counter.
        </p>
      </Reveal>
      <Person index={2} place="At the front" name="The counter">
        Serves guests and knows the bookings. Can help, but should stay with the guests.
      </Person>
    </div>
    <Reveal className="asides">
      <p>
        Big kitchens call this person the expediter, or "expo". In a small restaurant, it may be the
        owner.
      </p>
      <p>
        <strong>The owner</strong> uses it after closing, to approve what the AI has learned from
        the answers.
      </p>
    </Reveal>
  </article>
);

interface ChoiceProps {
  index: number;
  title: string;
  body: string;
  items: string[];
}

const Choice = ({ index, title, body, items }: ChoiceProps) => (
  <Reveal className="choice" index={index}>
    <h3 className="card__title">{title}</h3>
    <p className="card__text">{body}</p>
    <ul>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  </Reveal>
);

export const WhenToAsk = () => (
  <article className="part">
    <Reveal as="header" className="opener">
      <Label icon={QuestionIcon}>The first thing I had to work out</Label>
      <h2 className="title">
        <TwoTone heading={['When should the AI', 'interrupt the kitchen?']} />
      </h2>
    </Reveal>
    <div className="card choices">
      <Choice
        index={0}
        title="Ask the kitchen"
        body="The AI stays on the phone and waits for one tap"
        items={[
          'A big order, like 12 platters',
          'Food needed in 15 minutes',
          'A change to how a dish is made',
          "Not sure there's enough food left",
          "An allergy question the menu can't answer",
        ]}
      />
      <Choice
        index={1}
        title="Hand over the call"
        body="Someone picks up and talks to the caller"
        items={[
          'The caller asks for a person',
          "They're upset or want a refund",
          'The AI has misunderstood them twice',
        ]}
      />
      <Choice
        index={2}
        title="Don't interrupt"
        body="The AI deals with it alone"
        items={[
          'The answer is already in the menu, opening hours or policies',
          "It can wait, like someone asking about a job. The AI saves it in Inbox, Bytes' message list",
        ]}
      />
    </div>
    <Reveal className="rule">
      <p className="statement">
        My rule: only interrupt the kitchen if the answer depends on what's happening there right
        now, and someone can give it in one tap.
      </p>
      <p className="text">
        I designed the big order first. It is easy to understand, and the restaurant loses real
        money if Sam gives up.
      </p>
    </Reveal>
  </article>
);
