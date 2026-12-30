/** What can be watched: the call from the start, or one of the four edge cases. */
export type Story = 'call' | 'nobodyTaps' | 'allergy' | 'twoCalls' | 'alerts';

/** The edge cases, ranked as in Figma. */
export const EDGE_CASES: { story: Story; title: string }[] = [
  { story: 'nobodyTaps', title: 'Nobody taps in time' },
  { story: 'allergy', title: "Allergy questions the menu can't answer" },
  { story: 'twoCalls', title: 'Two calls at once' },
  { story: 'alerts', title: 'Too many alerts' },
];
