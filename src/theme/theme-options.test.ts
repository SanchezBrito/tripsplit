import { describe, expect, it } from '@jest/globals';

import { DEFAULT_THEME, parseThemePreference, withAlpha } from './theme-options';

describe('parseThemePreference', () => {
  it('reads a stored preference', () => {
    expect(parseThemePreference('{"mode":"light","accent":"aurora"}')).toEqual({
      mode: 'light',
      accent: 'aurora',
    });
  });

  it('falls back to the default for anything unexpected', () => {
    expect(parseThemePreference(null)).toEqual(DEFAULT_THEME);
    expect(parseThemePreference('not json')).toEqual(DEFAULT_THEME);
    expect(parseThemePreference('{"mode":"neon","accent":"gold"}')).toEqual(DEFAULT_THEME);
  });
});

describe('withAlpha', () => {
  it('turns a hex color into rgba', () => {
    expect(withAlpha('#FFB547', 0.45)).toBe('rgba(255, 181, 71, 0.45)');
  });
});
