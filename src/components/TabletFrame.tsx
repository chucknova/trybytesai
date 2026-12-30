import type { CSSProperties, ReactNode } from 'react';
import { ScreenContext, type Screen } from '../layout/screen';
import './TabletFrame.css';

/** The device. In Figma a 1194 x 834 screen, 32px bezel and 6px metal edge, so 1270 x 910 in all. */
export function TabletFrame({ screen, children }: { screen: Screen; children: ReactNode }) {
  return (
    <div className={screen.compact ? 'tablet tablet--compact' : 'tablet'}>
      <span className="tablet__button tablet__button--volume-up" />
      <span className="tablet__button tablet__button--volume-down" />
      <span className="tablet__button tablet__button--power" />
      <div className="tablet__bezel">
        <img className="tablet__camera" src="/camera.svg" width={12} height={12} alt="" />
        <TabletGlass screen={screen}>{children}</TabletGlass>
      </div>
    </div>
  );
}

/** The screen without the device around it. */
export function TabletGlass({ screen, children }: { screen: Screen; children: ReactNode }) {
  const { compact, width, height, radius, edge, panel, barHeight } = screen;
  const style = {
    width,
    height,
    borderRadius: radius,
    '--edge': `${edge}px`,
    '--panel-width': `${panel.width}px`,
    '--panel-height': `${panel.height}px`,
    '--talking-bar': `${barHeight.talking}px`,
    '--saved-bar': `${barHeight.saved}px`,
    '--missed-bar': `${barHeight.missed}px`,
  } as CSSProperties;

  return (
    <ScreenContext value={screen}>
      <div className={compact ? 'tablet__screen compact' : 'tablet__screen'} style={style}>
        {children}
      </div>
    </ScreenContext>
  );
}
