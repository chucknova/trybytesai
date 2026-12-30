import { useEffect, useState, useSyncExternalStore } from 'react';

/** A tablet held on its side: touch first, and bigger than any phone. */
const TABLET = window.matchMedia(
  '(orientation: landscape) and (min-width: 900px) and (min-height: 600px) and (hover: none) and (pointer: coarse)',
);

const subscribe = (onChange: () => void) => {
  TABLET.addEventListener('change', onChange);
  return () => TABLET.removeEventListener('change', onChange);
};

/** Shows only the tablet's screen, so an iPad can be held like the real thing. */
export function useFullScreen() {
  const isOffered = useSyncExternalStore(subscribe, () => TABLET.matches);
  const [isWanted, setIsWanted] = useState(false);

  // Leaving with the browser's own button or gesture counts too.
  useEffect(() => {
    const follow = () => {
      if (!document.fullscreenElement) setIsWanted(false);
    };
    document.addEventListener('fullscreenchange', follow);
    return () => document.removeEventListener('fullscreenchange', follow);
  }, []);

  return {
    isOffered,
    isFull: isOffered && isWanted,
    enter() {
      setIsWanted(true);
      // Older iPads can't hide the browser's bars. The rest still works there.
      document.documentElement.requestFullscreen?.().catch(() => {});
    },
    leave() {
      setIsWanted(false);
      if (document.fullscreenElement) void document.exitFullscreen();
    },
  };
}
