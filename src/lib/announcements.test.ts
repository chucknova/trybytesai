import { expect, it } from 'vitest';
import { SCENES, type SceneId } from '../stills/scenes';
import { announce, NOTHING_SAID } from './announcements';

/** Everything a screen reader would say while these states follow each other. */
function heard(...ids: SceneId[]) {
  let last = NOTHING_SAID;
  return ids.flatMap((id) => {
    const next = announce(last, SCENES[id]);
    const isNew = next.text !== last.text && next.text !== '';
    last = next;
    return isNew ? [next.text] : [];
  });
}

it('says the time once, and when the question moves to Missed', () => {
  expect(
    heard(
      'idle',
      'talking',
      'question',
      'question-10',
      'options',
      'asking-sam',
      'extra-time',
      'missed',
    ),
  ).toEqual(['10 seconds left to answer.', "Sam Rivera's question moved to Missed."]);
});

it('says both again on the next call', () => {
  const call: SceneId[] = ['idle', 'question', 'question-10', 'asking-sam', 'missed'];
  expect(heard(...call, ...call)).toHaveLength(4);
});

it('says nothing when a missed question is answered', () => {
  expect(heard('missed', 'missed-3', 'missed-list', 'texted-yes', 'missed-empty')).toEqual([
    "Sam Rivera's question moved to Missed.",
    '3 missed questions.',
  ]);
});
