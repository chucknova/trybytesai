/** Kitchen clock times are minutes since midnight, so moving the clock is plain addition. */
export type ClockTime = number;

export const at = (hour24: number, minute: number): ClockTime => hour24 * 60 + minute;

/** 6:48 */
export function formatTime(time: ClockTime): string {
  const hour = Math.floor(time / 60) % 12 || 12;
  return `${hour}:${String(time % 60).padStart(2, '0')}`;
}

/** 6:48 PM */
export function formatClock(time: ClockTime): string {
  return `${formatTime(time)} ${Math.floor(time / 60) % 24 < 12 ? 'AM' : 'PM'}`;
}

/** 0:14 */
export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** 2 min 10 sec */
export function formatLength(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  return `${minutes > 0 ? `${minutes} min ` : ''}${seconds % 60} sec`;
}

/** Whole seconds until a deadline, as a countdown shows them: 2.1 seconds reads as 3. */
export const secondsLeft = (deadline: number, now: number) =>
  Math.max(0, Math.ceil((deadline - now) / 1000));
