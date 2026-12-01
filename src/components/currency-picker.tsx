import { useTranslation } from 'react-i18next';

import { usePreferences } from '@/features/settings/preferences-store';
import { currencyName, SUPPORTED_CURRENCIES } from '@/lib/currencies';

import { ChipGroup } from './chip-group';

export function CurrencyPicker() {
  const { t, i18n } = useTranslation();
  const currency = usePreferences((state) => state.currency);
  const setCurrency = usePreferences((state) => state.setCurrency);

  return (
    <ChipGroup
      accessibilityLabel={t('settings.currency')}
      options={SUPPORTED_CURRENCIES.map((code) => ({
        value: code,
        label: code,
        accessibilityLabel: currencyName(code, i18n.language),
      }))}
      selected={currency}
      onSelect={setCurrency}
    />
  );
}
