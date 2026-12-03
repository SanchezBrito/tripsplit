import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ListGroup } from '@/components/list-group';
import { PressableScale } from '@/components/pressable-scale';
import { ProgressBar } from '@/components/progress-bar';
import { Text } from '@/components/text';
import { ItinerarySection } from '@/features/itinerary/itinerary-section';
import { CATEGORY_ICONS } from '@/features/trips/category-icons';
import type { BudgetBlock, TripSummary } from '@/features/trips/types';
import { formatMoney } from '@/lib/money';
import { colors, radius, sizes, spacing } from '@/theme';

/** "Plan" tab: the day-by-day plan and the budget blocks. */
export function PlanTab({ trip }: { trip: TripSummary }) {
  return (
    <>
      <ItinerarySection trip={trip} />
      <BlocksSection trip={trip} />
    </>
  );
}

function BlocksSection({ trip }: { trip: TripSummary }) {
  const { t } = useTranslation();
  const openBlock = (block?: BudgetBlock) =>
    router.push({
      pathname: '/trips/[id]/block',
      params: block ? { id: trip.id, blockId: block.id } : { id: trip.id },
    });

  return (
    <ListGroup
      title={t('trip.blocks')}
      footer={trip.blocks.length === 0 ? t('trip.blocksEmpty') : undefined}
    >
      {trip.blocks.map((block) => (
        <BlockRow key={block.id} block={block} trip={trip} onPress={() => openBlock(block)} />
      ))}
      <PressableScale accessibilityRole="button" onPress={() => openBlock()} style={styles.row}>
        <View style={[styles.iconCircle, styles.addCircle]}>
          <Plus size={sizes.icon.sm} color={colors.onAccent} strokeWidth={2.5} />
        </View>
        <Text variant="bodyStrong" color={colors.accentText}>
          {t('trip.addBlock')}
        </Text>
      </PressableScale>
    </ListGroup>
  );
}

function BlockRow({
  block,
  trip,
  onPress,
}: {
  block: BudgetBlock;
  trip: TripSummary;
  onPress: () => void;
}) {
  const { t, i18n } = useTranslation();
  const Icon = CATEGORY_ICONS[block.category];
  const percent =
    trip.budgetMinor > 0 ? Math.round((block.amountMinor / trip.budgetMinor) * 100) : 0;
  const amount = formatMoney(block.amountMinor, trip.currency, i18n.language, { compact: true });

  return (
    <PressableScale
      haptic={false}
      accessibilityRole="button"
      accessibilityLabel={`${block.name}, ${amount}`}
      onPress={onPress}
      style={styles.row}
    >
      <View style={styles.iconCircle}>
        <Icon size={sizes.icon.sm} color={colors.accentText} strokeWidth={sizes.iconStroke} />
      </View>
      <View style={styles.flex}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {block.name}
        </Text>
        <Text variant="caption">
          {t(`blocks.categories.${block.category}`)} · {t('trip.shareOfBudget', { percent })}
        </Text>
        {block.amountMinor > 0 ? (
          <View style={styles.blockProgress}>
            <ProgressBar
              progress={block.spentMinor / block.amountMinor}
              accessibilityLabel={block.name}
            />
          </View>
        ) : null}
      </View>
      <View style={styles.amounts}>
        <Text variant="bodyStrong">{amount}</Text>
        {block.spentMinor > 0 ? (
          <Text
            variant="caption"
            color={block.spentMinor > block.amountMinor ? colors.danger : colors.textSecondary}
          >
            {t('trip.spentShort', {
              spent: formatMoney(block.spentMinor, trip.currency, i18n.language, { compact: true }),
            })}
          </Text>
        ) : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  amounts: { alignItems: 'flex-end' },
  blockProgress: { marginTop: spacing.xs },
  memberActions: { flexDirection: 'row', gap: spacing.xs },
  addIcon: {
    width: sizes.avatar.sm,
    height: sizes.avatar.sm,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.accentText,
  },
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
  addCircle: { backgroundColor: colors.accent },
  tag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.route,
  },
  leave: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: sizes.touchTarget,
  },
});
