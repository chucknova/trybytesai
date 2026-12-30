import type { ChatMessage } from '../data/chats';
import type { ChatView, Scene } from '../scene';

/** In a story, what was said since the last screen arrives one message at a time. */
const FIRST_AFTER = 350;
const EACH_AFTER = 1_050;

/** How many messages are there by now, if `shown` already were when this screen came up. */
export const messagesBy = (now: number, shown: number, total: number) =>
  Math.min(
    total,
    shown + (now < FIRST_AFTER ? 0 : 1 + Math.floor((now - FIRST_AFTER) / EACH_AFTER)),
  );

export const messagesOf = (beside: Scene['beside']): ChatMessage[] =>
  typeof beside === 'string' ? [] : beside.messages;

/** How much is there when a story starts. Only a call that is just beginning is heard from the start. */
export const saidAtStart = (beside: Scene['beside']) =>
  typeof beside !== 'string' && beside.status === 'Talking to the AI'
    ? 0
    : messagesOf(beside).length;

/** The next screen is the same call, a little later. */
export const goesOn = (from: Scene['beside'], shown: number, to: Scene['beside']) => {
  if (typeof from === 'string' || typeof to === 'string') return from === to;
  return (
    from.caller === to.caller &&
    from.messages.slice(0, shown).every(({ text }, index) => text === to.messages[index]?.text)
  );
};

export function chatWith(chat: ChatView, count: number): ChatView {
  if (count >= chat.messages.length) return chat;
  const messages = chat.messages.slice(0, count);
  return {
    ...chat,
    messages,
    typing: chat.messages[count].from === 'ai',
    order: messages.some(({ from }) => from === 'caller') ? chat.order : undefined,
  };
}
