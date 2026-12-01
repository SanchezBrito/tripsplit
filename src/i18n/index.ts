import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import ca from './locales/ca.json';
import en from './locales/en.json';
import es from './locales/es.json';
import fr from './locales/fr.json';

export const SUPPORTED_LANGUAGES = ['es', 'en', 'ca', 'fr'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = 'es';

/**
 * Flag shown next to each language. Catalan has no country flag emoji,
 * so `Flag` draws the senyera itself for the 'CAT' code.
 */
export const LANGUAGE_FLAGS: Record<Language, string> = {
  es: 'ES',
  en: 'GB',
  ca: 'CAT',
  fr: 'FR',
};

export const resources = {
  es: { translation: es },
  en: { translation: en },
  ca: { translation: ca },
  fr: { translation: fr },
} as const;

export function isSupportedLanguage(code: string | null | undefined): code is Language {
  return SUPPORTED_LANGUAGES.includes(code as Language);
}

/** Picks the first device language we support, or falls back to Spanish. */
export function detectDeviceLanguage(): Language {
  const match = getLocales()
    .map((locale) => locale.languageCode)
    .find(isSupportedLanguage);
  return match ?? DEFAULT_LANGUAGE;
}

// eslint-disable-next-line import/no-named-as-default-member
i18n.use(initReactI18next).init({
  resources,
  lng: detectDeviceLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: SUPPORTED_LANGUAGES,
  interpolation: { escapeValue: false }, // React already escapes output
  returnNull: false,
});

export default i18n;
