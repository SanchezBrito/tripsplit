import { router, useLocalSearchParams } from 'expo-router';
import { onlineManager } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { ChevronDown, ReceiptText, SlidersHorizontal, Trash2 } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/choice-chips';
import { DateRangePicker } from '@/components/date-range-picker';
import { Flag } from '@/components/flag';
import { ListGroup } from '@/components/list-group';
import { OptionList } from '@/components/option-list';
import { PressableScale } from '@/components/pressable-scale';
import { ScreenHeader } from '@/components/screen-header';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { useAuth } from '@/features/auth/auth-provider';
import { buildShares } from '@/features/expenses/build-shares';
import { CategoryPicker } from '@/features/expenses/category-picker';
import { PeoplePicker } from '@/features/expenses/people-picker';
import { SplitError } from '@/features/expenses/split';
import { SplitEditor } from '@/features/expenses/split-editor';
import { initialSplitState, toSplitInput } from '@/features/expenses/split-state';
import type { Expense } from '@/features/expenses/types';
import { useDeleteExpense, useExpenses, useSaveExpense } from '@/features/expenses/use-expenses';
import { useRate } from '@/features/rates/use-rate';
import { TripError } from '@/features/trips/api';
import type { Person, TripSummary } from '@/features/trips/types';
import { useTrip } from '@/features/trips/use-trips';
import { useBudgetWarning } from '@/features/budget-alerts/budget-alerts';
import { confirmDestructive } from '@/lib/confirm';
import { currencyFlagCode, currencyName, SUPPORTED_CURRENCIES } from '@/lib/currencies';
import { addDays, today } from '@/lib/date';
import { haptics } from '@/lib/haptics';
import { convertMinor, formatAmountInput, formatMoney, parseAmountInput } from '@/lib/money';
import { colors, radius, screenPadding, sizes, spacing, typography } from '@/theme';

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
  // Percentages or amounts per person: hidden until asked for (or the expense already uses them).
  const [advancedSplit, setAdvancedSplit] = useState(split.mode !== 'equal');
  const insets = useSafeAreaInsets();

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

  const yesterday = addDays(today(), -1);
  const day = spentOn === today() ? 'today' : spentOn === yesterday ? 'yesterday' : 'other';
  const shortDate = new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(`${spentOn}T00:00:00Z`));
  const labelFor = (person: Person) => (person.id === me ? t('trip.you') : person.name);

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          title={t(expense ? 'expenses.editTitle' : 'expenses.newTitle')}
          dismiss="close"
          dismissLabel={t('common.close')}
          onDismiss={() => router.back()}
        />

        {/* The amount comes first and big: it is what you type every time. */}
        <View style={styles.amountBlock}>
          <View style={styles.amountRow}>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={colors.textSecondary}
              autoFocus={!expense}
              accessibilityLabel={t('expenses.amount')}
              style={[styles.amountInput, errors.amount ? styles.amountInvalid : null]}
            />
            <PressableScale
              haptic="select"
              accessibilityRole="button"
              accessibilityLabel={`${t('expenses.currency')}: ${currencyName(currency, locale)}`}
              onPress={() => setCurrencyOpen((open) => !open)}
              style={styles.currencyChip}
            >
              <Flag code={currencyFlagCode(currency)} />
              <Text variant="label">{currency}</Text>
              <ChevronDown
                size={sizes.icon.sm}
                color={colors.textSecondary}
                strokeWidth={sizes.iconStroke}
              />
            </PressableScale>
          </View>
          {errors.amount ? (
            <Text variant="caption" color={colors.danger} accessibilityLiveRegion="polite">
              {translate(errors.amount)}
            </Text>
          ) : needsRate ? (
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

        {currencyOpen ? (
          <ListGroup>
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
          </ListGroup>
        ) : null}

        <TextField
          label={t('expenses.description')}
          icon={ReceiptText}
          value={description}
          onChangeText={setDescription}
          placeholder={t('expenses.descriptionPlaceholder')}
          maxLength={80}
          returnKeyType="done"
          error={translate(errors.description)}
        />

        {trip.blocks.length > 0 ? (
          <Section title={t('expenses.block')}>
            <CategoryPicker
              blocks={trip.blocks}
              value={blockId}
              onChange={setBlockId}
              noneLabel={t('expenses.noBlock')}
              accessibilityLabel={t('expenses.block')}
            />
          </Section>
        ) : null}

        <Section title={t('expenses.paidBy')}>
          <PeoplePicker
            people={trip.members}
            selected={[paidBy]}
            onPress={setPaidBy}
            labelFor={labelFor}
            accessibilityLabel={t('expenses.paidBy')}
          />
        </Section>

        <Section title={t('expenses.forWhom')}>
          {advancedSplit ? (
            <SplitEditor
              members={trip.members}
              state={split}
              onChange={setSplit}
              currency={currency}
              totalMinor={amountMinor}
            />
          ) : (
            <>
              <PeoplePicker
                multiple
                people={trip.members}
                selected={split.included}
                onPress={(id) =>
                  setSplit({
                    ...split,
                    included: split.included.includes(id)
                      ? split.included.filter((other) => other !== id)
                      : [...split.included, id],
                  })
                }
                labelFor={labelFor}
                accessibilityLabel={t('expenses.forWhom')}
              />
              <Text variant="caption">
                {split.included.length === trip.members.length
                  ? t('expenses.everyoneEqual')
                  : t('expenses.equalHint', { count: split.included.length })}
              </Text>
            </>
          )}
          {errors.split ? (
            <Text variant="caption" color={colors.danger} accessibilityLiveRegion="polite">
              {translate(errors.split)}
            </Text>
          ) : null}
          <PressableScale
            haptic="select"
            accessibilityRole="button"
            onPress={() => {
              // Back to the simple view means equal parts between the people chosen.
              if (advancedSplit) setSplit({ ...split, mode: 'equal' });
              setAdvancedSplit((open) => !open);
            }}
            style={styles.link}
          >
            <SlidersHorizontal
              size={sizes.icon.sm}
              color={colors.accentText}
              strokeWidth={sizes.iconStroke}
            />
            <Text variant="label" color={colors.accentText}>
              {advancedSplit ? t('expenses.simpleSplit') : t('expenses.adjustSplit')}
            </Text>
          </PressableScale>
        </Section>

        <Section title={t('expenses.date')}>
          <ChoiceChips
            accessibilityLabel={t('expenses.date')}
            value={day}
            onChange={(next) => {
              if (next === 'today') setSpentOn(today());
              if (next === 'yesterday') setSpentOn(yesterday);
              setCalendarOpen(next === 'other');
            }}
            options={[
              { value: 'today', label: t('expenses.today') },
              { value: 'yesterday', label: t('expenses.yesterday') },
              { value: 'other', label: day === 'other' ? shortDate : t('expenses.otherDay') },
            ]}
          />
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
                labels={{
                  previousMonth: t('trips.previousMonth'),
                  nextMonth: t('trips.nextMonth'),
                }}
              />
            </View>
          ) : null}
        </Section>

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

      {/* Always visible, above the keyboard. */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        {errors.form ? (
          <Text variant="caption" color={colors.danger} accessibilityLiveRegion="polite">
            {translate(errors.form)}
          </Text>
        ) : null}
        <Button
          label={t('expenses.save')}
          size="lg"
          onPress={() => void submit()}
          loading={saveExpense.isPending}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="captionStrong" color={colors.textSecondary} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    padding: screenPadding,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.xxl,
    gap: spacing.xxl,
  },
  section: { gap: spacing.sm },
  // Lined up with the fields below: amount on the left, currency pill on the right edge.
  amountBlock: { gap: spacing.sm },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  amountInput: {
    ...typography.hero,
    flex: 1,
    textAlign: 'left',
    paddingVertical: 0,
  },
  amountInvalid: { color: colors.danger },
  currencyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: sizes.touchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
    minHeight: sizes.touchTarget,
  },
  panel: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  footer: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    gap: spacing.sm,
    paddingHorizontal: screenPadding,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.glassBorder,
  },
  delete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: sizes.touchTarget,
  },
});
