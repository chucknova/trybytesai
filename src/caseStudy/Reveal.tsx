import { m } from 'motion/react';
import type { ReactNode } from 'react';
import { REVEAL } from '../config/timing';

interface RevealProps {
  as?: 'div' | 'li' | 'header' | 'article';
  className?: string;
  /** Its place in a group that comes in one by one. */
  index?: number;
  children: ReactNode;
}

/** Rises into place the first time it is scrolled to. */
export function Reveal({ as = 'div', className, index = 0, children }: RevealProps) {
  const Tag = m[as];
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y: REVEAL.rise }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ ...REVEAL.transition, delay: index * REVEAL.stagger }}
    >
      {children}
    </Tag>
  );
}
