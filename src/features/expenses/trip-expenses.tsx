import { router } from 'expo-router';
import {
  ArrowRight,
  Check,
  Download,
  HandCoins,
  Pencil,
  Plus,
  ReceiptText,
  Trash2,
  ScanLine,
  Wallet,
  Search,
} from 'lucide-react-native';
import { useState } from 'react';
import Animated, {
  FadeIn,
  FadeOut,
  LayoutAnimationConfig,
  LinearTransition,
} from 'react-native-reanimated';
import { Linking, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/choice-chips';
import { EmptyState } from '@/components/empty-state';
import { ListGroup } from '@/components/list-group';
import { PressableScale } from '@/components/pressable-scale';
import { Skeleton, SkeletonBox } from '@/components/skeleton';
import { SwipeRow } from '@/components/swipe-row';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { useAuth } from '@/features/auth/auth-provider';
import { CATEGORY_ICONS } from '@/features/trips/category-icons';
import { mockMe } from '@/features/trips/mock-trips';
import type { Person, TripSummary } from '@/features/trips/types';
import { TripError } from '@/features/trips/api';
import { ExportSheet } from '@/features/export/export-sheet';
import { confirmAction, confirmDestructive, showMessage } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { formatMoney } from '@/lib/money';
import { colors, motion, radius, sizes, spacing } from '@/theme';

import { paypalLink } from './paypal';
import { computeBalances, settleUp } from './settle-up';
import { filterExpenses } from './spending';
import { SpendingCharts } from './spending-charts';
import type { Expense } from './types';
import { useDeleteExpense, useExpenses, useSettleDebt } from './use-expenses';

/** "Expenses" tab: search, the list and export. Adding is the floating button. */
export function ExpensesTab({ trip }: { trip: TripSummary }) {
  const { t } = useTranslation();
  const { data: expenses, isPending } = useExpenses(trip.id);
  const [exportOpen, setExportOpen] = useState(false);

  if (isPending) {
    return (
      <Skeleton>
        <SkeletonBox height={sizes.row * 3} />
      </Skeleton>
    );
  }
  if (!expenses || expenses.length === 0) return <NoExpenses trip={trip} />;

  return (
    <>
      <ExpenseList trip={trip} expenses={expenses} />
      <Button
        label={t('export.button')}
        icon={Download}
        variant="glass"
        onPress={() => setExportOpen(true)}
      />
      <ExportSheet
        trip={trip}
        expenses={expenses}
        visible={exportOpen}
        onClose={() => setExportOpen(false)}
      />
    </>
  );
}

/** "Accounts" tab: everyone's balance, who pays whom, and where the money went. */
export function AccountsTab({ trip }: { trip: TripSummary }) {
  const { data: expenses, isPending } = useExpenses(trip.id);
  if (isPending) {
    return (
      <Skeleton>
        <SkeletonBox height={sizes.row * 3} />
      </Skeleton>
    );
  }
  if (!expenses || expenses.length === 0) return <NoExpenses trip={trip} />;
  return (
    <>
      <Balances trip={trip} expenses={expenses} />
      <SpendingCharts trip={trip} expenses={expenses} />
    </>
  );
}

function NoExpenses({ trip }: { trip: TripSummary }) {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon={ReceiptText}
      title={t('expenses.emptyTitle')}
      body={t('expenses.emptyBody')}
      action={
        <View style={styles.actions}>
          <Button
            label={t('expenses.add')}
            icon={Plus}
            onPress={() =>
              router.push({ pathname: '/trips/[id]/expense', params: { id: trip.id } })
            }
          />
          <Button
            label={t('receipts.scan')}
            icon={ScanLine}
            variant="glass"
            onPress={() => router.push({ pathname: '/trips/[id]/scan', params: { id: trip.id } })}
          />
        </View>
      }
    />
  );
}

/** Name of anyone who appears in an expense, including people who left the trip. */
export function usePeople(trip: TripSummary) {
  const { t } = useTranslation();
  const { session, isDemoMode } = useAuth();
  const me = isDemoMode ? mockMe.id : session?.user.id;
  const byId = new Map(trip.members.map((member) => [member.id, member]));
  const person = (id: string): Person => byId.get(id) ?? { id, name: t('expenses.formerMember') };
  const label = (id: string) => (id === me ? t('trip.you') : person(id).name);
  return { person, label, me };
}

