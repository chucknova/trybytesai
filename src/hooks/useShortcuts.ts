import { useEffect } from 'react';

/** Y, N, T, C, U and M press the button that carries that letter, if one is on the screen. */
export function useShortcuts() {
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as Element).closest?.('input, select, textarea')) return;
      const buttons = [
        ...document.querySelectorAll<HTMLElement>(
          `[data-shortcut="${CSS.escape(event.key.toLowerCase())}"]`,
        ),
      ].filter((button) => !button.closest('[inert]'));
      if (buttons.length === 0) return;
      // The Missed list has several of each. The row with the focus goes first, then the oldest.
      const row = document.activeElement?.closest('li');
      const button = buttons.find((candidate) => row?.contains(candidate)) ?? buttons[0];
      event.preventDefault();
      button.click();
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, []);
}
