import { router, useLocalSearchParams } from 'expo-router';
import { onlineManager } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { CalendarDays, ReceiptText, Trash2, Wallet } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/choice-chips';
import { DateRangePicker } from '@/components/date-range-picker';
import { Disclosure } from '@/components/disclosure';
import { Flag } from '@/components/flag';
import { ListGroup } from '@/components/list-group';
import { OptionList } from '@/components/option-list';
import { PressableScale } from '@/components/pressable-scale';
import { ScreenHeader } from '@/components/screen-header';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { useAuth } from '@/features/auth/auth-provider';
import { buildShares } from '@/features/expenses/build-shares';
import { SplitError } from '@/features/expenses/split';
import { SplitEditor } from '@/features/expenses/split-editor';
import { initialSplitState, toSplitInput } from '@/features/expenses/split-state';
import type { Expense } from '@/features/expenses/types';
import { useDeleteExpense, useExpenses, useSaveExpense } from '@/features/expenses/use-expenses';
import { useRate } from '@/features/rates/use-rate';
import { TripError } from '@/features/trips/api';
import type { TripSummary } from '@/features/trips/types';
import { useTrip } from '@/features/trips/use-trips';
import { useBudgetWarning } from '@/features/budget-alerts/budget-alerts';
import { confirmDestructive } from '@/lib/confirm';
import { currencyFlagCode, currencyName, SUPPORTED_CURRENCIES } from '@/lib/currencies';
import { today } from '@/lib/date';
import { haptics } from '@/lib/haptics';
import { convertMinor, formatAmountInput, formatMoney, parseAmountInput } from '@/lib/money';
import { colors, radius, screenPadding, sizes, spacing } from '@/theme';

export default function ExpenseScreen() {
  const { id, expenseId } = useLocalSearchParams<{ id: string; expenseId?: string }>();
  const { data: trip } = useTrip(id);
  const { data: expenses } = useExpenses(id);
  if (!trip || !expenses) return <View style={styles.screen} />;
  const expense = expenses.find((candidate) => candidate.id === expenseId);
  return <ExpenseForm key={expense?.id ?? 'new'} trip={trip} expense={expense} />;
}

type Errors = Partial<Record<'description' | 'amount' | 'split' | 'form', string>>;

