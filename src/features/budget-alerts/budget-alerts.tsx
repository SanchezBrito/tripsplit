import { TriangleAlert } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/text';
import type { TripSummary } from '@/features/trips/types';
import { showMessage } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { formatMoney } from '@/lib/money';
import { colors, radius, sizes, spacing } from '@/theme';

import { budgetAlerts, newAlerts, type BudgetAlert, type BudgetChange } from './alerts';

/** One line per alert, e.g. "Hotel: 100 € over its 600 €". */
export function useAlertText() {
  const { t, i18n } = useTranslation();
  return (alert: BudgetAlert, currency: string) => {
    const money = (minor: number) => formatMoney(minor, currency, i18n.language);
    const name = alert.blockName ?? t('budgetAlerts.wholeTrip');
    return alert.level === 'over'
      ? t('budgetAlerts.over', {
          name,
          over: money(alert.spentMinor - alert.budgetMinor),
          budget: money(alert.budgetMinor),
        })
      : t('budgetAlerts.near', {
          name,
          percent: Math.round((alert.spentMinor / alert.budgetMinor) * 100),
          left: money(Math.max(0, alert.budgetMinor - alert.spentMinor)),
        });
  };
}

/**
 * After saving an expense: if it pushes a budget close to or past its limit, say so
 * once, right then (with a warning vibration).
 */
export function useBudgetWarning() {
  const { t } = useTranslation();
  const text = useAlertText();
  return (trip: TripSummary, before: BudgetChange | null, after: BudgetChange) => {
    const alerts = newAlerts(trip, before, after);
    if (alerts.length === 0) return;
    haptics.warning();
    const over = alerts.some((alert) => alert.level === 'over');
    showMessage(
      t(over ? 'budgetAlerts.overTitle' : 'budgetAlerts.nearTitle'),
      alerts.map((alert) => text(alert, trip.currency)).join('\n'),
    );
  };
}

/** Trip screen: budgets that are close to or past their limit. Nothing when all is fine. */
export function BudgetAlerts({ trip }: { trip: TripSummary }) {
  const { t } = useTranslation();
  const text = useAlertText();
  const alerts = budgetAlerts(trip);
  if (alerts.length === 0 || trip.completedAt) return null;

  const over = alerts.some((alert) => alert.level === 'over');
  const tone = over ? colors.danger : colors.accentText;

  return (
    <View
      style={[styles.panel, { borderColor: tone }]}
      accessibilityRole="summary"
      accessibilityLabel={[
        t('budgetAlerts.title'),
        ...alerts.map((a) => text(a, trip.currency)),
      ].join('. ')}
    >
      <View style={styles.header}>
        <TriangleAlert size={sizes.icon.sm} color={tone} strokeWidth={sizes.iconStroke} />
        <Text variant="captionStrong" color={tone}>
          {t('budgetAlerts.title')}
        </Text>
      </View>
      {alerts.map((alert) => (
        <Text key={alert.id} variant="caption" color={colors.textPrimary}>
          {text(alert, trip.currency)}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    backgroundColor: colors.glass,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
