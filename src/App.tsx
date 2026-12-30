import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { lazy, Suspense, useEffect } from 'react';
import { Stage } from './components/Stage';
import { storyFrom } from './data/stories';
import { useCall, type Act } from './flow/useCall';
import { isReduced } from './motion/reduced';
import { sceneOf } from './scene';
import { unlockSound } from './sound/player';
import { useSounds } from './sound/useSounds';

const DebugStage = lazy(() => import('./debug/DebugStage'));
const isDebug = new URLSearchParams(location.search).has('debug');

export function App() {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion={isReduced ? 'always' : 'never'}>
        {isDebug ? (
          <Suspense>
            <DebugStage />
          </Suspense>
        ) : (
          <LiveCall />
        )}
      </MotionConfig>
    </LazyMotion>
  );
}

const storyInAddress = storyFrom(location.search);

function LiveCall() {
  const { state, act } = useCall(storyInAddress);
  useSounds(state);

  // A story opened from the case study starts without a tap, so the first one after that counts.
  useEffect(() => {
    if (!storyInAddress) return;
    const events = ['pointerup', 'keydown'] as const;
    const unlock = () => {
      unlockSound();
      events.forEach((event) => window.removeEventListener(event, unlock));
    };
    events.forEach((event) => window.addEventListener(event, unlock));
    return () => events.forEach((event) => window.removeEventListener(event, unlock));
  }, []);

  const startWithSound: Act = (action) => {
    if (action.type === 'start') unlockSound();
    act(action);
  };
  return <Stage scene={sceneOf(state)} act={startWithSound} />;
}