function ExpenseForm({ trip, expense }: { trip: TripSummary; expense?: Expense }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const { session } = useAuth();
  const saveExpense = useSaveExpense();
  const warnBudget = useBudgetWarning();
  const deleteExpense = useDeleteExpense();
  const memberIds = trip.members.map((member) => member.id);
  const me = session?.user.id ?? memberIds[0] ?? '';

  const [description, setDescription] = useState(expense?.description ?? '');
  const [currency, setCurrency] = useState(expense?.currency ?? trip.currency);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [amountText, setAmountText] = useState(
    expense ? formatAmountInput(expense.amountMinor, expense.currency, locale) : '',
  );
  const [paidBy, setPaidBy] = useState(expense?.paidBy ?? me);
  const [blockId, setBlockId] = useState<string>(expense?.blockId ?? 'none');
  const [spentOn, setSpentOn] = useState(expense?.spentOn ?? today());
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [split, setSplit] = useState(() => initialSplitState(memberIds, locale, expense));
  const [errors, setErrors] = useState<Errors>({});

  const amountMinor = parseAmountInput(amountText, currency);
  const needsRate = currency !== trip.currency;
  // An edited expense keeps the rate it was saved with unless the currency changes.
  const keepSavedRate = expense && expense.currency === currency;
  const rateQuery = useRate(currency, trip.currency, spentOn);
  const rate = !needsRate ? 1 : keepSavedRate ? expense.rate : rateQuery.data?.value;
  const tripAmount =
    amountMinor && rate ? convertMinor(amountMinor, currency, trip.currency, rate) : null;

  const translate = (key: string | undefined) =>
    key ? t(key as 'expenses.errors.descriptionRequired') : undefined;

  const submit = async () => {
    const next: Errors = {};
    const cleanDescription = description.trim();
    if (!cleanDescription) next.description = 'expenses.errors.descriptionRequired';
    if (!amountMinor || amountMinor <= 0) next.amount = 'expenses.errors.amountInvalid';
    else if (!rate || !tripAmount) next.amount = 'expenses.errors.rateUnavailable';

    let shares: ReturnType<typeof buildShares> = [];
    if (amountMinor && tripAmount) {
      try {
        shares = buildShares(amountMinor, tripAmount, toSplitInput(split, memberIds, currency));
      } catch (error) {
        next.split = error instanceof SplitError ? error.key : 'split.errors.invalidAmount';
      }
    }
    setErrors(next);
    if (Object.keys(next).length > 0 || !amountMinor || !tripAmount || !rate) return;

    const input = {
      // Chosen here, so sending it again (offline replay) never creates a second expense.
      id: expense?.id ?? randomUUID(),
      tripId: trip.id,
      blockId: blockId === 'none' ? null : blockId,
      paidBy,
      description: cleanDescription.slice(0, 80),
      amountMinor,
      currency,
      tripAmountMinor: tripAmount,
      rate,
      splitMode: split.mode,
      spentOn,
      shares,
    };
    // Budgets that this expense pushes close to or past their limit.
    const warn = () =>
      warnBudget(
        trip,
        expense && expense.kind === 'expense'
          ? { blockId: expense.blockId, amountMinor: expense.tripAmountMinor }
          : null,
        { blockId: input.blockId, amountMinor: tripAmount },
      );
    // Without connection the expense is kept on the phone and sent later: close at once.
    if (!onlineManager.isOnline()) {
      saveExpense.mutate(input);
      haptics.success();
      router.back();
      warn();
      return;
    }
    try {
      await saveExpense.mutateAsync(input);
      haptics.success();
      router.back();
      warn();
    } catch (error) {
      setErrors({ form: error instanceof TripError ? error.key : 'trips.errors.generic' });
    }
  };

  const remove = async () => {
    if (!expense) return;
    const confirmed = await confirmDestructive({
      title: t('expenses.deleteTitle', { name: expense.description }),
      message: t('expenses.deleteBody'),
      confirmLabel: t('expenses.deleteConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (!confirmed) return;
    try {
      await deleteExpense.mutateAsync(expense.id);
      router.back();
    } catch (error) {
      setErrors({ form: error instanceof TripError ? error.key : 'trips.errors.generic' });
    }
  };

  const dateLabel = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', dateStyle: 'full' }).format(
    new Date(`${spentOn}T00:00:00Z`),
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <ScreenHeader
        title={t(expense ? 'expenses.editTitle' : 'expenses.newTitle')}
        dismiss="close"
        dismissLabel={t('common.close')}
        onDismiss={() => router.back()}
      />

      <View style={styles.section}>
        <TextField
          label={t('expenses.amount')}
          icon={Wallet}
          value={amountText}
          onChangeText={setAmountText}
          keyboardType="decimal-pad"
          placeholder="0"
          autoFocus={!expense}
          error={translate(errors.amount)}
          trailing={<Text variant="bodyStrong">{currency}</Text>}
        />
        {needsRate ? (
          <Text variant="caption" accessibilityLiveRegion="polite">
            {tripAmount
              ? t('expenses.converted', {
                  amount: formatMoney(tripAmount, trip.currency, locale),
                  rate: rate?.toLocaleString(locale, { maximumSignificantDigits: 5 }),
                  from: currency,
                  to: trip.currency,
                })
              : rateQuery.isError
                ? t('expenses.errors.rateUnavailable')
                : t('expenses.loadingRate')}
          </Text>
        ) : null}
      </View>

      <ListGroup>
        <Disclosure
          title={t('expenses.currency')}
          value={currency}
          leading={<Flag code={currencyFlagCode(currency)} />}
          open={currencyOpen}
          onToggle={() => setCurrencyOpen((open) => !open)}
        >
          <OptionList
            accessibilityLabel={t('expenses.currency')}
            selected={currency}
            onSelect={(code) => {
              setCurrency(code);
              setCurrencyOpen(false);
            }}
            options={SUPPORTED_CURRENCIES.map((code) => ({
              value: code,
              label: currencyName(code, locale),
              detail: code,
              leading: <Flag code={currencyFlagCode(code)} />,
            }))}
          />
        </Disclosure>
      </ListGroup>

      <TextField
        label={t('expenses.description')}
        icon={ReceiptText}
        value={description}
        onChangeText={setDescription}
        placeholder={t('expenses.descriptionPlaceholder')}
        maxLength={80}
        error={translate(errors.description)}
      />

      <View style={styles.section}>
        <Text variant="captionStrong" color={colors.textSecondary}>
          {t('expenses.paidBy')}
        </Text>
        <ChoiceChips
          accessibilityLabel={t('expenses.paidBy')}
          value={paidBy}
          onChange={setPaidBy}
          options={trip.members.map((member) => ({
            value: member.id,
            label: member.id === me ? t('trip.you') : member.name,
          }))}
        />
      </View>

      <View style={styles.section}>
        <Text variant="captionStrong" color={colors.textSecondary}>
          {t('expenses.split')}
        </Text>
        <SplitEditor
          members={trip.members}
          state={split}
          onChange={setSplit}
          currency={currency}
          totalMinor={amountMinor}
        />
        {errors.split ? (
          <Text variant="caption" color={colors.danger} accessibilityLiveRegion="polite">
            {translate(errors.split)}
          </Text>
        ) : null}
      </View>

      {trip.blocks.length > 0 ? (
        <View style={styles.section}>
          <Text variant="captionStrong" color={colors.textSecondary}>
            {t('expenses.block')}
          </Text>
          <ChoiceChips
            accessibilityLabel={t('expenses.block')}
            value={blockId}
            onChange={setBlockId}
            options={[
              { value: 'none', label: t('expenses.noBlock') },
              ...trip.blocks.map((block) => ({ value: block.id, label: block.name })),
            ]}
          />
        </View>
      ) : null}

      <View style={styles.section}>
        <PressableScale
          haptic="select"
          accessibilityRole="button"
          accessibilityLabel={`${t('expenses.date')}: ${dateLabel}`}
          onPress={() => setCalendarOpen((open) => !open)}
          style={styles.dateRow}
        >
          <CalendarDays
            size={sizes.icon.md}
            color={colors.accentText}
            strokeWidth={sizes.iconStroke}
          />
          <Text variant="bodyStrong" style={styles.flex}>
            {dateLabel}
          </Text>
        </PressableScale>
        {calendarOpen ? (
          <View style={styles.panel}>
            <DateRangePicker
              mode="single"
              value={{ start: spentOn, end: spentOn }}
              onChange={(range) => {
                if (range.start) setSpentOn(range.start);
                setCalendarOpen(false);
              }}
              locale={locale}
              labels={{ previousMonth: t('trips.previousMonth'), nextMonth: t('trips.nextMonth') }}
            />
          </View>
        ) : null}
      </View>

      {errors.form ? (
        <Text variant="body" color={colors.danger} accessibilityLiveRegion="polite">
          {translate(errors.form)}
        </Text>
      ) : null}

      <Button
        label={t('expenses.save')}
        size="lg"
        onPress={() => void submit()}
        loading={saveExpense.isPending}
      />

      {expense ? (
        <PressableScale
          accessibilityRole="button"
          onPress={() => void remove()}
          style={styles.delete}
        >
          <Trash2 size={sizes.icon.md} color={colors.danger} strokeWidth={sizes.iconStroke} />
          <Text variant="label" color={colors.danger}>
            {t('expenses.delete')}
          </Text>
        </PressableScale>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    padding: screenPadding,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.huge,
    gap: spacing.xl,
  },
  section: { gap: spacing.sm },
  flex: { flex: 1 },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.row,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  panel: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  delete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: sizes.touchTarget,
  },
});
