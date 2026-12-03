import { router } from 'expo-router';
import { CalendarDays, ChevronRight, ReceiptText, Scale, Wallet } from 'lucide-react-native';
import type { ComponentRef, Ref } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AnimatedNumber } from '@/components/animated-number';
import { Avatar } from '@/components/avatar';
import { ListGroup } from '@/components/list-group';
import { PressableScale } from '@/components/pressable-scale';
import { ProgressBar } from '@/components/progress-bar';
import { Text } from '@/components/text';
import { BudgetAlerts } from '@/features/budget-alerts/budget-alerts';
import { ChatPreview } from '@/features/chat/chat-preview';
import { paypalLink } from '@/features/expenses/paypal';
import { usePeople } from '@/features/expenses/trip-expenses';
import type { Expense } from '@/features/expenses/types';
import { useExpenses } from '@/features/expenses/use-expenses';
import { CompletedBanner } from '@/features/history/complete-trip';
import { usePlan } from '@/features/itinerary/use-plan';
import { ConvertedAmount } from '@/features/rates/converted-amount';
import { CATEGORY_ICONS } from '@/features/trips/category-icons';
import type { TripSummary } from '@/features/trips/types';
import { today } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import { colors, radius, sizes, spacing } from '@/theme';

import { myPosition, plansOn, transfersFor, tripPhase } from '../trip-status';
import type { TripTab } from './trip-tabs';

const RECENT = 3;

/** "Overview" tab: the few things you check every time you open a trip. */
export function OverviewTab({
  trip,
  onOpenTab,
  balanceRef,
}: {
  trip: TripSummary;
  onOpenTab: (tab: TripTab) => void;
  /** For the guided tour, which points at "your balance". */
  balanceRef?: Ref<ComponentRef<typeof View>>;
}) {
  const { data: expenses } = useExpenses(trip.id);
  return (
    <>
      <CompletedBanner trip={trip} />
      <BudgetSummary trip={trip} />
      <BudgetAlerts trip={trip} />
      {expenses && expenses.length > 0 ? (
        <MyBalance
          ref={balanceRef}
          trip={trip}
          expenses={expenses}
          onOpen={() => onOpenTab('accounts')}
        />
      ) : null}
      <TodayPlan trip={trip} onOpen={() => onOpenTab('plan')} />
      {expenses && expenses.length > 0 ? (
        <RecentExpenses trip={trip} expenses={expenses} onOpen={() => onOpenTab('expenses')} />
      ) : null}
      <ChatPreview trip={trip} />
    </>
  );
}

export function BudgetSummary({ trip }: { trip: TripSummary }) {
  const { t, i18n } = useTranslation();
  const money = (minor: number) => formatMoney(minor, trip.currency, i18n.language);
  const hasBudget = trip.budgetMinor > 0;
  const progress = hasBudget ? trip.spentMinor / trip.budgetMinor : 0;
  const left = trip.budgetMinor - trip.spentMinor;

  return (
    <View style={styles.panel}>
      <Text variant="captionStrong" color={colors.textSecondary}>
        {hasBudget ? t('trip.spent') : t('trip.budget')}
      </Text>
      {hasBudget ? (
        <>
          <View style={styles.amountRow}>
            <AnimatedNumber
              variant="display"
              color={progress > 1 ? colors.danger : colors.textPrimary}
              value={trip.spentMinor}
              format={money}
            />
            <Text variant="body" color={colors.textSecondary}>
              {t('trip.ofBudget', { budget: money(trip.budgetMinor) })}
            </Text>
          </View>
          <ConvertedAmount minor={trip.spentMinor} currency={trip.currency} />
          <ProgressBar progress={progress} accessibilityLabel={t('trip.budget')} />
          <Text variant="caption" color={left < 0 ? colors.danger : colors.textSecondary}>
            {left >= 0
              ? t('trip.left', { amount: money(left) })
              : t('trip.over', { amount: money(-left) })}
          </Text>
        </>
      ) : (
        <>
          <Text variant="display" color={colors.textSecondary}>
            {t('trip.noBudgetYet')}
          </Text>
          {trip.spentMinor > 0 ? (
            <Text variant="caption">{t('trip.spentOnly', { spent: money(trip.spentMinor) })}</Text>
          ) : null}
        </>
      )}
    </View>
  );
}

