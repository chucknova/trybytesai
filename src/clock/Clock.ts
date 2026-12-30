/** The one clock everything reads: timers, the chat, the bar, the ring and the numbers. */
export interface Clock {
  /** Milliseconds since the page opened, not counting time the tab was hidden. Fixed per frame. */
  now(): number;
  /** Reads the real time. Use it for taps, which land between frames. */
  sync(): number;
  /** Calls back on every frame. */
  subscribe(onFrame: () => void): () => void;
}

/** Based on timestamps, so slow or skipped frames never lose time. */
export function createClock(): Clock {
  const listeners = new Set<() => void>();
  let time = 0;
  let lastRead: number | null = document.hidden ? null : performance.now();
  let frame = 0;

  const sync = () => {
    if (lastRead !== null) {
      const real = performance.now();
      time += real - lastRead;
      lastRead = real;
    }
    return time;
  };

  const tick = () => {
    frame = requestAnimationFrame(tick);
    sync();
    listeners.forEach((listener) => listener());
  };

  document.addEventListener('visibilitychange', () => {
    sync();
    lastRead = document.hidden ? null : performance.now();
  });

  return {
    now: () => time,
    sync,
    subscribe(onFrame) {
      if (listeners.size === 0) frame = requestAnimationFrame(tick);
      listeners.add(onFrame);
      return () => {
        listeners.delete(onFrame);
        if (listeners.size === 0) cancelAnimationFrame(frame);
      };
    },
  };
}

/** Never moves. For the stills in the case study and behind ?debug. */
export const FROZEN_CLOCK: Clock = {
  now: () => 0,
  sync: () => 0,
  subscribe: () => () => {},
};
