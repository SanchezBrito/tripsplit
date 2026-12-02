import { textOn } from '@/theme/theme-options';

/** Reactions a message can get. Must match the check in the database. */
export const REACTIONS = ['❤️', '😂', '😮', '😢', '😡', '👍', '🔥', '🙏'] as const;
export type Reaction = (typeof REACTIONS)[number];

/** The "double tap" reaction. */
export const QUICK_REACTION: Reaction = '❤️';

/**
 * Chat themes, shared by everyone in the trip (like Instagram). Each one paints the chat
 * background and both kinds of bubble; text colors are derived so they always read.
 * Keys must match the check in the database.
 */
const THEMES = {
  classic: { background: null, mine: null, theirs: null },
  sunset: { background: '#2A1B2E', mine: '#FF7A59', theirs: '#3C2A40' },
  ocean: { background: '#0E2A3A', mine: '#2BB3C0', theirs: '#173D52' },
  forest: { background: '#15261D', mine: '#5BBE7A', theirs: '#22382B' },
  berry: { background: '#2B1426', mine: '#E2558E', theirs: '#3D1F37' },
  sand: { background: '#F6EEE2', mine: '#D98A3D', theirs: '#FFFFFF' },
  neon: { background: '#0D0D12', mine: '#C6FF3D', theirs: '#1E1E28' },
  mono: { background: '#F2F2F2', mine: '#1F1F1F', theirs: '#FFFFFF' },
} as const;

export type ChatThemeKey = keyof typeof THEMES;
export const CHAT_THEME_KEYS = Object.keys(THEMES) as ChatThemeKey[];

export type ChatColors = {
  background: string;
  mine: string;
  onMine: string;
  theirs: string;
  onTheirs: string;
  /** Captions (time, names) on the background. */
  meta: string;
};

/**
 * Colors of a chat theme. "classic" follows the app theme (`app`), so it changes with the
 * user's template; the others look the same for everyone.
 */
export function chatColors(
  key: ChatThemeKey,
  app: { background: string; accent: string; surface: string; textSecondary: string },
): ChatColors {
  const theme = THEMES[key];
  const background = theme.background ?? app.background;
  const mine = theme.mine ?? app.accent;
  const theirs = theme.theirs ?? app.surface;
  return {
    background,
    mine,
    onMine: textOn(mine),
    theirs,
    onTheirs: textOn(theirs),
    meta: theme.background ? textOn(background) : app.textSecondary,
  };
}

export type ReactionSummary = { emoji: Reaction; count: number; mine: boolean };

/** "❤️ 3 · 😂 1": reactions grouped by emoji, most used first. */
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
