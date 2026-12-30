import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { lazy, Suspense } from 'react';
import { Stage } from './components/Stage';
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

function LiveCall() {
  const { state, act } = useCall();
  useSounds(state);
  const startWithSound: Act = (action) => {
    if (action.type === 'start') unlockSound();
    act(action);
  };
  return <Stage scene={sceneOf(state)} act={startWithSound} />;
}
