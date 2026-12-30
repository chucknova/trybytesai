import { useSyncExternalStore } from 'react';

const subscribe = (onChange: () => void) => {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
};

/** Without the parts a phone's browser bars may cover, so scrolling doesn't change the layout. */
export function useWindowSize() {
  const width = useSyncExternalStore(subscribe, () => document.documentElement.clientWidth);
  const height = useSyncExternalStore(subscribe, () => document.documentElement.clientHeight);
  return { width, height };
}
