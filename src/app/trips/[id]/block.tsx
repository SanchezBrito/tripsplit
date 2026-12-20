import { useLocalSearchParams } from 'expo-router';
import { goBack, tripHref } from '@/lib/navigation';
import { Tag, Trash2, Wallet } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/choice-chips';
import { PressableScale } from '@/components/pressable-scale';
import { ScreenHeader } from '@/components/screen-header';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { TripError } from '@/features/trips/api';
import { CATEGORY_ICONS } from '@/features/trips/category-icons';
import { blockFormSchema, fieldErrors } from '@/features/trips/schemas';
import {
  BUDGET_CATEGORIES,
  type BudgetBlock,
  type BudgetCategory,
  type TripSummary,
} from '@/features/trips/types';
import { useDeleteBlock, useSaveBlock, useTrip } from '@/features/trips/use-trips';
import { confirmDestructive } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { formatAmountInput } from '@/lib/money';
import { colors, screenPadding, sizes, spacing } from '@/theme';

export default function BlockScreen() {
  const { id, blockId } = useLocalSearchParams<{ id: string; blockId?: string }>();
  const { data: trip } = useTrip(id);
  if (!trip) return <View style={styles.screen} />;
  const block = trip.blocks.find((candidate) => candidate.id === blockId);
  return <BlockForm key={block?.id ?? 'new'} trip={trip} block={block} />;
}

type Errors = Partial<Record<'name' | 'amount' | 'form', string>>;

function BlockForm({ trip, block }: { trip: TripSummary; block?: BudgetBlock }) {
  const { t, i18n } = useTranslation();
  const saveBlock = useSaveBlock(trip.id);
  const deleteBlock = useDeleteBlock();

  const [category, setCategory] = useState<BudgetCategory>(block?.category ?? 'lodging');
  const [name, setName] = useState(block?.name ?? '');
  const [nameTouched, setNameTouched] = useState(Boolean(block));
  const [amount, setAmount] = useState(
    block ? formatAmountInput(block.amountMinor, trip.currency, i18n.language) : '',
  );
  const [errors, setErrors] = useState<Errors>({});

  const effectiveName = nameTouched ? name : t(`blocks.categories.${category}`);
  const translate = (key: string | undefined) =>
    key ? t(key as 'blocks.errors.amountInvalid') : undefined;

  const submit = async () => {
    const parsed = blockFormSchema(trip.currency).safeParse({
      name: effectiveName,
      category,
      amount,
    });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    try {
      await saveBlock.mutateAsync({
        id: block?.id,
        values: parsed.data,
        position: block?.position ?? trip.blocks.length,
      });
      haptics.success();
      goBack(tripHref(trip.id));
    } catch (error) {
      setErrors({ form: error instanceof TripError ? error.key : 'trips.errors.generic' });
    }
  };

  const remove = async () => {
    if (!block) return;
    const confirmed = await confirmDestructive({
      title: t('blocks.deleteTitle', { name: block.name }),
      message: t('blocks.deleteBody'),
      confirmLabel: t('blocks.deleteConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (!confirmed) return;
    try {
      await deleteBlock.mutateAsync(block.id);
      goBack(tripHref(trip.id));
    } catch (error) {
      setErrors({ form: error instanceof TripError ? error.key : 'trips.errors.generic' });
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <ScreenHeader
        title={t(block ? 'blocks.editTitle' : 'blocks.newTitle')}
        dismiss="close"
        dismissLabel={t('common.close')}
        onDismiss={() => goBack(tripHref(trip.id))}
      />

      <View style={styles.section}>
        <Text variant="captionStrong" color={colors.textSecondary}>
          {t('blocks.category')}
        </Text>
        <ChoiceChips
          accessibilityLabel={t('blocks.category')}
          value={category}
          onChange={setCategory}
          options={BUDGET_CATEGORIES.map((key) => ({
            value: key,
            label: t(`blocks.categories.${key}`),
            icon: CATEGORY_ICONS[key],
          }))}
        />
      </View>

      <TextField
        label={t('blocks.name')}
        icon={Tag}
        value={effectiveName}
        onChangeText={(text) => {
          setName(text);
          setNameTouched(true);
        }}
        maxLength={40}
        error={translate(errors.name)}
      />

      <TextField
        label={t('blocks.amount', { currency: trip.currency })}
        icon={Wallet}
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        placeholder="0"
        autoFocus={!block}
        returnKeyType="done"
        onSubmitEditing={() => void submit()}
        error={translate(errors.amount)}
      />

      {errors.form ? (
        <Text variant="body" color={colors.danger} accessibilityLiveRegion="polite">
          {translate(errors.form)}
        </Text>
      ) : null}

      <Button
        label={t('blocks.save')}
        size="lg"
        onPress={() => void submit()}
        loading={saveBlock.isPending}
      />

      {block ? (
        <PressableScale
          accessibilityRole="button"
          onPress={() => void remove()}
          style={styles.delete}
        >
          <Trash2 size={sizes.icon.md} color={colors.danger} strokeWidth={sizes.iconStroke} />
          <Text variant="label" color={colors.danger}>
            {t('blocks.delete')}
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
    gap: spacing.xl,
  },
  section: { gap: spacing.sm },
  delete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: sizes.touchTarget,
  },
});
