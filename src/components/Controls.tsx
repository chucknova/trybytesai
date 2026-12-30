import { EDGE_CASES } from '../data/stories';
import { SKIP_TO_TIME } from '../data/tickets';
import type { Act } from '../flow/useCall';
import { formatClock } from '../lib/time';
import type { Control } from '../scene';
import { PressButton } from './PressButton';
import './Controls.css';

interface ControlsProps {
  controls: Control[];
  act: Act;
}

const LABELS: Record<Exclude<Control, 'cases'>, string> = {
  start: 'Start the call',
  hold: "I'll hold a bit",
  textMe: 'Text me, please',
  skip: `Skip to ${formatClock(SKIP_TO_TIME)}`,
  tryAnother: 'Try another answer',
  startOver: 'Start over',
};

export function Controls({ controls, act }: ControlsProps) {
  const hasCases = controls.includes('cases');
  const row = (
    <div className="controls">
      {controls.map(
        (control) =>
          control !== 'cases' && (
            <PressButton
              key={control}
              className={control === 'start' ? 'control control--start' : 'control'}
              onTap={() => act({ type: control })}
            >
              {LABELS[control]}
            </PressButton>
          ),
      )}
    </div>
  );
  if (!hasCases) return row;

  return (
    <div className="controls-with-cases">
      {row}
      <h3 className="cases__title" id="cases-title">
        Or watch an edge case
      </h3>
      <ul className="cases" aria-labelledby="cases-title">
        {EDGE_CASES.map(({ story, title }) => (
          <li key={story}>
            <PressButton
              className="control control--case"
              onTap={() => act({ type: 'start', story })}
            >
              {title}
            </PressButton>
          </li>
        ))}
      </ul>
    </div>
  );
}
