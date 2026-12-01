import { router } from 'expo-router';
import { ArrowRight, Plus, ReceiptText, ScanLine } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { ListGroup } from '@/components/list-group';
import { PressableScale } from '@/components/pressable-scale';
import { Skeleton, SkeletonBox } from '@/components/skeleton';
import { Text } from '@/components/text';
import { useAuth } from '@/features/auth/auth-provider';
import { CATEGORY_ICONS } from '@/features/trips/category-icons';
import { mockMe } from '@/features/trips/mock-trips';
import type { Person, TripSummary } from '@/features/trips/types';
import { formatMoney } from '@/lib/money';
import { colors, radius, sizes, spacing } from '@/theme';

import { computeBalances, settleUp } from './settle-up';
import type { Expense } from './types';
import { useExpenses } from './use-expenses';

/** Expenses part of the trip screen: add button, balances, how to settle, and the list. */
export function ExpensesSection({ trip }: { trip: TripSummary }) {
  const { t } = useTranslation();
  const { data: expenses, isPending } = useExpenses(trip.id);

  const addExpense = () =>
    router.push({ pathname: '/trips/[id]/expense', params: { id: trip.id } });

  return (
    <>
      <View style={styles.actions}>
        <Button
          label={t('expenses.add')}
          icon={Plus}
          size="lg"
          onPress={addExpense}
          style={styles.flex}
        />
        <Button
          label={t('receipts.scan')}
          icon={ScanLine}
          size="lg"
          variant="glass"
          onPress={() => router.push({ pathname: '/trips/[id]/scan', params: { id: trip.id } })}
        />
      </View>
      {isPending ? (
        <Skeleton>
          <SkeletonBox height={sizes.row * 3} />
        </Skeleton>
      ) : expenses && expenses.length > 0 ? (
        <>
          <Balances trip={trip} expenses={expenses} />
          <ExpenseList trip={trip} expenses={expenses} />
        </>
      ) : null}
    </>
  );
}

/** Name of anyone who appears in an expense, including people who left the trip. */
function usePeople(trip: TripSummary) {
  const { t } = useTranslation();
  const { session, isDemoMode } = useAuth();
  const me = isDemoMode ? mockMe.id : session?.user.id;
  const byId = new Map(trip.members.map((member) => [member.id, member]));
  const person = (id: string): Person => byId.get(id) ?? { id, name: t('expenses.formerMember') };
  const label = (id: string) => (id === me ? t('trip.you') : person(id).name);
  return { person, label };
}

function Balances({ trip, expenses }: { trip: TripSummary; expenses: Expense[] }) {
  const { t, i18n } = useTranslation();
  const { person, label } = usePeople(trip);
  const money = (minor: number) => formatMoney(minor, trip.currency, i18n.language);

  const computed = computeBalances(
    expenses.map((expense) => ({
      paidBy: expense.paidBy,
      amount: expense.tripAmountMinor,
      shares: expense.shares.map((share) => ({ userId: share.userId, amount: share.shareMinor })),
    })),
  );
  const net = new Map(computed.map((balance) => [balance.userId, balance.net]));
  // Every current member appears, even with nothing pending.
  for (const member of trip.members) if (!net.has(member.id)) net.set(member.id, 0);
  const transfers = settleUp(computed);

  return (
    <>
      <ListGroup title={t('balances.title')} footer={t('balances.hint')}>
        {[...net].map(([userId, value]) => (
          <View key={userId} style={styles.row}>
            <Avatar person={person(userId)} size="sm" />
            <Text variant="bodyStrong" style={styles.flex} numberOfLines={1}>
              {label(userId)}
            </Text>
            <View style={styles.right}>
              <Text
                variant="bodyStrong"
                color={value > 0 ? colors.route : value < 0 ? colors.danger : colors.textSecondary}
              >
                {value === 0
                  ? t('balances.even')
                  : `${value > 0 ? '+' : '−'}${money(Math.abs(value))}`}
              </Text>
              {value !== 0 ? (
                <Text variant="caption">
                  {t(value > 0 ? 'balances.getsBack' : 'balances.owes')}
                </Text>
              ) : null}
            </View>
          </View>
        ))}
      </ListGroup>

      <ListGroup title={t('balances.settleTitle')}>
        {transfers.length === 0 ? (
          <View style={styles.row}>
            <Text variant="body" color={colors.textSecondary}>
              {t('balances.allSettled')}
            </Text>
          </View>
        ) : (
          transfers.map((transfer) => (
            <View
              key={`${transfer.from}-${transfer.to}`}
              style={styles.row}
              accessible
              accessibilityLabel={t('balances.transferLabel', {
                from: label(transfer.from),
                to: label(transfer.to),
                amount: money(transfer.amount),
              })}
            >
              <Avatar person={person(transfer.from)} size="sm" />
              <ArrowRight size={sizes.icon.sm} color={colors.accentText} strokeWidth={2} />
              <Avatar person={person(transfer.to)} size="sm" />
              <Text variant="body" style={styles.flex} numberOfLines={2}>
                {t('balances.transfer', { from: label(transfer.from), to: label(transfer.to) })}
              </Text>
              <Text variant="bodyStrong">{money(transfer.amount)}</Text>
            </View>
          ))
        )}
      </ListGroup>
    </>
  );
}

function ExpenseList({ trip, expenses }: { trip: TripSummary; expenses: Expense[] }) {
  const { t, i18n } = useTranslation();
  const { label } = usePeople(trip);
  const locale = i18n.language;
  const blocks = new Map(trip.blocks.map((block) => [block.id, block]));
  const dayFormat = new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
  });

  return (
    <ListGroup title={t('expenses.title', { count: expenses.length })}>
      {expenses.map((expense) => {
        const block = expense.blockId ? blocks.get(expense.blockId) : undefined;
        const Icon = block ? CATEGORY_ICONS[block.category] : ReceiptText;
        const amount = formatMoney(expense.tripAmountMinor, trip.currency, locale);
        const day = dayFormat.format(new Date(`${expense.spentOn}T00:00:00Z`));
        return (
          <PressableScale
            key={expense.id}
            haptic={false}
            accessibilityRole="button"
            accessibilityLabel={`${expense.description}, ${amount}`}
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
                {t('expenses.paidByLine', { name: label(expense.paidBy), day })}
              </Text>
            </View>
            <View style={styles.right}>
              <Text variant="bodyStrong">{amount}</Text>
              {expense.currency !== trip.currency ? (
                <Text variant="caption">
                  {formatMoney(expense.amountMinor, expense.currency, locale)}
                </Text>
              ) : null}
            </View>
          </PressableScale>
        );
      })}
    </ListGroup>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.row,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  right: { alignItems: 'flex-end' },
  iconCircle: {
    width: sizes.touchTarget - spacing.sm,
    height: sizes.touchTarget - spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.glassPressed,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
