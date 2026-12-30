import { createClock, type Clock } from './Clock';

/** A clock of its own for each story in the case study, so they can stop and start separately. */
export interface StoryClock extends Clock {
  run(isRunning: boolean): void;
  /** Goes to `time`. With a pace of 0.5, time passes half as fast from there. */
  restart(time?: number, pace?: number): void;
}

let shared: Clock | undefined;

export function createStoryClock(
  startAt = 0,
  base: Clock = (shared ??= createClock()),
): StoryClock {
  const listeners = new Set<() => void>();
  let time = startAt;
  let pace = 1;
  let lastRead: number | null = null; // null while it stands still
  let stop = () => {};

  const sync = () => {
    if (lastRead !== null) {
      const real = base.sync();
      time += (real - lastRead) * pace;
      lastRead = real;
    }
    return time;
  };

  return {
    now: () => time,
    sync,
    subscribe(onFrame) {
      listeners.add(onFrame);
      return () => listeners.delete(onFrame);
    },
    run(isRunning) {
      if (isRunning === (lastRead !== null)) return;
      if (isRunning) {
        lastRead = base.sync();
        stop = base.subscribe(() => {
          sync();
          listeners.forEach((listener) => listener());
        });
      } else {
        sync();
        lastRead = null;
        stop();
      }
    },
    restart(at = 0, newPace = 1) {
      time = at;
      pace = newPace;
      if (lastRead !== null) lastRead = base.sync();
    },
  };
}
