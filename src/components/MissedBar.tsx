import { ChatTextIcon } from '@phosphor-icons/react';
import { CALLERS, listOf, type CallerId } from '../data/callers';
import type { Act } from '../flow/useCall';
import { MissedAnswers } from './MissedAnswers';
import { SmallButton } from './SmallButton';
import './MissedBar.css';

/** Where a question goes when nobody answered it in time. With more than one, it opens the list. */
export function MissedBar({ callers, act }: { callers: CallerId[]; act: Act }) {
  const [oldest] = callers;
  const isOne = callers.length === 1;
  return (
    <section className={isOne ? 'missed-bar' : 'missed-bar missed-bar--several'}>
      <span className="missed-bar__icon">
        <ChatTextIcon size={34} weight="fill" aria-hidden />
      </span>
      <div className="missed-bar__text">
        <h2 className="missed-bar__title">
          {isOne ? `${CALLERS[oldest].name} is` : `${callers.length} people are`} waiting for an
          answer
        </h2>
        <p className="missed-bar__detail">
          {isOne ? CALLERS[oldest].question.line : listOf(callers.map((id) => CALLERS[id].name))}
        </p>
      </div>
      {isOne ? (
        <MissedAnswers page="board" caller={oldest} act={act} />
      ) : (
        <div className="missed-answers missed-answers--board">
          <SmallButton
            id="seeAll"
            label="See all"
            kind="primary"
            wide
            onTap={() => act({ type: 'openMissed' })}
          />
        </div>
      )}
    </section>
  );
}
