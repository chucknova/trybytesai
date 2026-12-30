import { TAP } from '../config/timing';

/** The button with this name on the tablet, past any card that is on its way out. */
function buttonOn(tablet: HTMLElement, id: string) {
  const buttons = [...tablet.querySelectorAll<HTMLElement>(`[data-grow="${id}"]`)];
  return buttons.filter((button) => !button.closest('.call-card[inert]')).at(-1);
}

/** A fingertip comes in, presses the button and lifts off. */
export function tapOn(tablet: HTMLElement, finger: HTMLElement, id: string): Animation[] {
  const button = buttonOn(tablet, id);
  if (!button) return [];
  const area = finger.parentElement!.getBoundingClientRect();
  const { left, top, width, height } = button.getBoundingClientRect();
  const x = left - area.left + width * 0.56;
  const y = top - area.top + height * 0.58;
  const at = (dx: number, dy: number, scale: number) =>
    `translate(${x + dx}px, ${y + dy}px) translate(-50%, -50%) scale(${scale})`;

  return [
    finger.animate(
      [
        { opacity: 0, transform: at(36, 64, 1.25), easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
        { opacity: 1, transform: at(0, 0, 1.1), offset: 0.55, easing: 'ease-in' },
        { opacity: 1, transform: at(0, 0, 0.8), offset: 0.72 },
        { opacity: 1, transform: at(0, 0, 0.8), offset: 0.84, easing: 'ease-out' },
        { opacity: 0, transform: at(0, 0, 1.5) },
      ],
      { duration: TAP.length },
    ),
    button.animate(
      { transform: ['none', 'scale(0.95)', 'scale(0.95)', 'none'] },
      { duration: TAP.length * 0.32, delay: TAP.length * 0.6 },
    ),
  ];
}
