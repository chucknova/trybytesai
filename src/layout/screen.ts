import { createContext, useContext } from 'react';
import type { Box } from '../motion/box';
import type { BarView } from '../scene';

/** The measurements of the tablet's screen that the animations need, in its own pixels. */
export interface Screen {
  /** Laid out for a phone, instead of the Figma layout scaled down. */
  compact: boolean;
  width: number;
  height: number;
  radius: number;
  /** How thick the orange edge is, and how round the card inside it. */
  edge: number;
  edgeRadius: number;
  /** The big timer: beside the question, or above it on a phone. */
  panel: Box;
  /** Where the text and buttons of a full card are. */
  content: { left: number; top: number; right: number };
  barHeight: Record<BarView['kind'], number>;
  /** A row of the Missed list, also while it shows what else could work. */
  row: { height: number; optionsHeight: number; gap: number };
  /** Question sizes, from the ideal to the smallest allowed. */
  headline: readonly number[];
  headlineBesidePanel: readonly number[];
}

const HEADLINE = [148, 132, 112, 100];
const HEADLINE_BESIDE_PANEL = [130, 112, 100];
const HEADLINE_COMPACT = [58, 52, 47, 43, 39, 35];
const HEADLINE_COMPACT_BESIDE_PANEL = [46, 42, 38, 35];

/** The Figma layout. Its size only differs in full screen, to fill iPads of another shape. */
export const wideScreen = (width = 1194, height = 834, radius = 24): Screen => ({
  compact: false,
  width,
  height,
  radius,
  edge: 20,
  edgeRadius: 28,
  panel: { x: width - 320, y: 0, width: 320, height },
  content: { left: 64, top: 54, right: width - 64 },
  barHeight: { talking: 112, saved: 112, reserved: 112, missed: 132 },
  row: { height: 204, optionsHeight: 224, gap: 16 },
  headline: HEADLINE,
  headlineBesidePanel: HEADLINE_BESIDE_PANEL,
});

export const compactScreen = (width: number, height: number): Screen => ({
  compact: true,
  width,
  height,
  radius: 18,
  edge: 9,
  edgeRadius: 14,
  panel: { x: 0, y: 0, width, height: height < 400 ? 74 : 92 },
  content: { left: 20, top: 20, right: width - 20 },
  barHeight: { talking: 78, saved: 92, reserved: 92, missed: 140 },
  row: { height: 166, optionsHeight: 218, gap: 10 },
  headline: HEADLINE_COMPACT,
  headlineBesidePanel: HEADLINE_COMPACT_BESIDE_PANEL,
});

export const ScreenContext = createContext<Screen>(wideScreen());
export const useScreen = () => useContext(ScreenContext);
