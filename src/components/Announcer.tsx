import { useState } from 'react';
import { announce, NOTHING_SAID } from '../lib/announcements';
import type { Scene } from '../scene';

/** Tells screen readers what changed while nobody was touching the tablet. */
export function Announcer({ scene }: { scene: Scene }) {
  const [last, setLast] = useState(NOTHING_SAID);
  const next = announce(last, scene);
  if (next.text !== last.text || next.missed !== last.missed) setLast(next);

  return (
    <p className="visually-hidden" role="status" aria-live="assertive">
      {next.text}
    </p>
  );
}
