import { animate, type ValueAnimationTransition } from 'motion/react';
import { useLayoutEffect, useRef, type RefObject } from 'react';
import { isReduced } from './reduced';
import { clearBox, fitBox, layoutBox, mix, mixBox, type Box } from './box';

/**
 * How an element travels when the layout around it changes:
 * - `move`: slides from its old place
 * - `end`: slides so its right side follows
 * - `text`: slides, and grows or shrinks with its font size
 * - `center`: slides so its middle follows, for labels centered in a button
 * - `size`: slides, and grows or shrinks with its width
 * - `box`: changes size, with its corners kept round
 */
type FlipMode = 'move' | 'end' | 'text' | 'center' | 'size' | 'box';

interface Snapshot {
  element: HTMLElement;
  mode: FlipMode;
  box: Box;
  fontSize: number;
}

/** For the `data-flip` attributes that mark what should travel. */
export const flip = (id: string, mode: FlipMode) => ({ 'data-flip': id, 'data-flip-mode': mode });

function snapshot(root: HTMLElement): Map<string, Snapshot> {
  const elements = root.querySelectorAll<HTMLElement>('[data-flip]');
  return new Map(
    [...elements].map((element) => [
      element.dataset.flip!,
      {
        element,
        mode: element.dataset.flipMode as FlipMode,
        box: layoutBox(element, root),
        fontSize: parseFloat(getComputedStyle(element).fontSize),
      },
    ]),
  );
}

function draw({ element, mode, box, fontSize }: Snapshot, from: Snapshot, t: number) {
  if (mode === 'box') {
    const radius = parseFloat(getComputedStyle(element.parentElement!).borderTopLeftRadius);
    fitBox(element, mixBox(from.box, box, t), box, [radius, radius, radius, radius]);
    return;
  }
  const anchor = mode === 'center' ? 0.5 : mode === 'end' ? 1 : 0;
  const offsetX = from.box.x - box.x + (from.box.width - box.width) * anchor;
  const offsetY = from.box.y - box.y + (from.box.height - box.height) * anchor;
  const startScale =
    mode === 'text' ? from.fontSize / fontSize : mode === 'size' ? from.box.width / box.width : 1;
  const scale = mix(startScale, 1, t);
  element.style.transform = `translate(${offsetX * (1 - t)}px, ${offsetY * (1 - t)}px) scale(${scale})`;
}

/** Glides every marked element from its old place to its new one whenever `layout` changes. */
export function useFlip(
  ref: RefObject<HTMLElement | null>,
  layout: string,
  transition: ValueAnimationTransition<number>,
) {
  const last = useRef<Map<string, Snapshot>>(null);

  useLayoutEffect(() => {
    if (!ref.current) return;
    const before = last.current;
    const after = snapshot(ref.current);
    last.current = after;

    const moves = [...after].flatMap(([id, to]) => {
      const from = before?.get(id);
      return from && from.element === to.element ? [{ from, to }] : [];
    });
    if (!before || moves.length === 0) return;

    if (isReduced) {
      const fadeAll = (opacity: number) =>
        moves.forEach(({ to }) => (to.element.style.opacity = `${opacity}`));
      const fade = animate(0, 1, { ...transition, onUpdate: fadeAll });
      return () => {
        fade.stop();
        fadeAll(1);
      };
    }

    const drawAll = (t: number) => moves.forEach(({ from, to }) => draw(to, from, t));
    const clear = () => moves.forEach(({ to }) => clearBox(to.element));
    drawAll(0);
    const motion = animate(0, 1, { ...transition, onUpdate: drawAll, onComplete: clear });
    return () => {
      motion.stop();
      clear();
    };
    // The transition is a constant.
  }, [ref, layout]);
}