function Balances({ trip, expenses }: { trip: TripSummary; expenses: Expense[] }) {
  const { t, i18n } = useTranslation();
  const { person, label, me } = usePeople(trip);
  const money = (minor: number) => formatMoney(minor, trip.currency, i18n.language);
  // "Pay with PayPal" only on what I owe, to people who added their PayPal.
  const payLink = (transfer: { from: string; to: string; amount: number }) => {
    if (transfer.from !== me) return null;
    const paypal = trip.members.find((member) => member.id === transfer.to)?.paypal;
    return paypal ? paypalLink(paypal, transfer.amount, trip.currency) : null;
  };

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
  const settle = useSettleDebt(trip.id);

  const markPaid = async (transfer: { from: string; to: string; amount: number }) => {
    const confirmed = await confirmAction({
      title: t('balances.markPaidTitle', {
        from: label(transfer.from),
        to: label(transfer.to),
        amount: money(transfer.amount),
      }),
      message: t('balances.markPaidBody'),
      confirmLabel: t('balances.markPaidConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (!confirmed) return;
    settle.mutate(
      { from: transfer.from, to: transfer.to, amountMinor: transfer.amount },
      {
        onSuccess: () => haptics.success(),
        onError: (error) =>
          showMessage(
            t('balances.settleTitle'),
            t(error instanceof TripError ? error.key : 'trips.errors.generic'),
          ),
      },
    );
  };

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
          transfers.map((transfer) => {
            const link = payLink(transfer);
            return (
              <View key={`${transfer.from}-${transfer.to}`} style={styles.transfer}>
                <View style={styles.row}>
                  <Avatar person={person(transfer.from)} size="sm" />
                  <ArrowRight size={sizes.icon.sm} color={colors.accentText} strokeWidth={2} />
                  <Avatar person={person(transfer.to)} size="sm" />
                  <Text variant="body" style={styles.flex} numberOfLines={2}>
                    {t('balances.transfer', { from: label(transfer.from), to: label(transfer.to) })}
                  </Text>
                  <View style={styles.right}>
                    <Text variant="bodyStrong">{money(transfer.amount)}</Text>
                    <PressableScale
                      haptic="select"
                      accessibilityRole="button"
                      accessibilityLabel={t('balances.markPaid')}
                      onPress={() => void markPaid(transfer)}
                      style={styles.paidButton}
                    >
                      <Check size={sizes.icon.sm - 2} color={colors.onAccent} strokeWidth={2.6} />
                      <Text variant="captionStrong" color={colors.onAccent}>
                        {t('balances.markPaid')}
                      </Text>
                    </PressableScale>
                  </View>
                </View>
                {link ? (
                  <PressableScale
                    accessibilityRole="link"
                    accessibilityHint={t('paypal.payHint')}
                    onPress={() => void Linking.openURL(link)}
                    style={styles.paypal}
                  >
                    <Wallet
                      size={sizes.icon.sm}
                      color={colors.accentText}
                      strokeWidth={sizes.iconStroke}
                    />
                    <Text variant="captionStrong" color={colors.accentText}>
                      {t('paypal.pay', { amount: money(transfer.amount) })}
                    </Text>
                  </PressableScale>
                ) : null}
              </View>
            );
          })
        )}
      </ListGroup>
    </>
  );
}

/** New rows fade in, removed ones fade out, the rest slide into place. */
const rowMotion = {
  entering: FadeIn.duration(motion.duration.base),
  exiting: FadeOut.duration(motion.duration.fast),
  layout: LinearTransition.duration(motion.duration.base),
};

/** From this many expenses on, the list gets a search box and a "who paid" filter. */
const FILTER_FROM = 4;