/** "You owe Ana €23 [PayPal]" / "Others owe you €15" / "You're even". */
function MyBalance({
  trip,
  expenses,
  onOpen,
  ref,
}: {
  trip: TripSummary;
  expenses: Expense[];
  onOpen: () => void;
  ref?: Ref<ComponentRef<typeof View>>;
}) {
  const { t, i18n } = useTranslation();
  const { person, label, me } = usePeople(trip);
  const money = (minor: number) => formatMoney(minor, trip.currency, i18n.language);
  const { iOwe, owedToMe } = myPosition(transfersFor(expenses), me);
  const even = iOwe.length === 0 && owedToMe === 0;

  return (
    <View ref={ref} collapsable={false} style={styles.panel}>
      <PressableScale
        haptic={false}
        accessibilityRole="button"
        accessibilityHint={t('trip.overview.seeAccounts')}
        onPress={onOpen}
        style={styles.panelHeader}
      >
        <Scale size={sizes.icon.sm} color={colors.textSecondary} strokeWidth={sizes.iconStroke} />
        <Text variant="captionStrong" color={colors.textSecondary} style={styles.flex}>
          {t('trip.overview.yourBalance')}
        </Text>
        <ChevronRight
          size={sizes.icon.sm}
          color={colors.textSecondary}
          strokeWidth={sizes.iconStroke}
        />
      </PressableScale>

      {even ? (
        <Text variant="headline" color={colors.route}>
          {t('trip.overview.even')}
        </Text>
      ) : null}
      {iOwe.map((transfer) => {
        const paypal = trip.members.find((member) => member.id === transfer.to)?.paypal;
        const link = paypal ? paypalLink(paypal, transfer.amount, trip.currency) : null;
        return (
          <View key={transfer.to} style={styles.oweRow}>
            <Avatar person={person(transfer.to)} size="sm" />
            <Text variant="bodyStrong" style={styles.flex}>
              {t('trip.overview.youOwe', {
                amount: money(transfer.amount),
                name: label(transfer.to),
              })}
            </Text>
            {link ? (
              <PressableScale
                accessibilityRole="link"
                accessibilityLabel={t('paypal.pay', { amount: money(transfer.amount) })}
                onPress={() => void Linking.openURL(link)}
                style={styles.payButton}
              >
                <Wallet size={sizes.icon.sm} color={colors.onAccent} strokeWidth={2.2} />
                <Text variant="captionStrong" color={colors.onAccent}>
                  {t('trip.overview.pay')}
                </Text>
              </PressableScale>
            ) : null}
          </View>
        );
      })}
      {owedToMe > 0 ? (
        <Text variant="bodyStrong" color={colors.route}>
          {t('trip.overview.owedToYou', { amount: money(owedToMe) })}
        </Text>
      ) : null}
    </View>
  );
}

/** While the trip is on: today's plans. */
function TodayPlan({ trip, onOpen }: { trip: TripSummary; onOpen: () => void }) {
  const { t } = useTranslation();
  const day = today();
  const { data: items } = usePlan(trip.id);
  if (tripPhase(trip, day).kind !== 'ongoing') return null;
  const plans = plansOn(items ?? [], day);
  if (plans.length === 0) return null;

  return (
    <PressableScale haptic={false} accessibilityRole="button" onPress={onOpen} style={styles.panel}>
      <View style={styles.panelHeader}>
        <CalendarDays
          size={sizes.icon.sm}
          color={colors.textSecondary}
          strokeWidth={sizes.iconStroke}
        />
        <Text variant="captionStrong" color={colors.textSecondary} style={styles.flex}>
          {t('trip.overview.today')}
        </Text>
        <ChevronRight
          size={sizes.icon.sm}
          color={colors.textSecondary}
          strokeWidth={sizes.iconStroke}
        />
      </View>
      {plans.slice(0, RECENT).map((plan) => (
        <View key={plan.id} style={styles.planRow}>
          <Text variant="captionStrong" color={colors.accentText} style={styles.time}>
            {plan.startsAt ?? '·'}
          </Text>
          <Text variant="body" numberOfLines={1} style={styles.flex}>
            {plan.title}
          </Text>
        </View>
      ))}
    </PressableScale>
  );
}

function RecentExpenses({
  trip,
  expenses,
  onOpen,
}: {
  trip: TripSummary;
  expenses: Expense[];
  onOpen: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { label } = usePeople(trip);
  const blocks = new Map(trip.blocks.map((block) => [block.id, block]));
  const spending = expenses.filter((expense) => expense.kind !== 'settlement');
  if (spending.length === 0) return null;

  return (
    <ListGroup title={t('trip.overview.recent')}>
      {spending.slice(0, RECENT).map((expense) => {
        const block = expense.blockId ? blocks.get(expense.blockId) : undefined;
        const Icon = block ? CATEGORY_ICONS[block.category] : ReceiptText;
        return (
          <PressableScale
            key={expense.id}
            haptic={false}
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: '/trips/[id]/expense',
                params: { id: trip.id, expenseId: expense.id },
              })
            }
            style={styles.row}
          >
            <View style={styles.iconCircle}>
              <Icon size={sizes.icon.sm} color={colors.accentText} strokeWidth={sizes.iconStroke} />
            </View>
            <View style={styles.flex}>
              <Text variant="bodyStrong" numberOfLines={1}>
                {expense.description}
              </Text>
              <Text variant="caption" numberOfLines={1}>
                {expense.pending ? t('offline.pendingExpense') : label(expense.paidBy)}
              </Text>
            </View>
            <Text variant="bodyStrong">
              {formatMoney(expense.tripAmountMinor, trip.currency, i18n.language)}
            </Text>
          </PressableScale>
        );
      })}
      <PressableScale haptic={false} accessibilityRole="button" onPress={onOpen} style={styles.row}>
        <Text variant="label" color={colors.accentText} style={styles.flex}>
          {t('trip.overview.seeAll', { count: spending.length })}
        </Text>
        <ChevronRight
          size={sizes.icon.sm}
          color={colors.accentText}
          strokeWidth={sizes.iconStroke}
        />
      </PressableScale>
    </ListGroup>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  panel: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
  },
  panelHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  amountRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: spacing.sm },
  oweRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.touchTarget,
  },
  payButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: sizes.touchTarget - spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
  },
  planRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  time: { minWidth: sizes.touchTarget },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.row,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  iconCircle: {
    width: sizes.touchTarget - spacing.sm,
    height: sizes.touchTarget - spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.glassPressed,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
