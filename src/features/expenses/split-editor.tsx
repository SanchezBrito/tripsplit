import { Check } from 'lucide-react-native';
import { StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Avatar } from '@/components/avatar';
import { ListGroup } from '@/components/list-group';
import { PressableScale } from '@/components/pressable-scale';
import { SegmentedControl } from '@/components/segmented-control';
import { Text } from '@/components/text';
import type { TripMember } from '@/features/trips/types';
import { formatMoney, parseAmountInput } from '@/lib/money';
import { colors, fonts, radius, sizes, spacing, typography } from '@/theme';

import { splitEqually } from './split';
import { parsePercent, type SplitState } from './split-state';
import { SPLIT_MODES, type SplitMode } from './types';

type Props = {
  members: TripMember[];
  state: SplitState;
  onChange: (state: SplitState) => void;
  /** Currency and total of the receipt, to preview the parts. */
  currency: string;
  totalMinor: number | null;
};

/** Who takes part in an expense and how much each one pays. */
export function SplitEditor({ members, state, onChange, currency, totalMinor }: Props) {
  const { t, i18n } = useTranslation();
  const money = (minor: number) => formatMoney(minor, currency, i18n.language);

  const footer = useSummary(state, members, currency, totalMinor);
  const equalShares =
    state.mode === 'equal' && totalMinor && state.included.length > 0
      ? new Map(
          splitEqually(
            totalMinor,
            members.map((m) => m.id).filter((id) => state.included.includes(id)),
          ).map((share) => [share.userId, share.amount]),
        )
      : new Map<string, number>();

  return (
    <View style={styles.wrapper}>
      <SegmentedControl
        accessibilityLabel={t('expenses.splitMode')}
        options={SPLIT_MODES.map((mode) => ({ value: mode, label: t(`expenses.modes.${mode}`) }))}
        value={state.mode}
        onChange={(mode: SplitMode) => onChange({ ...state, mode })}
      />

      <ListGroup footer={footer}>
        {members.map((member) => (
          <View key={member.id} style={styles.row}>
            <Avatar person={member} size="sm" />
            <Text variant="bodyStrong" style={styles.name} numberOfLines={1}>
              {member.name}
            </Text>
            {state.mode === 'equal' ? (
              <EqualToggle
                label={member.name}
                included={state.included.includes(member.id)}
                amount={equalShares.has(member.id) ? money(equalShares.get(member.id) ?? 0) : null}
                onToggle={() =>
                  onChange({
                    ...state,
                    included: state.included.includes(member.id)
                      ? state.included.filter((id) => id !== member.id)
                      : [...state.included, member.id],
                  })
                }
              />
            ) : (
              <SmallInput
                label={member.name}
                suffix={state.mode === 'percent' ? '%' : currency}
                value={(state.mode === 'percent' ? state.percents : state.amounts)[member.id] ?? ''}
                onChange={(text) =>
                  onChange(
                    state.mode === 'percent'
                      ? { ...state, percents: { ...state.percents, [member.id]: text } }
                      : { ...state, amounts: { ...state.amounts, [member.id]: text } },
                  )
                }
              />
            )}
          </View>
        ))}
      </ListGroup>
    </View>
  );
}

/** Line under the list: what each one pays, or how much is left to assign. */
function useSummary(
  state: SplitState,
  members: TripMember[],
  currency: string,
  totalMinor: number | null,
): string {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const money = (minor: number) => formatMoney(minor, currency, locale);
  if (state.mode === 'equal') {
    return t('expenses.equalHint', { count: state.included.length });
  }
  if (state.mode === 'percent') {
    const sum = members.reduce(
      (acc, m) => acc + (parsePercent(state.percents[m.id] ?? '') ?? 0),
      0,
    );
    const left = 10_000 - sum;
    const value = (Math.abs(left) / 100).toLocaleString(locale);
    if (left === 0) return t('expenses.splitComplete');
    return t(left > 0 ? 'expenses.percentLeft' : 'expenses.percentOver', { value });
  }
  if (!totalMinor) return t('expenses.amountFirst');
  const sum = members.reduce(
    (acc, m) => acc + (parseAmountInput(state.amounts[m.id] ?? '', currency) ?? 0),
    0,
  );
  const left = totalMinor - sum;
  if (left === 0) return t('expenses.splitComplete');
  return t(left > 0 ? 'expenses.amountLeft' : 'expenses.amountOver', {
    value: money(Math.abs(left)),
  });
}

function EqualToggle({
  label,
  included,
  amount,
  onToggle,
}: {
  label: string;
  included: boolean;
  amount: string | null;
  onToggle: () => void;
}) {
  return (
    <PressableScale
      haptic="select"
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: included }}
      onPress={onToggle}
      style={styles.toggleArea}
    >
      {amount ? <Text variant="caption">{amount}</Text> : null}
      <View style={[styles.check, included && styles.checkOn]}>
        {included ? <Check size={sizes.icon.sm} color={colors.onAccent} strokeWidth={2.5} /> : null}
      </View>
    </PressableScale>
  );
}

function SmallInput({
  label,
  suffix,
  value,
  onChange,
}: {
  label: string;
  suffix: string;
  value: string;
  onChange: (text: string) => void;
}) {
  return (
    <View style={styles.inputBox}>
      <TextInput
        accessibilityLabel={`${label} (${suffix})`}
        value={value}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        placeholder="0"
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.accent}
        style={styles.input}
      />
      <Text variant="caption">{suffix}</Text>
    </View>
  );
}

const INPUT_WIDTH = 104;

const styles = StyleSheet.create({
  wrapper: { gap: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.row,
    paddingHorizontal: spacing.lg,
  },
  name: { flex: 1 },
  toggleArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: sizes.touchTarget,
  },
  check: {
    width: sizes.icon.lg,
    height: sizes.icon.lg,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  inputBox: {
    width: INPUT_WIDTH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    minHeight: sizes.touchTarget - spacing.xs,
    borderRadius: radius.sm,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  input: {
    flex: 1,
    textAlign: 'right',
    color: colors.textPrimary,
    fontFamily: fonts.bodyMedium,
    fontSize: typography.body.fontSize,
  },
});
