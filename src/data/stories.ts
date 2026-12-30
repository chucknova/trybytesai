/** What can be watched: the call from the start, or one of the four edge cases. */
export type Story = 'call' | 'nobodyTaps' | 'allergy' | 'twoCalls' | 'alerts';

const STORIES: Story[] = ['call', 'nobodyTaps', 'allergy', 'twoCalls', 'alerts'];

/** The case study is the main page, and the demo is next to it. */
export const CASE_STUDY = '/';
export const DEMO = '/demo/';

/** The demo opened at one story, for the case study's Try it buttons. */
export const linkTo = (story: Story) => `${DEMO}?story=${story}`;

/** The story in the address, if there is one. */
export function storyFrom(search: string): Story | undefined {
  const wanted = new URLSearchParams(search).get('story');
  return STORIES.find((story) => story === wanted);
}

/** The edge cases, ranked as in Figma. */
export const EDGE_CASES: { story: Story; title: string }[] = [
  { story: 'nobodyTaps', title: 'Nobody taps in time' },
  { story: 'allergy', title: "Allergy questions the menu can't answer" },
  { story: 'twoCalls', title: 'Two calls at once' },
  { story: 'alerts', title: 'Too many alerts' },
];
