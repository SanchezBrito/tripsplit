import { useTranslation } from 'react-i18next';

import { CenteredSheet } from '@/components/centered-sheet';
import { Flag } from '@/components/flag';
import { OptionList } from '@/components/option-list';
import { useUpdatePreferences } from '@/features/profile/use-profile';
import { isSupportedLanguage, LANGUAGE_FLAGS, SUPPORTED_LANGUAGES, type Language } from '@/i18n';
import {
  currencyFlagCode,
  currencyName,
  currencySymbol,
  SUPPORTED_CURRENCIES,
} from '@/lib/currencies';

import { usePreferences } from './preferences-store';

export type PreferenceSheet = 'language' | 'currency' | null;

/** What the home header shows for the current language and currency. */
export function useCurrentPreferences() {
  const { t, i18n } = useTranslation();
  const currency = usePreferences((state) => state.currency);
  const language: Language = isSupportedLanguage(i18n.language) ? i18n.language : 'es';
  return {
    language,
    languageFlag: LANGUAGE_FLAGS[language],
    languageName: t(`settings.languages.${language}`),
    currency,
    currencySymbol: currencySymbol(currency, i18n.language),
  };
}

/**
 * Pop-ups to change the language and the preferred currency, opened from the home header.
 * The choice is saved on the phone and, when signed in, on the profile.
 */
export function PreferenceSheets({
  open,
  onClose,
}: {
  open: PreferenceSheet;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { language, currency } = useCurrentPreferences();
  const setLanguage = usePreferences((state) => state.setLanguage);
  const setCurrency = usePreferences((state) => state.setCurrency);
  const updatePreferences = useUpdatePreferences();

  return (
    <>
      <CenteredSheet visible={open === 'language'} onClose={onClose} title={t('settings.language')}>
        <OptionList
          accessibilityLabel={t('settings.language')}
          selected={language}
          onSelect={(value) => {
            setLanguage(value);
            updatePreferences.mutate({ preferred_language: value });
            onClose();
          }}
          options={SUPPORTED_LANGUAGES.map((lang) => ({
            value: lang,
            label: t(`settings.languages.${lang}`),
            leading: <Flag code={LANGUAGE_FLAGS[lang]} />,
          }))}
        />
      </CenteredSheet>

      <CenteredSheet
        visible={open === 'currency'}
        onClose={onClose}
        title={t('settings.currency')}
        subtitle={t('settings.currencyHint')}
        scroll
      >
        <OptionList
          accessibilityLabel={t('settings.currency')}
          selected={currency}
          onSelect={(value) => {
            setCurrency(value);
            updatePreferences.mutate({ preferred_currency: value });
            onClose();
          }}
          options={SUPPORTED_CURRENCIES.map((code) => ({
            value: code,
            label: currencyName(code, i18n.language),
            detail: `${currencySymbol(code, i18n.language)} · ${code}`,
            leading: <Flag code={currencyFlagCode(code)} />,
          }))}
        />
      </CenteredSheet>
    </>
  );
}
