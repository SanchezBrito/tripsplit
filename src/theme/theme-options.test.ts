import { describe, expect, it } from '@jest/globals';

import {
  buildPalette,
  contrast,
  DEFAULT_THEME,
  parseThemePreference,
  readableOn,
  THEMES,
  withAlpha,
} from './theme-options';

describe('parseThemePreference', () => {
  it('reads a template and the user colors', () => {
    expect(
      parseThemePreference('{"theme":"costa","overrides":{"accent":"#ff0066","hero":"nope"}}'),
    ).toEqual({ theme: 'costa', overrides: { accent: '#FF0066' } });
  });

  it('migrates the old light/dark preference', () => {
    expect(parseThemePreference('{"mode":"light","accent":"aurora"}').theme).toBe('dia');
    expect(parseThemePreference('{"mode":"dark","accent":"aurora"}').theme).toBe('noche');
  });

  it('falls back to the default for anything unexpected', () => {
    expect(parseThemePreference(null)).toEqual(DEFAULT_THEME);
    expect(parseThemePreference('not json')).toEqual(DEFAULT_THEME);
    expect(parseThemePreference('{"theme":"neon"}')).toEqual(DEFAULT_THEME);
  });
});

describe('buildPalette', () => {
  it.each(THEMES)('keeps text readable in the "%s" template', (theme) => {
    const palette = buildPalette({ theme, overrides: {} });
    expect(contrast(palette.textPrimary, palette.background)).toBeGreaterThanOrEqual(7);
    expect(contrast(palette.textSecondary, palette.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.accentText, palette.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.onAccent, palette.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.onHero, palette.hero)).toBeGreaterThanOrEqual(4.5);
  });

  it('derives readable text even from odd custom colors', () => {
    const palette = buildPalette({
      theme: 'dia',
      overrides: { background: '#3B0A45', accent: '#FFFF00', hero: '#FFE600' },
    });
    expect(palette.isLight).toBe(false);
    expect(contrast(palette.textPrimary, palette.background)).toBeGreaterThanOrEqual(7);
    expect(contrast(palette.accentText, palette.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.onHero, palette.hero)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('color helpers', () => {
  it('darkens a color until it reads on a light background', () => {
    const color = readableOn('#FFC93C', '#FFFFFF');
    expect(contrast(color, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });

  it('turns a hex color into rgba', () => {
    expect(withAlpha('#FFB547', 0.45)).toBe('rgba(255, 181, 71, 0.45)');
  });
});
