import type { CSSProperties, ReactNode } from 'react';
import { useFitScale } from '../hooks/useFitScale';
import './FitBox.css';

interface FitBoxProps {
  width: number;
  height: number;
  children: ReactNode;
}

/** Scales a fixed-size design down to fit the space it's given, without reflowing it. */
export function FitBox({ width, height, children }: FitBoxProps) {
  const { ref, scale } = useFitScale<HTMLDivElement>(width, height);
  const style = { width, height, transform: `scale(${scale})`, '--scale': scale } as CSSProperties;

  return (
    <div className="fit-box" ref={ref}>
      <div style={{ width: width * scale, height: height * scale }}>
        <div className="fit-box__content" style={style}>
          {children}
        </div>
      </div>
    </div>
  );
}
