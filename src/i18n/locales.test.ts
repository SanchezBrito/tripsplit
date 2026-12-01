import { describe, expect, it } from '@jest/globals';

import { SUPPORTED_LANGUAGES } from './index';
import ca from './locales/ca.json';
import en from './locales/en.json';
import es from './locales/es.json';
import fr from './locales/fr.json';

/** Flattens nested keys: { a: { b: 'x' } } -> ['a.b'] */
function keysOf(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'object' && value !== null ? keysOf(value, path) : [path];
  });
}

describe('translation files', () => {
  const reference = keysOf(es).sort();

  it.each([
    ['en', en],
    ['ca', ca],
    ['fr', fr],
  ])('%s has exactly the same keys as es', (_lang, dict) => {
    expect(keysOf(dict).sort()).toEqual(reference);
  });

  it('has a name for every supported language', () => {
    expect(Object.keys(es.settings.languages).sort()).toEqual([...SUPPORTED_LANGUAGES].sort());
  });
});
