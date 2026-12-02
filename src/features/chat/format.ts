import type { ChatMessage } from './api';

/** "18:42" today, "ayer 18:42" … just the time, or the short date for older messages. */
export function formatMessageTime(iso: string, locale: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date);
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) return time;
  const day = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(date);
  return `${day} ${time}`;
}

/**
 * Whether a message starts a new "group": a different author than the message before it,
 * or more than 5 minutes later. Groups show the author's name and avatar once.
 * `messages` is oldest-first.
 */
export function startsGroup(messages: readonly ChatMessage[], index: number): boolean {
  const current = messages[index];
  const previous = messages[index - 1];
  if (!current || !previous) return true;
  if (current.userId !== previous.userId) return true;
  const gap = new Date(current.createdAt).getTime() - new Date(previous.createdAt).getTime();
  return gap > 5 * 60 * 1000;
}
