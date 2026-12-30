import { CornersInIcon, CornersOutIcon } from '@phosphor-icons/react';
import {
  useMemo,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { CASE_STUDY } from '../data/stories';
import type { Act } from '../flow/useCall';
import { useFullScreen } from '../hooks/useFullScreen';
import { useShortcuts } from '../hooks/useShortcuts';
import { useWindowSize } from '../hooks/useWindowSize';
import { fullScreen, layoutFor, phoneScreen, SIDE_SIZE, STACK_SIZE } from '../layout/layout';
import { wideScreen } from '../layout/screen';
import { createTapFilter } from '../lib/accidentalTaps';
import type { Scene } from '../scene';
import { Announcer } from './Announcer';
import { Caption } from './Caption';
import { ChatCard } from './ChatCard';
import { Controls } from './Controls';
import { FitBox } from './FitBox';
import { IconButton } from './IconButton';
import { MuteButton } from './MuteButton';
import { TabletFrame, TabletGlass } from './TabletFrame';
import { TabletScreen } from './TabletScreen';
import './Stage.css';

const FIGMA_SCREEN = wideScreen();

interface StageProps {
  scene: Scene;
  act: Act;
}

export function Stage({ scene, act }: StageProps) {
  // One place for every button: a double tap, or a held key, counts once.
  const [isAccidental] = useState(createTapFilter);
  const ignoreAccidentalTap = (event: MouseEvent) => {
    if ((event.target as Element).closest('button') && isAccidental(event)) event.stopPropagation();
  };
  const ignoreHeldKey = (event: KeyboardEvent) => {
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
  };
  useShortcuts();

  const { isOffered, isFull, enter, leave } = useFullScreen();

  return (
    <div className="page" onClickCapture={ignoreAccidentalTap} onKeyDownCapture={ignoreHeldKey}>
      {isFull ? (
        <FullScreen scene={scene} act={act} onLeave={leave} />
      ) : (
        <>
          <Beside scene={scene} act={act} />
          <footer className="page__footer">
            <p className="page__note">
              My own concept for Bytes AI, not an official project. The restaurant, callers and
              prices are made up.{' '}
              <a className="page__link" href={CASE_STUDY}>
                Read the case study
              </a>
            </p>
            <div className="page__buttons">
              {isOffered && <IconButton icon={CornersOutIcon} label="Full screen" onTap={enter} />}
              <MuteButton />
            </div>
          </footer>
        </>
      )}
      <Announcer scene={scene} />
    </div>
  );
}

const stageCallClass = ({ beside, controls }: Scene) => {
  if (controls.includes('cases')) return 'stage__call stage__call--cases';
  return beside === 'answersThisWeek' ? 'stage__call stage__call--week' : 'stage__call';
};

/** The caption and the chat with the tablet, arranged to fit the window. */
function Beside({ scene, act }: StageProps) {
  const { width, height } = useWindowSize();
  const kind = layoutFor(width, height);
  const isPhone = kind === 'phone' || kind === 'phone-side';
  const screen = useMemo(
    () => (isPhone ? phoneScreen(kind, width, height) : FIGMA_SCREEN),
    [isPhone, kind, width, height],
  );

  const stage: ReactNode = (
    <div className={`stage stage--${kind}${isPhone ? ' compact' : ''}`}>
      <div className="stage__side">
        <Caption {...scene.caption} />
        <div className={stageCallClass(scene)}>
          <ChatCard beside={scene.beside} />
          <Controls controls={scene.controls} act={act} />
        </div>
      </div>
      <TabletFrame screen={screen}>
        <TabletScreen view={scene.tablet} act={act} />
      </TabletFrame>
    </div>
  );

  return (
    <main className={isPhone ? 'page__main page__main--phone' : 'page__main'}>
      {isPhone ? stage : <FitBox {...(kind === 'stack' ? STACK_SIZE : SIDE_SIZE)}>{stage}</FitBox>}
    </main>
  );
}

/** Only the tablet's screen, edge to edge. The buttons for the viewer move into its top bar. */
function FullScreen({ scene, act, onLeave }: StageProps & { onLeave: () => void }) {
  const { width, height } = useWindowSize();
  const { scale, screen } = useMemo(() => fullScreen(width, height), [width, height]);

  return (
    <main
      className="full-screen"
      style={{ transform: `scale(${scale})`, '--scale': scale } as CSSProperties}
    >
      <TabletGlass screen={screen}>
        <TabletScreen
          view={scene.tablet}
          act={act}
          viewerButtons={
            <>
              <Controls
                controls={scene.controls.filter((control) => control !== 'cases')}
                act={act}
              />
              <IconButton icon={CornersInIcon} label="Exit full screen" onTap={onLeave} />
            </>
          }
        />
      </TabletGlass>
    </main>
  );
}
