import { router } from 'expo-router';
import { ChevronRight, MessageCircle, Plus, ScanLine, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AnimatedNumber } from '@/components/animated-number';
import { Flag } from '@/components/flag';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { useAuth } from '@/features/auth/auth-provider';
import { badgeLabel, useUnreadCount } from '@/features/chat/unread';
import { useExpenses } from '@/features/expenses/use-expenses';
import { today } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import { colors, radius, shadows, sizes, spacing } from '@/theme';

import { mockMe } from './mock-trips';
import { myPosition, spentOnDay, transfersFor, tripPhase } from './trip-status';
import type { TripSummary } from './types';

/**
 * The trip happening now (or the next one) on the home screen: where you are in it,
 * what you spent today, where you stand with the group, and one tap to the usual things.
 */
export function FeaturedTrip({ trip, onOpen }: { trip: TripSummary; onOpen: () => void }) {
  const { t, i18n } = useTranslation();
  const { session, isDemoMode } = useAuth();
  const me = isDemoMode ? mockMe.id : session?.user.id;
  const { data: expenses = [] } = useExpenses(trip.id);
  const { data: unread = 0 } = useUnreadCount(trip.id);
  const day = today();
  const phase = tripPhase(trip, day);
  const money = (minor: number) => formatMoney(minor, trip.currency, i18n.language);
  const { iOwe, owedToMe } = myPosition(transfersFor(expenses), me);
  const owe = iOwe.reduce((sum, transfer) => sum + transfer.amount, 0);
  const go = (pathname: '/trips/[id]/expense' | '/trips/[id]/scan' | '/trips/[id]/chat') =>
    router.push({ pathname, params: { id: trip.id } });

  return (
    <View style={styles.card}>
      <PressableScale
        haptic={false}
        accessibilityRole="button"
        accessibilityHint={t('home.featured.openHint')}
        onPress={onOpen}
        style={styles.header}
      >
        <Flag code={trip.countryCode} size={sizes.flag} />
        <View style={styles.flex}>
          <Text variant="captionStrong" color={colors.accentText}>
            {phase.kind === 'ongoing'
              ? t('trip.phase.day', { day: phase.day, total: phase.totalDays })
              : phase.kind === 'upcoming'
                ? t('trip.phase.daysLeft', { count: phase.daysLeft })
                : t('home.featured.next')}
          </Text>
          <Text variant="headline" numberOfLines={1}>
            {trip.name}
          </Text>
        </View>
        <ChevronRight
          size={sizes.icon.md}
          color={colors.textSecondary}
          strokeWidth={sizes.iconStroke}
        />
      </PressableScale>

      <View style={styles.stats}>
        {phase.kind === 'ongoing' ? (
          <Stat label={t('home.featured.today')}>
            <AnimatedNumber variant="title" value={spentOnDay(expenses, day)} format={money} />
          </Stat>
        ) : (
          <Stat label={t('trip.spent')}>
            <AnimatedNumber variant="title" value={trip.spentMinor} format={money} />
          </Stat>
        )}
        <Stat label={t('trip.overview.yourBalance')}>
          {owe > 0 ? (
            <AnimatedNumber
              variant="title"
              color={colors.danger}
              value={owe}
              format={(value) => t('home.featured.youOwe', { amount: money(value) })}
            />
          ) : owedToMe > 0 ? (
            <AnimatedNumber
              variant="title"
              color={colors.route}
              value={owedToMe}
              format={(value) => t('home.featured.owedToYou', { amount: money(value) })}
            />
          ) : (
            <Text variant="title" color={colors.route}>
              {t('home.featured.even')}
            </Text>
          )}
        </Stat>
      </View>

      <View style={styles.actions}>
        <Action
          icon={Plus}
          label={t('trip.fab.label')}
          accessibilityLabel={t('expenses.add')}
          primary
          onPress={() => go('/trips/[id]/expense')}
        />
        <Action
          icon={ScanLine}
          label={t('home.featured.scan')}
          accessibilityLabel={t('receipts.scan')}
          onPress={() => go('/trips/[id]/scan')}
        />
        <Action
          icon={MessageCircle}
          label={t('home.featured.chat')}
          accessibilityLabel={
            unread > 0
              ? `${t('home.featured.chat')}, ${t('chat.unread', { count: unread })}`
              : t('home.featured.chat')
          }
          badge={unread > 0 ? badgeLabel(unread) : undefined}
          onPress={() => go('/trips/[id]/chat')}
        />
      </View>
    </View>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.stat}>
      <Text variant="caption">{label}</Text>
      {children}
    </View>
  );
}

function Action({
  icon: Icon,
  label,
  accessibilityLabel,
  primary = false,
  badge,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  accessibilityLabel: string;
  primary?: boolean;
  badge?: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={[styles.action, primary ? styles.primary : styles.secondary]}
    >
      <Icon
        size={sizes.icon.md}
        color={primary ? colors.onAccent : colors.textPrimary}
        strokeWidth={primary ? 2.4 : sizes.iconStroke}
      />
      <Text variant="captionStrong" color={primary ? colors.onAccent : colors.textPrimary}>
        {label}
      </Text>
      {badge ? (
        <View style={styles.badge}>
          <Text variant="captionStrong" color={colors.onAccent}>
            {badge}
          </Text>
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stats: { flexDirection: 'row', gap: spacing.lg },
  stat: { flex: 1, gap: 2 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: sizes.row + spacing.sm,
    borderRadius: radius.md,
    borderCurve: 'continuous',
  },
  primary: { backgroundColor: colors.accent, boxShadow: shadows.glow },
  secondary: {
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  badge: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.sm,
    minWidth: sizes.icon.md,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.full,
    alignItems: 'center',
    backgroundColor: colors.accent,
  },
});
