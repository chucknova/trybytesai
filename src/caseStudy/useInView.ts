import { useEffect, useRef, useState } from 'react';

/** Whether the element touches the window, made bigger or smaller by `rootMargin`. */
export function useInView<E extends Element>(rootMargin: string, once = false) {
  const ref = useRef<E>(null);
  const [isInView, setIsInView] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        setIsInView(isIntersecting);
        if (isIntersecting && once) observer.disconnect();
      },
      { rootMargin },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [rootMargin, once]);
  return [ref, isInView] as const;
}
