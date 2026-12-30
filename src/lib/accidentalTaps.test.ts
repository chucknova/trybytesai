import { expect, it } from 'vitest';
import { createTapFilter } from './accidentalTaps';

const tap = (timeStamp: number, clientX = 100, clientY = 100) => ({ timeStamp, clientX, clientY });

it('counts a double tap on one spot once', () => {
  const isAccidental = createTapFilter();
  expect(isAccidental(tap(1_000))).toBe(false);
  expect(isAccidental(tap(1_220, 110, 95))).toBe(true);
  expect(isAccidental(tap(1_400))).toBe(true); // a third tap in the same burst
  expect(isAccidental(tap(1_900))).toBe(false);
});

it('blocks a tap somewhere else for 150ms at most', () => {
  const isAccidental = createTapFilter();
  isAccidental(tap(1_000));
  expect(isAccidental(tap(1_100, 600))).toBe(true);
  expect(isAccidental(tap(1_151, 600))).toBe(false);
});
