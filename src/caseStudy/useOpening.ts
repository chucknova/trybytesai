import { useLayoutEffect, useRef } from 'react';
import { OPENING } from '../config/timing';
import { isReduced } from '../motion/reduced';

const SKIP_ON = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

/** Straight to the page for anyone who comes back to it, or follows a link to one section. */
const isReturning = () =>
  location.hash !== '' ||
  window.scrollY > 0 ||
  (performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]).some(
    ({ type }) => type === 'back_forward',
  );

/**
 * The question arrives in the middle of the orange page, "yes" gets tapped, and the tablet grows out
 * of it while the question moves to its own place. Any scroll, tap or key jumps to the end.
 */
export function useOpening() {
  const cover = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (isReturning()) return;
    const root = document.documentElement;
    const animations: Animation[] = [];
    let isOver = false;

    const finish = () => {
      if (isOver) return;
      isOver = true;
      delete root.dataset.opening;
      animations.forEach((animation) => animation.cancel()); // everything rests in its own place
      SKIP_ON.forEach((event) => window.removeEventListener(event, finish));
    };

    root.dataset.opening = '';
    SKIP_ON.forEach((event) => window.addEventListener(event, finish, { passive: true }));

    // Without the right font, the words would be measured in the wrong place.
    const font = document.fonts.load('500 96px "Host Grotesk Variable"');
    const waited = new Promise((resolve) => setTimeout(resolve, OPENING.fontWait));
    void Promise.race([font, waited]).then(() => {
      if (isOver) return;
      animations.push(...(isReduced ? fadeIn(cover.current!) : open(cover.current!)));
      delete root.dataset.opening;
      void Promise.all(animations.map(({ finished }) => finished)).then(finish, () => {});
    });

    return finish;
  }, []);

  return cover;
}

const restOf = (cover: HTMLElement) => [
  ...cover.querySelectorAll('[data-rest]'),
  ...document.querySelectorAll('.menu'),
];

const fadeIn = (cover: HTMLElement) =>
  [...cover.querySelectorAll('.cover__question, .cover__tablet'), ...restOf(cover)].map((element) =>
    element.animate({ opacity: [0, 1] }, OPENING.reduced),
  );

function open(cover: HTMLElement): Animation[] {
  const { wordRise, wordStagger, tap, tapAt, grow, growAt, rest, restAt } = OPENING;
  const question = cover.querySelector('.cover__question')!;
  const words = [...question.querySelectorAll('.cover__word')];
  const yes = words.at(-1)!;
  const tablet = cover.querySelector('.cover__tablet')!;

  // Where the question starts: in the middle of the window, a little bigger if there is room.
  const place = question.getBoundingClientRect();
  const size = Math.min(1.3, (window.innerWidth - 32) / place.width);
  const from = {
    x: window.innerWidth / 2 - (place.left + place.width / 2),
    y: window.innerHeight / 2 - (place.top + place.height / 2),
  };
  const inTheMiddle = `translate(${from.x}px, ${from.y}px) scale(${size})`;

  // Where "yes" is by then, which is where the tablet comes out.
  const word = yes.getBoundingClientRect();
  const centre = { x: place.left + place.width / 2, y: place.top + place.height / 2 };
  const tapped = {
    x: centre.x + from.x + (word.left + word.width / 2 - centre.x) * size,
    y: centre.y + from.y + (word.top + word.height / 2 - centre.y) * size,
  };
  const end = tablet.getBoundingClientRect();
  const small = (word.width * size) / end.width;
  const outOfYes = `translate(${tapped.x - (end.left + end.width / 2)}px, ${
    tapped.y - (end.top + end.height / 2)
  }px) scale(${small})`;

  const at = (delay: number, timing: KeyframeAnimationOptions): KeyframeAnimationOptions => ({
    ...timing,
    delay,
    fill: 'both',
  });

  return [
    ...words.map((element, index) =>
      element.animate(
        { opacity: [0, 1], transform: ['translateY(0.5em)', 'none'] },
        at(index * wordStagger, wordRise),
      ),
    ),
    question.animate({ transform: [inTheMiddle, 'none'] }, at(growAt, grow)),
    yes.firstElementChild!.animate(
      { transform: ['none', 'scale(0.86)', 'none'] },
      { ...tap, delay: tapAt },
    ),
    tablet.animate({ transform: [outOfYes, 'none'] }, at(growAt, grow)),
    tablet.animate({ opacity: [0, 1] }, at(growAt, { duration: 90 })),
    // The whole window is orange until the tablet is out, then the orange draws back up to its place.
    cover
      .querySelector('.cover__sky')!
      .animate({ boxShadow: ['0 100vh 0 #d63f00', '0 0 0 #d63f00'] }, at(growAt, grow)),
    ...restOf(cover).map((element) => element.animate({ opacity: [0, 1] }, at(restAt, rest))),
  ];
}
