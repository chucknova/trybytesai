import { useLayoutEffect, useRef, useState } from 'react';

/** Scale that fits a fixed-size design inside its container without reflowing it. */
export function useFitScale<T extends HTMLElement>(width: number, height: number, maxScale = 1) {
  const ref = useRef<T>(null);
  const [scale, setScale] = useState(maxScale);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const fit = Math.min(element.clientWidth / width, element.clientHeight / height, maxScale);
      if (fit > 0) setScale(fit);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [width, height, maxScale]);

  return { ref, scale };
}
