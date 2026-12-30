import { PauseIcon, PlayIcon } from '@phosphor-icons/react';
import { useRef } from 'react';
import { ClockContext, useClock } from '../clock/useClock';
import { TwoTone } from '../components/Caption';
import { ChatCard } from '../components/ChatCard';
import { FitBox } from '../components/FitBox';
import { chatWith, messagesBy } from './chatSoFar';
import type { Step } from './content';
import { Device, usePhoneWidth } from './Device';
import { useInView } from './useInView';
import { useStory, type Moment } from './useStory';

const CHAT = { width: 482, height: 448 }; // with its glass edge
const PHONE_MARGIN = 24;
const ignore = () => {};

interface StoryPlayerProps {
  /** For screen readers: which story this is. */
  name: string;
  steps: Step[];
  /** The level under the heading above it. */
  heading: 'h3' | 'h4';
}

/** A story from the demo that plays by itself. Every step can be chosen, and it can be paused. */
export function StoryPlayer({ name, steps, heading: Heading }: StoryPlayerProps) {
  const [root, isNear] = useInView<HTMLDivElement>('100% 0px', true);
  const [stage, isInView] = useInView<HTMLDivElement>('-34% 0px -34% 0px');
  const tablet = useRef<HTMLDivElement>(null);
  const finger = useRef<HTMLSpanElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const { clock, at, isPaused, isChosen, toggle, choose } = useStory(steps, isInView, {
    tablet,
    finger,
    line,
  });

  return (
    <div className="story" role="group" aria-label={name} ref={root}>
      <div className="story__captions" aria-live={isChosen ? 'polite' : 'off'}>
        {steps.map(({ heading, body }, index) => (
          <div
            key={index}
            className={index === at.step ? 'story__caption story__caption--on' : 'story__caption'}
          >
            <Heading className="story__heading">
              <TwoTone heading={heading} />
            </Heading>
            <p className="story__body">{body}</p>
          </div>
        ))}
      </div>
      <ClockContext value={clock}>
        <div
          className="story__stage"
          ref={stage}
          onClick={() => choose((at.step + 1) % steps.length)}
        >
          <div className="story__tablet device" ref={tablet} aria-hidden inert>
            {isNear && <Device view={at.scene.tablet} act={ignore} phoneMargin={PHONE_MARGIN} />}
            <span className="finger" ref={finger} />
          </div>
          <div className="story__chat device" aria-hidden inert>
            {isNear && <StoryChat key={at.chat} {...at} />}
          </div>
        </div>
      </ClockContext>
      <div className="story__controls">
        <ol className="story__steps">
          {steps.map(({ heading }, index) => (
            <li key={index}>
              <button
                type="button"
                className="story__step"
                aria-current={index === at.step ? 'step' : undefined}
                onClick={() => choose(index)}
              >
                <span className="story__line">
                  <span
                    key={index === at.step ? 'on' : 'off'}
                    className="story__line-fill"
                    ref={index === at.step ? line : undefined}
                    style={index < at.step ? { transform: 'none' } : undefined}
                  />
                </span>
                <span className="story__name">{heading.join(' ').replace(/\.$/, '')}</span>
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          className="story__play"
          onClick={toggle}
          aria-label={isPaused ? 'Play' : 'Pause'}
        >
          {isPaused ? (
            <PlayIcon weight="fill" aria-hidden />
          ) : (
            <PauseIcon weight="fill" aria-hidden />
          )}
        </button>
      </div>
    </div>
  );
}

function StoryChat({ scene: { beside }, startedAt, shown }: Moment) {
  const isPhone = usePhoneWidth() !== undefined;
  const count = useClock((now) =>
    typeof beside === 'string' ? 0 : messagesBy(now - startedAt, shown, beside.messages.length),
  );
  const card = <ChatCard beside={typeof beside === 'string' ? beside : chatWith(beside, count)} />;
  if (isPhone) return <div className="story__phone-chat compact">{card}</div>;
  return (
    <FitBox {...CHAT}>
      <div className="story__chat-card">{card}</div>
    </FitBox>
  );
}
