import { useEffect, useRef } from 'react';

/** False while a component first appears, so what is already there doesn't animate in. */
export function useHasMounted() {
  const hasMounted = useRef(false);
  useEffect(() => {
    hasMounted.current = true;
  }, []);
  return hasMounted;
}
