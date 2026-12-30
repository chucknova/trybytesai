import { compactScreen, wideScreen, type Screen } from './screen';

/**
 * - `side`: the Figma frame, with the chat beside the tablet
 * - `stack`: a tablet held upright, with the chat above the same tablet
 * - `phone`: the chat above a tablet with its own layout for small screens
 * - `phone-side`: the same with a phone on its side
 */
export type LayoutKind = 'side' | 'stack' | 'phone' | 'phone-side';

/** The caption and chat with the tablet, at the size they have in the 1920 x 1080 frames. */
export const SIDE_SIZE = { width: 1782, height: 910 };
export const STACK_SIZE = { width: 1282, height: 1470 };

/** Smaller than this, the tablet's text gets too small to read, so it gets the phone layout. */
const SMALLEST_SCALE = 0.5;
/** What the page keeps around the stage: its padding and the footer. */
const AROUND = { width: 32, height: 84 };

/** The metal and the bezel around the screen of the phone-sized tablet, both sides together. */
export const COMPACT_FRAME = 24;
const COMPACT_HEIGHT = { min: 356, max: 560 };
/** What a phone needs around that screen: the caption, the chat, the controls and the footer. */
const AROUND_COMPACT = 392;

const scaleFor = (size: typeof SIDE_SIZE, width: number, height: number) =>
  Math.min((width - AROUND.width) / size.width, (height - AROUND.height) / size.height);

export function layoutFor(width: number, height: number): LayoutKind {
  const side = scaleFor(SIDE_SIZE, width, height);
  const stack = scaleFor(STACK_SIZE, width, height);
  if (Math.max(side, stack) >= SMALLEST_SCALE) return side >= stack ? 'side' : 'stack';
  return width > height && width >= 640 ? 'phone-side' : 'phone';
}

const clamp = (min: number, value: number, max: number) => Math.min(max, Math.max(min, value));

/** The screen of the phone-sized tablet, as big as the window has room for. */
export function phoneScreen(kind: LayoutKind, width: number, height: number): Screen {
  if (kind === 'phone-side') {
    const { min, max } = COMPACT_HEIGHT;
    return compactScreen(
      Math.round(width * 0.58) - COMPACT_FRAME,
      clamp(min, height - 24 - COMPACT_FRAME, max),
    );
  }
  const screenWidth = Math.min(width, 520) - 24 - COMPACT_FRAME;
  return compactScreen(
    screenWidth,
    clamp(
      COMPACT_HEIGHT.min,
      Math.min(Math.round(height * 0.54), height - AROUND_COMPACT),
      COMPACT_HEIGHT.max,
    ),
  );
}

/** Fills the window with the screen alone. Returns its size, and the scale to show it at. */
export function fullScreen(width: number, height: number) {
  const base = wideScreen();
  const scale = Math.min(width / base.width, height / base.height);
  return { scale, screen: wideScreen(width / scale, height / scale, 0) };
}
