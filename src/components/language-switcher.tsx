import { useTranslation } from 'react-i18next';

import { usePreferences } from '@/features/settings/preferences-store';
import { SUPPORTED_LANGUAGES } from '@/i18n';

import { ChipGroup } from './chip-group';

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  const setLanguage = usePreferences((state) => state.setLanguage);

  return (
    <ChipGroup
      accessibilityLabel={t('settings.language')}
      options={SUPPORTED_LANGUAGES.map((lang) => ({
        value: lang,
        label: t(`settings.languages.${lang}`),
      }))}
      selected={i18n.language}
      onSelect={setLanguage}
    />
  );
}
