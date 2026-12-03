import { router, useLocalSearchParams } from 'expo-router';
import {
  Camera,
  ChevronLeft,
  Crown,
  LogOut,
  Pencil,
  Plus,
  Share2,
  UserMinus,
  UserPlus,
} from 'lucide-react-native';
import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { DestinationBackdrop } from '@/components/destination-backdrop';
import { EdgeFade } from '@/components/edge-fade';
import { Flag } from '@/components/flag';
import { IconButton } from '@/components/icon-button';
import { ListGroup } from '@/components/list-group';
import { PressableScale } from '@/components/pressable-scale';
import { ProgressBar } from '@/components/progress-bar';
import { Skeleton, SkeletonBox } from '@/components/skeleton';
import { Text } from '@/components/text';
import { useAuth } from '@/features/auth/auth-provider';
import { ChatPreview } from '@/features/chat/chat-preview';
import type { DestinationPhoto } from '@/features/destinations/photo';
import { useTripPhoto } from '@/features/trips/cover-photo';
import { CoverSheet } from '@/features/trips/cover-sheet';
import { ExpensesSection } from '@/features/expenses/trip-expenses';
import { ItinerarySection } from '@/features/itinerary/itinerary-section';
import { BudgetAlerts } from '@/features/budget-alerts/budget-alerts';
import { ConvertedAmount } from '@/features/rates/converted-amount';
import { TripError } from '@/features/trips/api';
import { CATEGORY_ICONS } from '@/features/trips/category-icons';
import { CompletedBanner, CompleteTripButton } from '@/features/history/complete-trip';
import { AddGuestSheet, ClaimGuestSheet, GuestSheet } from '@/features/trips/guest-sheet';
import { InviteSheet } from '@/features/trips/invite-sheet';
import type { BudgetBlock, TripMember, TripSummary } from '@/features/trips/types';
import {
  useLeaveTrip,
  useRemoveMember,
  useTransferOwnership,
  useTrip,
} from '@/features/trips/use-trips';
import { confirmAction, confirmDestructive } from '@/lib/confirm';
import { formatDateRange } from '@/lib/date';
import { haptics } from '@/lib/haptics';
import { formatMoney } from '@/lib/money';
import { colors, motion, radius, screenPadding, sizes, spacing } from '@/theme';

const HERO_HEIGHT = 300;
const MAX_WIDTH = 520;

export default function TripScreen() {
  const { t, i18n } = useTranslation();
  // "joined" is set by the join screen: if the trip has guests, ask "are you one of them?".
  const { id, joined } = useLocalSearchParams<{ id: string; joined?: string }>();
  const { data: trip, error, refetch, isPending } = useTrip(id);
  const insets = useSafeAreaInsets();
  const [inviteOpen, setInviteOpen] = useState(false);
  const { photo, isCustom } = useTripPhoto(trip);

  const back = (
    <View style={[styles.topBar, { top: insets.top + spacing.sm }]}>
      <IconButton
        icon={ChevronLeft}
        accessibilityLabel={t('trip.back')}
        onPress={() => router.back()}
      />
      {trip ? <TopActions trip={trip} /> : null}
    </View>
  );

  if (isPending) {
    return (
      <View style={styles.screen}>
        <View style={[styles.hero, { height: HERO_HEIGHT + insets.top }]} />
        {back}
        <View style={styles.body}>
          <Skeleton>
            <View style={styles.section}>
              <SkeletonBox width="60%" height={sizes.flagLarge} />
              <SkeletonBox width="40%" height={sizes.icon.sm} />
              <SkeletonBox height={sizes.row * 2} />
            </View>
          </Skeleton>
        </View>
      </View>
    );
  }

  if (!trip) {
    const key = error instanceof TripError ? error.key : 'trips.errors.generic';
    return (
      <View
        style={[styles.screen, styles.body, { paddingTop: insets.top + sizes.touchTarget * 2 }]}
      >
        {back}
        <Text variant="body">{t(key)}</Text>
        <Button label={t('home.retry')} variant="glass" onPress={() => void refetch()} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll} bounces={false} overScrollMode="never">
        <View style={[styles.hero, { height: HERO_HEIGHT + insets.top }]}>
          <DestinationBackdrop photo={photo} cover={trip.cover} shade={0.35} />
          <EdgeFade height={HERO_HEIGHT * 0.55} />
        </View>

        <View style={styles.body}>
          <Animated.View entering={FadeInDown.duration(motion.duration.base)} style={styles.titles}>
            <Flag code={trip.countryCode} size={sizes.flagLarge} />
            <View style={styles.titleRow}>
              <Text variant="display" accessibilityRole="header" style={styles.flex}>
                {trip.name}
              </Text>
              <IconButton
                icon={Share2}
                accessibilityLabel={t('trip.inviteTitle')}
                onPress={() => setInviteOpen(true)}
              />
            </View>
            <Text variant="body" color={colors.textSecondary}>
              {trip.destinationName} ·{' '}
              {formatDateRange(trip.startDate, trip.endDate, i18n.language)}
            </Text>
            {photo && !isCustom ? <PhotoCredit photo={photo} /> : null}
          </Animated.View>

          <CompletedBanner trip={trip} />
          <BudgetSummary trip={trip} />
          <BudgetAlerts trip={trip} />
          <ExpensesSection trip={trip} />
          <ChatPreview trip={trip} />
          <ItinerarySection trip={trip} />
          <BlocksSection trip={trip} />
          <PeopleSection trip={trip} />
          <ClaimGuestSheet
            guests={trip.members.filter((member) => member.isGuest)}
            visible={joined === '1' && trip.members.some((member) => member.isGuest)}
            onClose={() => router.setParams({ joined: undefined })}
          />
          <CompleteTripButton trip={trip} />
        </View>
      </ScrollView>
      {back}
      <InviteSheet trip={trip} visible={inviteOpen} onClose={() => setInviteOpen(false)} />
    </View>
  );
}

