/** The device asks for less movement. Read once, when the page opens. */
export const isReduced =
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