function ExpenseList({ trip, expenses: all }: { trip: TripSummary; expenses: Expense[] }) {
  const { t, i18n } = useTranslation();
  const { label } = usePeople(trip);
  const [query, setQuery] = useState('');
  const [paidBy, setPaidBy] = useState('all');
  const expenses = filterExpenses(all, { query, paidBy: paidBy === 'all' ? null : paidBy });
  const payers = [...new Set(all.map((expense) => expense.paidBy))];
  const remove = useDeleteExpense();

  const undoPayment = async (expense: Expense) => {
    const confirmed = await confirmDestructive({
      title: t('balances.undoTitle'),
      message: t('balances.undoBody'),
      confirmLabel: t('balances.undoConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (confirmed) remove.mutate(expense.id);
  };
  const deleteExpense = async (expense: Expense) => {
    const confirmed = await confirmDestructive({
      title: t('expenses.deleteTitle', { name: expense.description }),
      message: t('expenses.deleteBody'),
      confirmLabel: t('expenses.deleteConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (confirmed) remove.mutate(expense.id, { onSuccess: () => haptics.success() });
  };
  const edit = (expense: Expense) =>
    router.push({
      pathname: '/trips/[id]/expense',
      params: { id: trip.id, expenseId: expense.id },
    });
  const locale = i18n.language;
  const blocks = new Map(trip.blocks.map((block) => [block.id, block]));
  const dayFormat = new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
  });

  return (
    <>
      {all.length >= FILTER_FROM ? (
        <View style={styles.filters}>
          <TextField
            label={t('expenses.search')}
            icon={Search}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          {payers.length > 1 ? (
            <ChoiceChips
              accessibilityLabel={t('expenses.filterPaidBy')}
              value={paidBy}
              onChange={setPaidBy}
              options={[
                { value: 'all', label: t('expenses.filterAll') },
                ...payers.map((id) => ({ value: id, label: label(id) })),
              ]}
            />
          ) : null}
        </View>
      ) : null}
      {/* Rows already there don't fade in when the tab opens; new and filtered ones do. */}
      <LayoutAnimationConfig skipEntering>
        <ListGroup title={t('expenses.title', { count: expenses.length })}>
          {expenses.length === 0 ? (
            <View style={styles.row}>
              <Text variant="body" color={colors.textSecondary}>
                {t('expenses.noMatches')}
              </Text>
            </View>
          ) : null}
          {expenses.map((expense) => {
            const block = expense.blockId ? blocks.get(expense.blockId) : undefined;
            const Icon = block ? CATEGORY_ICONS[block.category] : ReceiptText;
            const amount = formatMoney(expense.tripAmountMinor, trip.currency, locale);
            const day = dayFormat.format(new Date(`${expense.spentOn}T00:00:00Z`));

            if (expense.kind === 'settlement') {
              const receiver = expense.shares[0]?.userId ?? '';
              const line = t('balances.settlementLine', {
                from: label(expense.paidBy),
                to: label(receiver),
              });
              return (
                <Animated.View key={expense.id} {...rowMotion}>
                  <PressableScale
                    haptic={false}
                    accessibilityRole="button"
                    accessibilityLabel={`${line}, ${amount}. ${t('balances.undoHint')}`}
                    onPress={() => void undoPayment(expense)}
                    style={styles.row}
                  >
                    <View style={[styles.iconCircle, styles.paidCircle]}>
                      <HandCoins
                        size={sizes.icon.sm}
                        color={colors.route}
                        strokeWidth={sizes.iconStroke}
                      />
                    </View>
                    <View style={styles.flex}>
                      <Text variant="bodyStrong" numberOfLines={1} color={colors.route}>
                        {line}
                      </Text>
                      <Text variant="caption">{day}</Text>
                    </View>
                    <Text variant="bodyStrong" color={colors.route}>
                      {amount}
                    </Text>
                  </PressableScale>
                </Animated.View>
              );
            }

            return (
              <Animated.View key={expense.id} {...rowMotion}>
                <SwipeRow
                  actions={[
                    {
                      name: 'edit',
                      label: t('expenses.editShort'),
                      icon: Pencil,
                      onPress: () => edit(expense),
                    },
                    {
                      name: 'delete',
                      label: t('expenses.deleteShort'),
                      icon: Trash2,
                      tone: 'danger',
                      onPress: () => void deleteExpense(expense),
                    },
                  ]}
                >
                  <PressableScale
                    haptic={false}
                    accessibilityRole="button"
                    accessibilityHint={t('expenses.swipeHint')}
                    accessibilityLabel={
                      expense.pending
                        ? `${expense.description}, ${amount}, ${t('offline.pendingExpense')}`
                        : `${expense.description}, ${amount}`
                    }
                    onPress={() => edit(expense)}
                    style={styles.row}
                  >
                    <View style={styles.iconCircle}>
                      <Icon
                        size={sizes.icon.sm}
                        color={colors.accentText}
                        strokeWidth={sizes.iconStroke}
                      />
                    </View>
                    <View style={styles.flex}>
                      <Text variant="bodyStrong" numberOfLines={1}>
                        {expense.description}
                      </Text>
                      <Text variant="caption" numberOfLines={1}>
                        {expense.pending
                          ? t('offline.pendingExpense')
                          : t('expenses.paidByLine', { name: label(expense.paidBy), day })}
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
                </SwipeRow>
              </Animated.View>
            );
          })}
        </ListGroup>
      </LayoutAnimationConfig>
    </>
  );
}

const styles = StyleSheet.create({
  transfer: { gap: spacing.xs },
  paypal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
    minHeight: sizes.touchTarget,
    paddingHorizontal: spacing.md,
  },
  flex: { flex: 1 },
  filters: { gap: spacing.sm },
  actions: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.row,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  right: { alignItems: 'flex-end', gap: spacing.xs },
  paidButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: sizes.touchTarget - spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
  },
  paidCircle: { backgroundColor: colors.glass },
  iconCircle: {
    width: sizes.touchTarget - spacing.sm,
    height: sizes.touchTarget - spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.glassPressed,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
