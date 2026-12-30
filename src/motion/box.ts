/**
 * Geometry for elements that move or change size. Motion's own layout animations measure the
 * screen, which goes wrong inside the scaled-down tablet, so this measures the layout instead.
 */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Where an element sits inside `root`, in unscaled pixels, whatever is animating. */
export function layoutBox(element: HTMLElement, root: Element): Box {
  let x = 0;
  let y = 0;
  for (
    let node: HTMLElement | null = element;
    node && node !== root;
    node = node.offsetParent as HTMLElement | null
  ) {
    x += node.offsetLeft + (node === element ? 0 : node.clientLeft);
    y += node.offsetTop + (node === element ? 0 : node.clientTop);
  }
  return { x, y, width: element.offsetWidth, height: element.offsetHeight };
}

export const mix = (from: number, to: number, t: number) => from + (to - from) * t;

/** 0 before `start`, 1 after `end`, and a straight line in between. */
export const ramp = (value: number, start: number, end: number) =>
  Math.min(1, Math.max(0, (value - start) / (end - start)));

export const mixBox = (from: Box, to: Box, t: number): Box => ({
  x: mix(from.x, to.x, t),
  y: mix(from.y, to.y, t),
  width: mix(from.width, to.width, t),
  height: mix(from.height, to.height, t),
});

/**
 * Draws an element that rests at `rest` as if it were at `shown`, with a transform. The corners
 * (top left, top right, bottom right, bottom left) are corrected so they stay round.
 * Needs `transform-origin: 0 0`.
 */
export function fitBox(element: HTMLElement, shown: Box, rest: Box, corners: readonly number[]) {
  const scaleX = shown.width / rest.width;
  const scaleY = shown.height / rest.height;
  element.style.transform = `translate(${shown.x - rest.x}px, ${shown.y - rest.y}px) scale(${scaleX}, ${scaleY})`;
  const radii = (scale: number) => corners.map((radius) => `${radius / scale}px`).join(' ');
  element.style.borderRadius = `${radii(scaleX)} / ${radii(scaleY)}`;
}

export function clearBox(element: HTMLElement) {
  element.style.transform = '';
  element.style.borderRadius = '';
}
