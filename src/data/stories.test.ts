import { describe, expect, it } from 'vitest';
import { EDGE_CASES, linkTo, storyFrom } from './stories';

describe('opening the demo at a story', () => {
  it('finds the story in its own link', () => {
    for (const story of ['call', ...EDGE_CASES.map((edgeCase) => edgeCase.story)] as const) {
      expect(storyFrom(new URL(linkTo(story), 'https://example.test').search)).toBe(story);
    }
  });

  it('starts at the beginning without one, or with one it does not know', () => {
    expect(storyFrom('')).toBeUndefined();
    expect(storyFrom('?story=')).toBeUndefined();
    expect(storyFrom('?story=somethingElse')).toBeUndefined();
  });
});