/** Photos from Wikimedia Commons are free to use with credit to their author and license. */
function PhotoCredit({ photo }: { photo: DestinationPhoto }) {
  const { t } = useTranslation();
  const credit = [photo.author, photo.license].filter(Boolean).join(' · ');
  return (
    <PressableScale
      haptic={false}
      accessibilityRole="link"
      onPress={() => void Linking.openURL(photo.sourceUrl)}
      hitSlop={spacing.sm}
    >
      <Text variant="caption" numberOfLines={1}>
        {t('trip.photoCredit', { credit })}
      </Text>
    </PressableScale>
  );
}

function TopActions({ trip }: { trip: TripSummary }) {
  const { t } = useTranslation();
  const [coverOpen, setCoverOpen] = useState(false);
  if (trip.myRole !== 'owner') return null;
  return (
    <View style={styles.topActions}>
      <IconButton
        icon={Camera}
        accessibilityLabel={t('cover.title')}
        onPress={() => setCoverOpen(true)}
      />
      <IconButton
        icon={Pencil}
        accessibilityLabel={t('trip.edit')}
        onPress={() => router.push({ pathname: '/trips/[id]/edit', params: { id: trip.id } })}
      />
      <CoverSheet
        key={String(coverOpen)}
        trip={trip}
        visible={coverOpen}
        onClose={() => setCoverOpen(false)}
      />
    </View>
  );
}

