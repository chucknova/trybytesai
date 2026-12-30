import type { Scene } from '../scene';

const MOMENTS = new Set([
  'deadline',
  'decidesAt',
  'lockedUntil',
  'undoUntil',
  'startedAt',
  'stoppedAt',
]);

/**
 * The still, as if it began at `now` instead of 0. So the clock can keep going, and a card that is on
 * its way out doesn't jump back in time.
 */
export const startScene = (scene: Scene, now: number): Scene => shift(scene, now) as Scene;

function shift(value: unknown, by: number): unknown {
  if (Array.isArray(value)) return value.map((item) => shift(item, by));
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => {
      if (typeof inner === 'number') return [key, MOMENTS.has(key) ? inner + by : inner];
      if (key === 'clock') return [key, { ...inner, at: inner.at + by }];
      return [key, shift(inner, by)];
    }),
  );
}
