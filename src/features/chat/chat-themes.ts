import { textOn } from '@/theme/theme-options';

export const REACTIONS = ['❤️', '😂', '😮', '😢', '😡', '👍', '🔥', '🙏'] as const;
export type Reaction = (typeof REACTIONS)[number];

export const QUICK_REACTION: Reaction = '❤️';

const THEMES = {
  classic: null,
  sunset: '#FF7A59',
  ocean: '#2BB3C0',
  forest: '#4CAF6E',
  berry: '#E2558E',
  sand: '#D98A3D',
  neon: '#B6F23D',
  mono: '#2B2B2B',
} as const;

export type ChatThemeKey = keyof typeof THEMES;
export const CHAT_THEME_KEYS = Object.keys(THEMES) as ChatThemeKey[];

export type ChatColors = {
  background: string;
  mine: string;
  onMine: string;
  theirs: string;
  onTheirs: string;
  meta: string;
};

export function chatColors(
  key: ChatThemeKey,
  app: { background: string; accent: string; surface: string; textSecondary: string },
): ChatColors {
  const mine = THEMES[key] ?? app.accent;
  return {
    background: app.background,
    mine,
    onMine: textOn(mine),
    theirs: app.surface,
    onTheirs: textOn(app.surface),
    meta: app.textSecondary,
  };
}

export type ReactionSummary = { emoji: Reaction; count: number; mine: boolean };

export function groupReactions(
  reactions: readonly { userId: string; emoji: Reaction }[],
  me: string | undefined,
): ReactionSummary[] {
  const groups = new Map<Reaction, ReactionSummary>();
  for (const reaction of reactions) {
    const group = groups.get(reaction.emoji) ?? { emoji: reaction.emoji, count: 0, mine: false };
    group.count += 1;
    if (reaction.userId === me) group.mine = true;
    groups.set(reaction.emoji, group);
  }
  return [...groups.values()].sort(
    (a, b) => b.count - a.count || REACTIONS.indexOf(a.emoji) - REACTIONS.indexOf(b.emoji),
  );
}
