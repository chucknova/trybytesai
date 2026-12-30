import { expect, it } from 'vitest';
import { SCENES } from '../stills/scenes';
import { startScene } from './startScene';

it('moves everything that is measured with the clock, and nothing else', () => {
  const { beside, tablet, caption } = startScene(SCENES.question, 60_000);
  expect(tablet.card).toMatchObject({ wait: { stage: 'first', deadline: 76_000 } });
  expect(beside).toMatchObject({ time: { timer: { startedAt: 38_000 } } });
  expect(tablet.clock).toEqual({ ...SCENES.question.tablet.clock, at: 60_000 });
  expect(caption).toEqual(SCENES.question.caption);

  // When a question was missed is a time of day.
  expect(startScene(SCENES['missed-list'], 60_000).tablet.missed).toEqual(
    SCENES['missed-list'].tablet.missed,
  );
});

it('starts at 0 as the still itself', () => {
  for (const scene of Object.values(SCENES)) expect(startScene(scene, 0)).toEqual(scene);
});
