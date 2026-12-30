import { useSyncExternalStore } from 'react';
import { FitBox } from '../components/FitBox';
import { TabletFrame } from '../components/TabletFrame';
import { TabletScreen } from '../components/TabletScreen';
import type { Act } from '../flow/useCall';
import { COMPACT_FRAME } from '../layout/layout';
import { compactScreen, wideScreen } from '../layout/screen';
import type { TabletView } from '../scene';

/** The demo's own tablet, as big as the page has room for. On a phone it has its own layout. */

const TABLET = { width: 1270, height: 910 };
const FIGMA_SCREEN = wideScreen();
const PHONE = window.matchMedia('(max-width: 599px)');
export const PHONE_SCREEN_HEIGHT = 400;

const onResize = (onChange: () => void) => {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
};

/** The width of the window on a phone. Otherwise nothing. */
export const usePhoneWidth = () =>
  useSyncExternalStore(onResize, () =>
    PHONE.matches ? document.documentElement.clientWidth : undefined,
  );

interface DeviceProps {
  view: TabletView;
  act: Act;
  /** What the page keeps free beside it on a phone, both sides together. */
  phoneMargin: number;
}

export function Device({ view, act, phoneMargin }: DeviceProps) {
  const phoneWidth = usePhoneWidth();
  if (phoneWidth !== undefined) {
    const width = phoneWidth - phoneMargin - COMPACT_FRAME;
    return (
      <div className="compact">
        <TabletFrame screen={compactScreen(width, PHONE_SCREEN_HEIGHT)}>
          <TabletScreen view={view} act={act} />
        </TabletFrame>
      </div>
    );
  }
  return (
    <FitBox {...TABLET}>
      <TabletFrame screen={FIGMA_SCREEN}>
        <TabletScreen view={view} act={act} />
      </TabletFrame>
    </FitBox>
  );
}
