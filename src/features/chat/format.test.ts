import { describe, expect, it } from '@jest/globals';

import type { ChatMessage } from './api';
import { formatMessageTime, startsGroup } from './format';

const message = (userId: string, createdAt: string): ChatMessage => ({
  id: createdAt,
  tripId: 't',
  userId,
  body: 'hola',
  createdAt,
  replyTo: null,
  editedAt: null,
  reactions: [],
});

describe('startsGroup', () => {
  const list = [
    message('ana', '2027-03-12T10:00:00Z'),
    message('ana', '2027-03-12T10:01:00Z'),
    message('ben', '2027-03-12T10:02:00Z'),
    message('ben', '2027-03-12T10:30:00Z'),
  ];

  it('groups consecutive messages of the same person', () => {
    expect(startsGroup(list, 0)).toBe(true);
    expect(startsGroup(list, 1)).toBe(false);
    expect(startsGroup(list, 2)).toBe(true);
  });

  it('starts a new group after a pause', () => {
    expect(startsGroup(list, 3)).toBe(true);
  });
});

describe('formatMessageTime', () => {
  it('shows only the time for today and adds the date for older messages', () => {
    const now = new Date('2027-03-12T20:00:00');
    expect(formatMessageTime('2027-03-12T18:42:00', 'es', now)).toBe('18:42');
    expect(formatMessageTime('2027-03-10T18:42:00', 'es', now)).toMatch(/10 mar.* 18:42/);
  });
});
