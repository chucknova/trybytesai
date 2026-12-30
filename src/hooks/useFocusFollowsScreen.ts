import { useEffect, useRef, type RefObject } from 'react';
import type { CallerId } from '../data/callers';
import { isReduced } from '../motion/reduced';

/** Undo, Go back, and Back to orders. */
const isGoingBack = (from: string, to: string) =>
  /^(sending|confirm|change)-/.test(from) || (from === 'missed' && to === 'board');

/**
 * Keeps the focus on what the tablet shows. A new card or list gets it, and going back returns it
 * to the button that was pressed there.
 */
export function useFocusFollowsScreen(
  root: RefObject<HTMLElement | null>,
  place: string,
  missed: CallerId[],
) {
  const lastPlace = useRef(place);
  const lastButton = useRef<Record<string, string>>({});

  useEffect(() => {
    const element = root.current!;
    const remember = ({ target }: Event) => {
      const id = (target as Element).closest<HTMLElement>('[data-grow]')?.dataset.grow;
      if (id) lastButton.current[lastPlace.current] = id;
    };
    element.addEventListener('focusin', remember);
    element.addEventListener('click', remember); // the letter keys press without focus
    return () => {
      element.removeEventListener('focusin', remember);
      element.removeEventListener('click', remember);
    };
  }, [root]);

  useEffect(() => {
    const previous = lastPlace.current;
    if (previous === place) return;
    lastPlace.current = place;

    const element = root.current!;
    if (element.closest('[inert]')) return; // playing by itself in the case study
    const card = [...element.querySelectorAll<HTMLElement>('.call-card:not([inert])')].at(-1);
    // On a very short phone, the buttons must not be below the edge of the screen.
    if (card) {
      element
        .closest('.tablet--compact')
        ?.scrollIntoView({ block: 'nearest', behavior: isReduced ? 'auto' : 'smooth' });
    }
    // Going back to the orders never takes the focus from the chat's own buttons.
    const focused = document.activeElement;
    if (!card && focused && focused !== document.body && !element.contains(focused)) return;

    const id = isGoingBack(previous, place) ? lastButton.current[place] : undefined;
    const button = id && element.querySelector<HTMLElement>(`[data-grow="${id}"]`);
    const wasAnswered =
      /^(board|missed)-/.test(id ?? '') && !missed.some((caller) => id!.includes(`-${caller}-`));
    const target =
      button && !wasAnswered && !button.closest('[inert]')
        ? button
        : (card ?? element.querySelector<HTMLElement>(`[data-surface="${place}"]`));
    target?.focus({ preventScroll: true });
    // Only when the place changes. `missed` is read at that moment.
  }, [root, place]);
}
