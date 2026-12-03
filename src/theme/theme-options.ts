/**
 * Appearance: three templates (A "Día", B "Costa", C "Noche") that each user can tweak.
 * Pure data and color math, no React Native imports, so it is easy to test.
 *
 * A template sets every color. The user may change a few "editable" ones (background,
 * cards, accent, header, globe); the colors that must stay readable on top of them
 * (text, glass, text on the accent) are always DERIVED from what was chosen, so a custom
 * palette can't end up with unreadable text.
 */

export const THEMES = ['dia', 'costa', 'noche'] as const;
export type ThemeKey = (typeof THEMES)[number];

/** Colors a user can change in Settings > Appearance. */
export const EDITABLE_COLORS = [
  'background',
  'surface',
  'accent',
  'hero',
  'globeOcean',
  'globeLand',
] as const;
export type EditableColor = (typeof EDITABLE_COLORS)[number];

type TemplateColors = Record<EditableColor, string> & {
  /** Positive / route color (balances "gets back", routes on the globe). */
  route: string;
  danger: string;
};

export const TEMPLATES: Record<ThemeKey, TemplateColors> = {
  // A · Día de vuelo: light and airy, coral accent, dotted-blue globe.
  dia: {
    background: '#F4F7FB',
    surface: '#FFFFFF',
    accent: '#FF6B57',
    hero: '#F4F7FB',
    globeOcean: '#D3E4FF',
    globeLand: '#8FB3E6',
    route: '#2E9E86',
    danger: '#D64545',
  },
  // B · Costa: sea-green header, sand land, sunflower accent.
  costa: {
    background: '#FFFFFF',
    surface: '#F3FAF9',
    accent: '#FFC93C',
    hero: '#0E7C76',
    globeOcean: '#16A39B',
    globeLand: '#F7E3BF',
    route: '#0E7C76',
    danger: '#D64545',
  },
  // C · Noche suave: slate instead of navy, mint and coral.
  noche: {
    background: '#1A2232',
    surface: '#232D41',
    accent: '#FF8A7A',
    hero: '#1A2232',
    globeOcean: '#26324A',
    globeLand: '#6EE7C5',
    route: '#6EE7C5',
    danger: '#FF7A6B',
  },
};

export type ThemePreference = {
  theme: ThemeKey;
  /** Only the colors the user changed. Empty = the template as designed. */
  overrides: Partial<Record<EditableColor, string>>;
};

export const DEFAULT_THEME: ThemePreference = { theme: 'dia', overrides: {} };

const HEX = /^#[0-9A-Fa-f]{6}$/;

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX.test(value);
}

/** Stored text is untrusted: keep only values we know. Old {mode, accent} preferences migrate. */
export function parseThemePreference(stored: string | null): ThemePreference {
  if (!stored) return DEFAULT_THEME;
  try {
    const value = JSON.parse(stored) as Record<string, unknown>;
    let theme: ThemeKey = THEMES.includes(value.theme as ThemeKey)
      ? (value.theme as ThemeKey)
      : DEFAULT_THEME.theme;
    // Before the templates there was a light/dark mode.
    if (value.theme === undefined && value.mode === 'light') theme = 'dia';
    if (value.theme === undefined && value.mode === 'dark') theme = 'noche';
    const overrides: ThemePreference['overrides'] = {};
    const raw = value.overrides;
    if (raw && typeof raw === 'object') {
      for (const key of EDITABLE_COLORS) {
        const color = (raw as Record<string, unknown>)[key];
        if (isHexColor(color)) overrides[key] = color.toUpperCase();
      }
    }
    return { theme, overrides };
  } catch {
    return DEFAULT_THEME;
  }
}

// ---------------------------------------------------------------------------
// Color math (WCAG relative luminance and contrast)
// ---------------------------------------------------------------------------

function channels(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function toHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

export function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Mixes a color towards black (amount < 0) or white (amount > 0). */
export function shade(hex: string, amount: number): string {
  const target = amount < 0 ? 0 : 255;
  const t = Math.abs(amount);
  return toHex(channels(hex).map((c) => c + (target - c) * t) as [number, number, number]);
}

/** "#FFB547" + 0.45 -> "rgba(255, 181, 71, 0.45)" (for glows). */
export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = channels(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function isLightColor(hex: string): boolean {
  return luminance(hex) > 0.4;
}

const INK = '#14213D';
const INK_SOFT = '#4E5D73';
const MOON = '#EEF2F8';
const MOON_SOFT = '#A9B5C8';

/** Dark ink or white, whichever reads better on `background`. */
export function textOn(background: string): string {
  return contrast(INK, background) >= contrast('#FFFFFF', background) ? INK : '#FFFFFF';
}

/** The accent as text/icon color on `background`: darkened or lightened until it reads (4.5:1). */
export function readableOn(color: string, background: string): string {
  let result = color;
  const direction = isLightColor(background) ? -1 : 1;
  for (let step = 1; step <= 10 && contrast(result, background) < 4.5; step++) {
    result = shade(color, direction * step * 0.1);
  }
  return result;
}

/** Classic passport stamp ink. */
const STAMP_INK = '#D7385E';

/** Every color the app uses, from a template plus the user's changes. */
export function buildPalette(preference: ThemePreference) {
  const base = { ...TEMPLATES[preference.theme], ...preference.overrides };
  const light = isLightColor(base.background);
  const glassTint = light ? '20, 33, 61' : '255, 255, 255';

  return {
    isLight: light,
    background: base.background,
    backgroundDeep: shade(base.background, light ? -0.04 : -0.2),
    surface: base.surface,
    glass: `rgba(${glassTint}, ${light ? 0.04 : 0.06})`,
    glassBorder: `rgba(${glassTint}, ${light ? 0.12 : 0.14})`,
    glassPressed: `rgba(${glassTint}, ${light ? 0.08 : 0.12})`,
    textPrimary: light ? INK : MOON,
    textSecondary: light ? INK_SOFT : MOON_SOFT,
    accent: base.accent,
    accentText: readableOn(base.accent, base.background),
    onAccent: textOn(base.accent),
    route: readableOn(base.route, base.background),
    danger: readableOn(base.danger, base.background),
    /** Passport stamp ink: crimson, a different red from "danger" (not an error). */
    stamp: readableOn(STAMP_INK, base.background),
    track: `rgba(${glassTint}, 0.10)`,
    hero: base.hero,
    onHero: textOn(base.hero),
    onHeroSoft: textOn(base.hero) === INK ? INK_SOFT : 'rgba(255, 255, 255, 0.78)',
    globe: {
      ocean: base.globeOcean,
      land: base.globeLand,
      border: shade(base.globeOcean, isLightColor(base.globeOcean) ? -0.15 : 0.2),
      atmosphere: shade(base.globeOcean, 0.35),
    },
  };
}

export type Palette = ReturnType<typeof buildPalette>;