function BudgetSummary({ trip }: { trip: TripSummary }) {
  const { t, i18n } = useTranslation();
  const money = (minor: number) => formatMoney(minor, trip.currency, i18n.language);
  const hasBudget = trip.budgetMinor > 0;

  return (
    <View style={styles.panel}>
      <Text variant="captionStrong" color={colors.textSecondary}>
        {t('trip.budget')}
      </Text>
      <Text variant="display" color={hasBudget ? colors.textPrimary : colors.textSecondary}>
        {hasBudget ? money(trip.budgetMinor) : t('trip.noBudgetYet')}
      </Text>
      {hasBudget ? <ConvertedAmount minor={trip.budgetMinor} currency={trip.currency} /> : null}
      {hasBudget ? (
        <>
          <ProgressBar
            progress={trip.spentMinor / trip.budgetMinor}
            accessibilityLabel={t('trip.budget')}
          />
          <Text variant="caption">
            {t('trip.spentOf', { spent: money(trip.spentMinor), budget: money(trip.budgetMinor) })}
          </Text>
        </>
      ) : trip.spentMinor > 0 ? (
        <Text variant="caption">{t('trip.spentOnly', { spent: money(trip.spentMinor) })}</Text>
      ) : null}
    </View>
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

function PeopleSection({ trip }: { trip: TripSummary }) {
  const { t } = useTranslation();
  const { session } = useAuth();
  const leaveTrip = useLeaveTrip();
  const remove = useRemoveMember();
  const transfer = useTransferOwnership();
  const [addOpen, setAddOpen] = useState(false);
  const [guest, setGuest] = useState<TripMember | null>(null);

  const makeOwner = async (member: { id: string; name: string }) => {
    const confirmed = await confirmAction({
      title: t('trip.makeOwnerTitle', { name: member.name }),
      message: t('trip.makeOwnerBody'),
      confirmLabel: t('trip.makeOwnerConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (confirmed) {
      transfer.mutate(
        { tripId: trip.id, userId: member.id },
        { onSuccess: () => haptics.success() },
      );
    }
  };

  const removeMember = async (member: { id: string; name: string }) => {
    const confirmed = await confirmDestructive({
      title: t('trip.removeTitle', { name: member.name }),
      message: t('trip.removeBody'),
      confirmLabel: t('trip.removeConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (confirmed) remove.mutate({ tripId: trip.id, userId: member.id });
  };

  const leave = async () => {
    const confirmed = await confirmDestructive({
      title: t('trip.leaveTitle', { name: trip.name }),
      message: t('trip.leaveBody'),
      confirmLabel: t('trip.leaveConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (!confirmed) return;
    await leaveTrip.mutateAsync(trip.id);
    router.dismissTo('/');
  };

  return (
    <>
      <ListGroup title={t('trip.members')}>
        {trip.members.map((member) => {
          const isMe = member.id === session?.user.id;
          return (
            <View key={member.id} style={styles.row}>
              <Avatar person={member} size="sm" />
              <View style={styles.flex}>
                <Text variant="bodyStrong" numberOfLines={1}>
                  {isMe ? `${member.name} (${t('trip.you')})` : member.name}
                </Text>
                {member.isGuest ? <Text variant="caption">{t('guests.noAccount')}</Text> : null}
              </View>
              {member.isGuest ? (
                <IconButton
                  icon={Pencil}
                  accessibilityLabel={t('guests.edit', { name: member.name })}
                  onPress={() => setGuest(member)}
                />
              ) : member.role === 'owner' ? (
                <View style={styles.tag}>
                  <Text variant="captionStrong" color={colors.route}>
                    {t('trip.owner')}
                  </Text>
                </View>
              ) : trip.myRole === 'owner' ? (
                <View style={styles.memberActions}>
                  <IconButton
                    icon={Crown}
                    accessibilityLabel={t('trip.makeOwner', { name: member.name })}
                    onPress={() => void makeOwner(member)}
                  />
                  <IconButton
                    icon={UserMinus}
                    accessibilityLabel={t('trip.removeMember', { name: member.name })}
                    onPress={() => void removeMember(member)}
                  />
                </View>
              ) : null}
            </View>
          );
        })}
        <PressableScale
          accessibilityRole="button"
          onPress={() => setAddOpen(true)}
          style={styles.row}
        >
          <View style={styles.addIcon}>
            <UserPlus
              size={sizes.icon.md}
              color={colors.accentText}
              strokeWidth={sizes.iconStroke}
            />
          </View>
          <View style={styles.flex}>
            <Text variant="bodyStrong" color={colors.accentText}>
              {t('guests.addRow')}
            </Text>
            <Text variant="caption">{t('guests.addRowHint')}</Text>
          </View>
        </PressableScale>
      </ListGroup>

      <AddGuestSheet
        key={`add-${String(addOpen)}`}
        trip={trip}
        visible={addOpen}
        onClose={() => setAddOpen(false)}
      />
      {guest ? (
        <GuestSheet
          key={guest.id}
          trip={trip}
          guest={guest}
          visible
          onClose={() => setGuest(null)}
        />
      ) : null}

      {trip.myRole === 'member' ? (
        <PressableScale
          accessibilityRole="button"
          onPress={() => void leave()}
          style={styles.leave}
        >
          <LogOut size={sizes.icon.md} color={colors.danger} strokeWidth={sizes.iconStroke} />
          <Text variant="label" color={colors.danger}>
            {t('trip.leave')}
          </Text>
        </PressableScale>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: spacing.huge },
  hero: { overflow: 'hidden', backgroundColor: colors.backgroundDeep },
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
  topActions: { flexDirection: 'row', gap: spacing.sm },
  topBar: {
    position: 'absolute',
    left: screenPadding,
    right: screenPadding,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  body: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    marginTop: -spacing.huge,
    paddingHorizontal: screenPadding,
    gap: spacing.xxl,
  },
  section: { gap: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, alignSelf: 'stretch' },
  titles: { gap: spacing.sm, alignItems: 'flex-start' },
  panel: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
  },
  flex: { flex: 1 },
  amounts: { alignItems: 'flex-end' },
  blockProgress: { marginTop: spacing.xs },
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
