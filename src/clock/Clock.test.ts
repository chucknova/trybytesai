import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createClock } from './Clock';

let real = 0;
let hidden = false;
let onVisibility = () => {};

beforeEach(() => {
  real = 1_000;
  hidden = false;
  vi.stubGlobal('performance', { now: () => real });
  vi.stubGlobal('document', {
    get hidden() {
      return hidden;
    },
    addEventListener: (_: string, listener: () => void) => (onVisibility = listener),
  });
});
afterEach(() => vi.unstubAllGlobals());

const setHidden = (value: boolean) => {
  hidden = value;
  onVisibility();
};

it('follows real time, however far apart the reads are', () => {
  const clock = createClock();
  real += 5_000;
  expect(clock.sync()).toBe(5_000);
  real += 3;
  expect(clock.now()).toBe(5_000); // steady until the next read
  expect(clock.sync()).toBe(5_003);
});

it('pauses while the tab is hidden', () => {
  const clock = createClock();
  real += 2_000;
  setHidden(true);
  real += 60_000;
  expect(clock.sync()).toBe(2_000);
  setHidden(false);
  real += 500;
  expect(clock.sync()).toBe(2_500);
});
