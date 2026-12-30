import { useEffect, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { createStoryClock } from '../clock/storyClock';
import { TAP } from '../config/timing';
import { isReduced } from '../motion/reduced';
import type { Scene } from '../scene';
import { SCENES } from '../stills/scenes';
import { goesOn, messagesBy, messagesOf, saidAtStart } from './chatSoFar';
import type { Step } from './content';
import { tapOn } from './finger';
import { startScene } from './startScene';

export interface Moment {
  step: number;
  shot: number;
  scene: Scene;
  /** On the clock, which never goes back. */
  startedAt: number;
  /** How much of the chat was there when this screen came up. */
  shown: number;
  /** Changes when the chat isn't a later moment of the same call. */
  chat: number;
}

/** `one` plays the step someone chose, and stops at its end. */
type Mode = 'playing' | 'one' | 'paused';

const lengthOf = ({ shots }: Step) => shots.reduce((sum, { lasts }) => sum + lasts, 0);

interface Parts {
  tablet: RefObject<HTMLElement | null>;
  finger: RefObject<HTMLElement | null>;
  /** The line of the step that is playing, which fills up. */
  line: RefObject<HTMLElement | null>;
}

/** Plays the screens of a story one after the other, for as long as it is on screen. */
export function useStory(steps: Step[], isInView: boolean, parts: Parts) {
  const [clock] = useState(() => createStoryClock());
  const [mode, setMode] = useState<Mode>(isReduced ? 'paused' : 'playing');
  const [at, setAt] = useState<Moment>({
    step: 0,
    shot: 0,
    scene: SCENES[steps[0].shots[0].scene],
    startedAt: 0,
    shown: isReduced ? Infinity : saidAtStart(SCENES[steps[0].shots[0].scene].beside),
    chat: 0,
  });
  const tapping = useRef<Animation[] | null>(null);
  const shot = steps[at.step].shots[at.shot];

  /** How long this screen has been up, in real milliseconds. */
  const elapsed = () => (clock.now() - at.startedAt - (shot.from ?? 0)) / (shot.pace ?? 1);

  const goTo = (step: number, shotIndex: number, isFresh = false) => {
    const next = steps[step].shots[shotIndex];
    const from = at.scene.beside;
    const to = SCENES[next.scene].beside;
    const shown = messagesBy(clock.now() - at.startedAt, at.shown, messagesOf(from).length);
    const isSameCall = !isFresh && goesOn(from, shown, to);
    const isStart = step === 0 && shotIndex === 0;
    const now = clock.now();
    const startedAt = now - (next.from ?? 0);
    tapping.current = null;
    clock.restart(now, next.pace);
    // Before the next frame, so the old screen isn't drawn at the new pace.
    flushSync(() =>
      setAt({
        step,
        shot: shotIndex,
        scene: startScene(SCENES[next.scene], startedAt),
        startedAt,
        shown: isSameCall ? shown : isStart && !isReduced ? saidAtStart(to) : messagesOf(to).length,
        chat: isSameCall ? at.chat : at.chat + 1,
      }),
    );
  };

  const isLastShot = at.shot === steps[at.step].shots.length - 1;
  const goOn = () => {
    if (!isLastShot) goTo(at.step, at.shot + 1);
    else if (mode === 'playing') goTo((at.step + 1) % steps.length, 0);
    else setMode('paused');
  };

  const draw = () => {
    const before = steps[at.step].shots
      .slice(0, at.shot)
      .reduce((sum, { lasts }) => sum + lasts, 0);
    const done = Math.min(1, (before + elapsed()) / lengthOf(steps[at.step]));
    if (parts.line.current) parts.line.current.style.transform = `scaleX(${done})`;
  };

  const onFrame = useRef(() => {});
  useEffect(() => {
    draw();
    onFrame.current = () => {
      draw();
      const isGoingOn = !isLastShot || mode === 'playing';
      if (
        shot.tap &&
        isGoingOn &&
        !isReduced &&
        !tapping.current &&
        elapsed() >= shot.lasts - TAP.answersAfter
      ) {
        tapping.current = tapOn(parts.tablet.current!, parts.finger.current!, shot.tap);
      }
      if (elapsed() >= shot.lasts) goOn();
    };
  });
  useEffect(() => clock.subscribe(() => onFrame.current()), [clock]);

  const isRunning = isInView && mode !== 'paused';
  useEffect(() => {
    clock.run(isRunning);
    tapping.current?.forEach((animation) => {
      if (animation.playState === 'finished') return;
      if (isRunning) animation.play();
      else animation.pause();
    });
    return () => clock.run(false);
  }, [clock, isRunning]);

  return {
    clock,
    at,
    isPaused: mode === 'paused',
    /** Someone took over, so what changes now is because of them. */
    isChosen: mode !== 'playing',
    toggle() {
      if (mode !== 'paused') return setMode('paused');
      setMode('playing');
      if (isLastShot && elapsed() >= shot.lasts) goTo((at.step + 1) % steps.length, 0);
    },
    /** Someone chose this step, so it plays and then waits for them. */
    choose(step: number) {
      setMode('one');
      goTo(step, 0, step !== at.step + 1);
    },
  };
}
