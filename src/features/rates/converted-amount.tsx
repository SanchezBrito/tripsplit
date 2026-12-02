import { useTranslation } from 'react-i18next';

import { Text } from '@/components/text';
import { usePreferences } from '@/features/settings/preferences-store';
import { convertMinor, formatMoney } from '@/lib/money';
import { colors } from '@/theme';

import { useRate } from './use-rate';

type Props = {
  minor: number;
  currency: string;
  /** Text size of the line. */
  variant?: 'caption' | 'body';
  compact?: boolean;
  /** Text color; defaults to the secondary text color. */
  color?: string;
};

/**
 * "≈ 13,33 €": an amount converted to the user's preferred currency with today's rate.
 * Renders nothing when it is already in that currency or the rate isn't available.
 */
export function ConvertedAmount({
  minor,
  currency,
  variant = 'caption',
  compact = false,
  color = colors.textSecondary,
}: Props) {
  const { t, i18n } = useTranslation();
  const preferred = usePreferences((state) => state.currency);
  const { data: rate } = useRate(currency, preferred);

  if (currency === preferred || !rate) return null;
  const converted = convertMinor(minor, currency, preferred, rate.value);
  return (
    <Text variant={variant} color={color}>
      {t('rates.approx', { amount: formatMoney(converted, preferred, i18n.language, { compact }) })}
    </Text>
  );
}
