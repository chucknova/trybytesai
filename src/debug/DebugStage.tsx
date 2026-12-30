import { useState } from 'react';
import { FROZEN_CLOCK } from '../clock/Clock';
import { ClockContext } from '../clock/useClock';
import { Stage } from '../components/Stage';
import { SCENE_IDS, SCENES, type SceneId } from '../stills/scenes';
import './DebugStage.css';

function sceneFromUrl(): SceneId {
  const id = new URLSearchParams(location.search).get('debug');
  return SCENE_IDS.find((sceneId) => sceneId === id) ?? 'idle';
}

/** Opened with ?debug, or ?debug=saved-yes to land on one state. */
export default function DebugStage() {
  const [id, setId] = useState(sceneFromUrl);

  const show = (next: SceneId) => {
    history.replaceState(null, '', `?debug=${next}`);
    setId(next);
  };
  const step = (by: number) => {
    const index = SCENE_IDS.indexOf(id) + by + SCENE_IDS.length;
    show(SCENE_IDS[index % SCENE_IDS.length]);
  };

  return (
    <ClockContext value={FROZEN_CLOCK}>
      <Stage key={id} scene={SCENES[id]} act={() => {}} />
      <nav className="debug" aria-label="Debug: jump to a state">
        <button type="button" onClick={() => step(-1)} aria-label="Previous state">
          ←
        </button>
        <select value={id} onChange={(event) => show(event.target.value as SceneId)}>
          {SCENE_IDS.map((sceneId) => (
            <option key={sceneId}>{sceneId}</option>
          ))}
        </select>
        <button type="button" onClick={() => step(1)} aria-label="Next state">
          →
        </button>
      </nav>
    </ClockContext>
  );
}
