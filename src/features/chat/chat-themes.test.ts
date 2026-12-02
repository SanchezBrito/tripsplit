import { describe, expect, it } from '@jest/globals';

import { contrast } from '@/theme/theme-options';

import { CHAT_THEME_KEYS, chatColors, groupReactions } from './chat-themes';

const app = {
  background: '#F4F7FB',
  accent: '#FF6B57',
  surface: '#FFFFFF',
  textSecondary: '#4E5D73',
};

describe('chatColors', () => {
  it.each(CHAT_THEME_KEYS)('keeps bubble text readable in the "%s" theme', (key) => {
    const colors = chatColors(key, app);
    expect(contrast(colors.onMine, colors.mine)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors.onTheirs, colors.theirs)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors.meta, colors.background)).toBeGreaterThanOrEqual(4.5);
  });

  it('"classic" follows the app theme', () => {
    expect(chatColors('classic', app).mine).toBe('#FF6B57');
    expect(chatColors('classic', app).background).toBe('#F4F7FB');
  });
});

describe('groupReactions', () => {
  it('groups by emoji, most used first, and marks mine', () => {
    expect(
      groupReactions(
        [
          { userId: 'a', emoji: '😂' },
          { userId: 'b', emoji: '❤️' },
          { userId: 'c', emoji: '❤️' },
        ],
        'a',
      ),
    ).toEqual([
      { emoji: '❤️', count: 2, mine: false },
      { emoji: '😂', count: 1, mine: true },
    ]);
  });
});
