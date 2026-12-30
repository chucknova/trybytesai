import { expect, it } from 'vitest';
import type { Clock } from './Clock';
import { createStoryClock } from './storyClock';

function fakeBase() {
  const listeners = new Set<() => void>();
  let time = 0;
  const base: Clock = {
    now: () => time,
    sync: () => time,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  const pass = (ms: number) => {
    time += ms;
    listeners.forEach((listener) => listener());
  };
  return { base, pass, listeners };
}

it('stands still until it runs, and again once it is paused', () => {
  const { base, pass, listeners } = fakeBase();
  const clock = createStoryClock(4_000, base);
  pass(1_000);
  expect(clock.sync()).toBe(4_000);

  clock.run(true);
  pass(1_000);
  expect(clock.now()).toBe(5_000);

  clock.run(false);
  pass(1_000);
  expect(clock.sync()).toBe(5_000);
  expect(listeners.size).toBe(0); // costs nothing while it stands still
});

it('starts over, at its own pace', () => {
  const { base, pass } = fakeBase();
  const clock = createStoryClock(0, base);
  clock.run(true);
  pass(3_000);
  clock.restart(0, 0.5);
  expect(clock.now()).toBe(0);
  pass(1_000);
  expect(clock.now()).toBe(500);
});
