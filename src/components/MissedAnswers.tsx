import { answerOf, CALLERS, OFFERS, type CallerId } from '../data/callers';
import type { Reply } from '../flow/call';
import type { Act } from '../flow/useCall';
import { SmallButton } from './SmallButton';
import './MissedAnswers.css';

type Page = 'board' | 'missed';
type Choice = 'call' | 'yes' | 'no';

/** The board and the Missed list can both show the same question, so the page is part of the name. */
export const missedButtonId = (page: Page, caller: CallerId, choice: Choice | string) =>
  `${page}-${caller}-${choice}`;

interface MissedAnswersProps {
  page: Page;
  caller: CallerId;
  /** What is going on in this row of the list. */
  reply?: Reply;
  act: Act;
}

/** Call, Yes and No, for a question nobody answered in time. Then the options, or Undo. */
export function MissedAnswers({ page, caller, reply, act }: MissedAnswersProps) {
  const id = (choice: string) => missedButtonId(page, caller, choice);
  const rowClass = `missed-answers missed-answers--${page}`;

  if (reply?.name === 'sending') {
    return (
      <div className={`${rowClass} missed-answers--undo`}>
        <SmallButton
          id={id('undo')}
          label="Undo"
          wide
          shortcut="u"
          onTap={() => act({ type: 'undo', caller })}
        />
      </div>
    );
  }

  if (reply?.name === 'options') {
    return (
      <div className={`${rowClass} missed-answers--options`}>
        {OFFERS.map((answer) => (
          <SmallButton
            key={answer}
            id={id(answer)}
            label={answerOf(caller, answer).button}
            onTap={() => act({ type: 'answer', caller, answer })}
          />
        ))}
      </div>
    );
  }

  return (
    <div className={rowClass}>
      <SmallButton
        id={id('call')}
        label={`Call ${CALLERS[caller].firstName}`}
        kind="primary"
        wide
        shortcut="c"
        onTap={() => act({ type: 'call', caller })}
      />
      <SmallButton
        id={id('yes')}
        label="Yes"
        shortcut="y"
        onTap={() => act({ type: 'answer', caller, answer: 'yes' })}
      />
      <SmallButton
        id={id('no')}
        label="No"
        shortcut="n"
        onTap={() => act({ type: 'no', caller })}
      />
    </div>
  );
}
