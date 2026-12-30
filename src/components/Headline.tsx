import { m, type MotionValue } from 'motion/react';
import { useLayoutEffect, useRef, type CSSProperties, type Ref } from 'react';
import { useScreen } from '../layout/screen';
import { flip } from '../motion/useFlip';
import { Line } from './Line';
import './Headline.css';

interface HeadlineProps {
  text: string;
  besidePanel?: boolean;
  /** The biggest it may be, compared to the biggest there is. */
  size?: number;
  /** How many lines it may take before it gets smaller. */
  lines?: number;
  /** Bring the lines in one after the other, starting with this one's turn. */
  enterFrom?: number;
  /** The end of the text that repeats the tapped button, and grows out of its label. */
  answer?: { text: string; ref: Ref<HTMLSpanElement>; restOpacity: MotionValue<number> };
}

/** The biggest text on the tablet. Steps down in size until it fits on its lines. */
export function Headline({
  text,
  besidePanel = false,
  size: scale = 1,
  lines = 2,
  enterFrom,
  answer,
}: HeadlineProps) {
  const ref = useRef<HTMLHeadingElement>(null);
  const screen = useScreen();
  const steps = besidePanel ? screen.headlineBesidePanel : screen.headline;

  useLayoutEffect(() => {
    const fit = () => {
      const heading = ref.current;
      if (!heading) return;
      // An answer that is still growing would count as too wide.
      const growing = heading.querySelector<HTMLElement>('.headline__answer');
      const transform = growing?.style.transform ?? '';
      if (growing) growing.style.transform = '';
      // The smallest size is allowed a third line, so it is the fallback.
      for (const step of steps) {
        const size = step * scale;
        heading.style.setProperty('--headline-size', `${size}px`);
        const fitsLines = heading.offsetHeight <= size * lines + 1;
        if (fitsLines && heading.scrollWidth <= heading.clientWidth) break;
      }
      if (growing) growing.style.transform = transform;
    };
    fit();
    document.fonts.addEventListener('loadingdone', fit);
    return () => document.fonts.removeEventListener('loadingdone', fit);
  }, [text, steps, scale, lines, screen]);

  return (
    <h2
      className="headline"
      ref={ref}
      style={{ '--headline-size': `${steps[0] * scale}px` } as CSSProperties}
      {...flip('headline', 'text')}
    >
      {text.split('\n').map((line, index) => (
        <Line key={line} turn={enterFrom === undefined ? undefined : enterFrom + index}>
          {answer && line.endsWith(answer.text) ? (
            <>
              <m.span style={{ opacity: answer.restOpacity }}>
                {line.slice(0, -answer.text.length)}
              </m.span>
              <span className="headline__answer" ref={answer.ref}>
                {answer.text}
              </span>
            </>
          ) : answer ? (
            <m.span style={{ opacity: answer.restOpacity }}>{line}</m.span>
          ) : (
            line
          )}
        </Line>
      ))}
    </h2>
  );
}
