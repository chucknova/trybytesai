import { animate, AnimatePresence, m, useMotionValue } from 'motion/react';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { MOTION } from '../config/timing';
import { CALLERS, type PlacedOrder } from '../data/callers';
import { ANSWERS_THIS_WEEK, type ChatMessage } from '../data/chats';
import { fitBox, mixBox, ramp, type Box } from '../motion/box';
import { isReduced } from '../motion/reduced';
import { useHasMounted } from '../motion/useHasMounted';
import type { ChatView, Scene } from '../scene';
import { CallTime, TimeOfDay } from './CallTime';
import { OrderRow } from './OrderRow';
import { PayLink } from './PayLink';
import './ChatCard.css';

/** What is beside the tablet: usually the phone call, seen from the caller's side. */
export function ChatCard({ beside }: { beside: Scene['beside'] }) {
  const hasMounted = useHasMounted();
  const isWeek = beside === 'answersThisWeek';
  return (
    <section className="chat" aria-label={isWeek ? ANSWERS_THIS_WEEK.title : 'Phone call'}>
      <div className="chat__card">
        <m.div
          key={typeof beside === 'string' ? beside : beside.caller}
          className="chat__view"
          initial={hasMounted.current ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={MOTION.statusFade}
        >
          {beside === 'ringing' ? (
            <p className="chat__empty">{CALLERS.sam.name} is calling</p>
          ) : isWeek ? (
            <AnswersThisWeek />
          ) : (
            <Call {...beside} />
          )}
        </m.div>
      </div>
    </section>
  );
}

function AnswersThisWeek() {
  const { count, title, detail, times, answer } = ANSWERS_THIS_WEEK;
  return (
    <>
      <header className="chat__header">
        <span className="chat__avatar" aria-hidden>
          {count}
        </span>
        <div className="chat__who">
          <h3 className="chat__name">{title}</h3>
          <p className="chat__status">{detail}</p>
        </div>
      </header>
      <ul className="week">
        {times.map((time) => (
          <li key={time} className="week__row">
            {time}
            <span className="week__answer">{answer}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function Call({ caller, status, time, messages, typing, order }: ChatView) {
  const { name, initials } = CALLERS[caller];
  return (
    <>
      <header className="chat__header">
        <span className="chat__avatar" aria-hidden>
          {initials}
        </span>
        <div className="chat__who">
          <h3 className="chat__name">{name}</h3>
          <p className="chat__status">
            <AnimatePresence initial={false}>
              <m.span
                key={status}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={MOTION.statusFade}
              >
                {status}
              </m.span>
            </AnimatePresence>
          </p>
        </div>
        <p className="chat__time">
          {'timer' in time ? <CallTime timer={time.timer} /> : <TimeOfDay clock={time.clock} />}
        </p>
      </header>
      <div className={order ? 'chat__body chat__body--order' : 'chat__body'}>
        <Messages messages={messages} typing={typing} />
        <OrderRow view={order} />
      </div>
    </>
  );
}

function Messages({ messages, typing }: Pick<ChatView, 'messages' | 'typing'>) {
  const hasMounted = useHasMounted();
  const enter = hasMounted.current;
  const list = useRef<HTMLUListElement>(null);

  const items = messages.map((message, index) =>
    message.from === 'note' ? (
      <Note key={`note-${index}`} enter={enter} isWaiting={message.isWaiting}>
        {message.text}
      </Note>
    ) : message.from === 'link' ? (
      <LinkBubble key={index} title={message.text} order={message.order!} enter={enter} />
    ) : (
      <Bubble key={index} from={message.from} enter={enter}>
        {message.text}
      </Bubble>
    ),
  );
  // Has the key of the message to come, in the same list, so the same bubble turns into it.
  if (typing) items.push(<Bubble key={messages.length} from="ai" enter={enter} />);

  useLayoutEffect(() => {
    list.current!.dataset.height = `${listHeight(list.current!)}`;
  });

  return (
    <div className="chat__scroll">
      <ul className="chat__messages" ref={list}>
        {items}
      </ul>
    </div>
  );
}

/** How much of the chat is below the top of the list, with the order under it. */
const listHeight = (list: HTMLElement) => {
  const scroll = list.parentElement!;
  return list.offsetHeight + scroll.parentElement!.offsetHeight - scroll.offsetHeight;
};

/**
 * New items rise or drop in. The ones above glide up to make room, instead of jumping. Without a
 * `startY`, the new item comes from below as far as the others move, so they all slide as one.
 */
function useChatMotion(enter: boolean, startX: number, startY: number | 'slide') {
  const ref = useRef<HTMLLIElement>(null);
  const x = useMotionValue(enter ? startX : 0);
  const y = useMotionValue(enter && startY !== 'slide' ? startY : 0);
  const opacity = useMotionValue(enter ? 1e-3 : 1);
  const lastBottom = useRef<number>(null);
  const slide = useRef<number>(null);

  useLayoutEffect(() => {
    if (enter && startY === 'slide' && !isReduced) {
      const list = ref.current!.offsetParent as HTMLElement;
      // Still the height from before this item, because the list is measured after its items. Kept,
      // because in development React runs this twice.
      slide.current ??= listHeight(list) - Number(list.dataset.height ?? 0);
      y.jump(slide.current);
    }
    animate(x, 0, MOTION.spring);
    animate(y, 0, MOTION.spring);
    animate(opacity, 1, MOTION.bubbleFade);
    // Only on arrival.
  }, []);

  // The list hangs from its bottom, so that is where every item is measured from.
  useLayoutEffect(() => {
    const item = ref.current!;
    const list = item.offsetParent as HTMLElement;
    const bottom = listHeight(list) - item.offsetTop - item.offsetHeight;
    const moved = lastBottom.current === null ? 0 : bottom - lastBottom.current;
    lastBottom.current = bottom;
    if (moved === 0 || isReduced) return;
    y.jump(y.get() + moved); // `set` would give the spring the speed of the jump
    animate(y, 0, MOTION.spring);
  });

  return { ref, style: { x, y, opacity } };
}

function Note({
  enter,
  isWaiting,
  children,
}: {
  enter: boolean;
  isWaiting?: ChatMessage['isWaiting'];
  children: ReactNode;
}) {
  const motion = useChatMotion(enter, 0, -MOTION.bubbleRise);
  return (
    <m.li {...motion} className={isWaiting ? 'chat-note chat-note--waiting' : 'chat-note'}>
      {children}
    </m.li>
  );
}

/** The link to pay, under the message that promised it. */
function LinkBubble({
  title,
  order,
  enter,
}: {
  title: string;
  order: PlacedOrder;
  enter: boolean;
}) {
  const motion = useChatMotion(enter, 0, 'slide');
  return (
    <m.li {...motion} className="pay-link">
      <PayLink title={title} order={order} />
    </m.li>
  );
}

const AI_CORNERS = [20, 20, 6, 20];

/** A message, or typing dots while it has no text yet. */
function Bubble({
  from,
  enter,
  children,
}: {
  from: 'ai' | 'caller';
  enter: boolean;
  children?: ReactNode;
}) {
  const side = from === 'ai' ? 1 : -1;
  const motion = useChatMotion(
    enter,
    side * MOTION.bubbleRise,
    from === 'caller' ? 'slide' : MOTION.bubbleRise,
  );
  const { ref } = motion;
  const face = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const lastSize = useRef<{ width: number; height: number }>(null);
  const isTyping = children === undefined;

  // The dots' bubble grows into the message from its bottom right corner.
  useLayoutEffect(() => {
    const { offsetWidth: width, offsetHeight: height } = ref.current!;
    const before = lastSize.current;
    lastSize.current = { width, height };
    if (!before || isTyping || (before.width === width && before.height === height)) return;

    const rest: Box = { x: 0, y: 0, width, height };
    const start: Box = { ...before, x: width - before.width, y: height - before.height };
    const draw = (t: number) => {
      if (!isReduced) fitBox(face.current!, mixBox(start, rest, t), rest, AI_CORNERS);
      text.current!.style.opacity = `${ramp(t, 0.5, 1)}`;
    };
    draw(0);
    const grow = animate(0, 1, { ...MOTION.spring, onUpdate: draw });
    return () => {
      grow.stop();
      draw(1);
    };
  }, [ref, isTyping]);

  return (
    <m.li
      {...motion}
      className={`bubble bubble--${from}${isTyping ? ' bubble--typing' : ''}`}
      aria-label={isTyping ? 'The AI is typing' : undefined}
    >
      <span className="bubble__face" ref={face} />
      {isTyping ? (
        <>
          <span className="bubble__dot" />
          <span className="bubble__dot" />
          <span className="bubble__dot" />
        </>
      ) : (
        <span className="bubble__text" ref={text}>
          {children}
        </span>
      )}
    </m.li>
  );
}
