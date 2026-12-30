import { describe, expect, it } from 'vitest';
import { fullScreen, layoutFor, phoneScreen } from './layout';

describe('layoutFor', () => {
  it.each([
    ['a desktop', 1920, 1080, 'side'],
    ['a laptop', 1280, 720, 'side'],
    ['an iPad on its side', 1180, 820, 'side'],
    ['an iPad mini on its side', 1133, 744, 'side'],
    ['an iPad upright', 820, 1180, 'stack'],
    ['an iPhone', 390, 664, 'phone'],
    ['a small iPhone', 375, 553, 'phone'],
    ['an Android phone', 360, 640, 'phone'],
    ['a phone on its side', 844, 390, 'phone-side'],
  ])('fits %s', (_, width, height, kind) => {
    expect(layoutFor(width, height)).toBe(kind);
  });
});

it('keeps the phone-sized tablet inside the window', () => {
  for (const width of [320, 360, 390, 430]) {
    expect(phoneScreen('phone', width, 664).width).toBeLessThanOrEqual(width - 48);
  }
});

it('fills iPads of any shape without cropping the Figma layout', () => {
  for (const [width, height] of [
    [1180, 820],
    [1024, 768],
    [1366, 1024],
  ]) {
    const { scale, screen } = fullScreen(width, height);
    expect(screen.width * scale).toBeCloseTo(width);
    expect(screen.height * scale).toBeCloseTo(height);
    expect(screen.width).toBeGreaterThanOrEqual(1194);
    expect(screen.height).toBeGreaterThanOrEqual(833.9);
  }
});
