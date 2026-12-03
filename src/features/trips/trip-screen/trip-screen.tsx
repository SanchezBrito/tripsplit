import { router, useLocalSearchParams } from 'expo-router';
import { Camera, ChevronLeft, CircleHelp, Pencil, Share2 } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { DestinationBackdrop } from '@/components/destination-backdrop';
import { EdgeFade } from '@/components/edge-fade';
import { Flag } from '@/components/flag';
import { IconButton } from '@/components/icon-button';
import { PressableScale } from '@/components/pressable-scale';
import { Skeleton, SkeletonBox } from '@/components/skeleton';
import { Text } from '@/components/text';
import type { DestinationPhoto } from '@/features/destinations/photo';
import { AccountsTab, ExpensesTab } from '@/features/expenses/trip-expenses';
import { useExpenses } from '@/features/expenses/use-expenses';
import { TripError } from '@/features/trips/api';
import { useTripPhoto } from '@/features/trips/cover-photo';
import { CoverSheet } from '@/features/trips/cover-sheet';
import { ClaimGuestSheet } from '@/features/trips/guest-sheet';
import { InviteSheet } from '@/features/trips/invite-sheet';
import type { TripSummary } from '@/features/trips/types';
import { useTrip } from '@/features/trips/use-trips';
import { formatDateRange, today } from '@/lib/date';
import { colors, motion, screenPadding, sizes, spacing } from '@/theme';

import { tripPhase } from '../trip-status';
import { useTripTour } from '@/features/tutorial/trip-tour';
import { tutorialSeen } from '@/features/tutorial/tutorial-seen';

import { AddExpenseFab } from './add-expense-fab';
import { GroupTab } from './group-tab';
import { OverviewTab } from './overview-tab';
import { PlanTab } from './plan-tab';
import { isTripTab, TripTabs, type TripTab } from './trip-tabs';

const HERO_HEIGHT = 300;
const MAX_WIDTH = 520;
/** Height of the tab row (one touch target plus breathing room). */
const TABS_HEIGHT = sizes.touchTarget + spacing.md;
/** Scroll distance that counts as a direction change for the floating button. */
const SCROLL_SLOP = 6;

/** The trip: a photo header that shrinks as you scroll, sticky tabs and "+ Expense". */
export function TripScreen() {
  const { t } = useTranslation();
  // "joined" is set by the join screen: if the trip has guests, ask "are you one of them?".
  const params = useLocalSearchParams<{ id: string; joined?: string; tab?: string }>();
  const { data: trip, error, refetch, isPending } = useTrip(params.id);
  const insets = useSafeAreaInsets();

  const back = (
    <View style={[styles.topBar, { top: insets.top + spacing.sm }]} pointerEvents="box-none">
      <IconButton
        icon={ChevronLeft}
        accessibilityLabel={t('trip.back')}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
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
    <LoadedTrip
      trip={trip}
      tab={isTripTab(params.tab) ? params.tab : 'overview'}
      joined={params.joined === '1'}
      back={back}
    />
  );
}

function LoadedTrip({
  trip,
  tab,
  joined,
  back,
}: {
  trip: TripSummary;
  tab: TripTab;
  joined: boolean;
  back: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { photo, isCustom } = useTripPhoto(trip);
  const { data: expenses } = useExpenses(trip.id);
  const [inviteOpen, setInviteOpen] = useState(false);
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const tour = useTripTour({ tab });
  const { tabsRef, fabRef, balanceRef, inviteRef } = tour.refs;

  // Height of the compact bar the header shrinks into (back button + trip name).
  const barHeight = insets.top + sizes.touchTarget + spacing.sm * 2;
  const heroHeight = HERO_HEIGHT + insets.top;

  const y = useSharedValue(0);
  const headerHeight = useSharedValue(0);
  const fabCollapsed = useSharedValue(0);
  const lastY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    const current = event.contentOffset.y;
    y.set(current);
    // Scrolling down folds the floating button to its icon; scrolling up opens it again.
    const delta = current - lastY.get();
    if (Math.abs(delta) > SCROLL_SLOP) {
      const target = delta > 0 && current > SCROLL_SLOP * 10 ? 1 : 0;
      if (fabCollapsed.get() !== target) {
        fabCollapsed.set(withTiming(target, { duration: motion.duration.base }));
      }
      lastY.set(current);
    }
  });

  // Photo: slower than the page (parallax); pulling down past the top zooms it in (iOS).
  const heroStyle = useAnimatedStyle(() => {
    const offset = y.get();
    return {
      transform: [
        { translateY: offset < 0 ? offset : offset * 0.45 },
        { scale: interpolate(offset, [-heroHeight, 0], [2, 1], Extrapolation.CLAMP) },
      ],
    };
  });
  const barStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      y.get(),
      [heroHeight - barHeight - sizes.row, heroHeight - barHeight],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));

  const openTab = (next: TripTab) => {
    // Keep the tabs where they are: if they were stuck at the top, the new tab starts there.
    const pinned = headerHeight.get() - barHeight;
    if (y.get() > pinned) scroll.current?.scrollTo({ y: pinned, animated: false });
    router.setParams({ tab: next === 'overview' ? undefined : next });
  };

  /** "?" next to the trip name: back to the top of Overview and the tour starts again. */
  const replayTour = () => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    router.setParams({ tab: undefined });
    tutorialSeen.reset();
  };

  const pending = expenses?.filter((expense) => expense.pending).length ?? 0;
  const phase = tripPhase(trip, today());

  return (
    <View style={styles.screen}>
      <Animated.ScrollView
        ref={scroll}
        onScroll={onScroll}
        scrollEventThrottle={16}
        bounces={Platform.OS === 'ios'}
        overScrollMode="never"
        contentContainerStyle={{ paddingBottom: insets.bottom + sizes.touchTarget * 3 }}
        // The tab row is a native sticky header: it moves with the scroll itself, never a frame late.
        stickyHeaderIndices={[1]}
      >
        <View onLayout={(event) => headerHeight.set(event.nativeEvent.layout.height)}>
          <View style={[styles.hero, { height: heroHeight }]}>
            <Animated.View style={[StyleSheet.absoluteFill, heroStyle]}>
              <DestinationBackdrop photo={photo} cover={trip.cover} shade={0.35} />
            </Animated.View>
            <EdgeFade height={HERO_HEIGHT * 0.55} />
          </View>

          <View style={[styles.body, styles.titles]}>
            <Flag code={trip.countryCode} size={sizes.flagLarge} />
            <View style={styles.titleRow}>
              <Text variant="display" accessibilityRole="header" style={styles.flex}>
                {trip.name}
              </Text>
              <IconButton
                icon={CircleHelp}
                accessibilityLabel={t('tutorial.again')}
                onPress={replayTour}
              />
              <View ref={inviteRef} collapsable={false}>
                <IconButton
                  icon={Share2}
                  accessibilityLabel={t('trip.inviteTitle')}
                  onPress={() => setInviteOpen(true)}
                />
              </View>
            </View>
            <Text variant="body" color={colors.textSecondary}>
              {trip.destinationName} ·{' '}
              {formatDateRange(trip.startDate, trip.endDate, i18n.language)}
            </Text>
            {!trip.completedAt && phase.kind !== 'past' ? (
              <View style={styles.phase}>
                <Text variant="captionStrong" color={colors.onAccent}>
                  {phase.kind === 'ongoing'
                    ? t('trip.phase.day', { day: phase.day, total: phase.totalDays })
                    : t('trip.phase.daysLeft', { count: phase.daysLeft })}
                </Text>
              </View>
            ) : null}
            {photo && !isCustom ? <PhotoCredit photo={photo} /> : null}
          </View>
        </View>

        {/*
          Sticky tab row. The see-through top padding is the compact bar's height, pulled
          back with a negative margin: the tabs sit where they always were, and once stuck
          they rest just under the compact bar instead of behind it.
        */}
        <View
          pointerEvents="box-none"
          style={{ marginTop: -barHeight, paddingTop: barHeight, marginBottom: spacing.lg }}
        >
          <View ref={tabsRef} collapsable={false} style={[styles.tabs, { height: TABS_HEIGHT }]}>
            <View style={styles.tabsInner}>
              <TripTabs value={tab} onChange={openTab} badges={{ expenses: pending }} />
            </View>
          </View>
        </View>

        <View key={tab} style={[styles.body, styles.content]}>
          {tab === 'overview' ? (
            <OverviewTab trip={trip} onOpenTab={openTab} balanceRef={balanceRef} />
          ) : null}
          {tab === 'expenses' ? <ExpensesTab trip={trip} /> : null}
          {tab === 'accounts' ? <AccountsTab trip={trip} /> : null}
          {tab === 'plan' ? <PlanTab trip={trip} /> : null}
          {tab === 'group' ? <GroupTab trip={trip} onInvite={() => setInviteOpen(true)} /> : null}
        </View>
      </Animated.ScrollView>

      <Animated.View
        pointerEvents="none"
        style={[styles.compactBar, { height: barHeight, paddingTop: insets.top }, barStyle]}
      >
        <Text variant="headline" numberOfLines={1} style={styles.compactTitle}>
          {trip.name}
        </Text>
      </Animated.View>

      {back}

      {tab !== 'group' ? (
        <AddExpenseFab ref={fabRef} tripId={trip.id} collapsed={fabCollapsed} />
      ) : null}

      <ClaimGuestSheet
        guests={trip.members.filter((member) => member.isGuest)}
        visible={joined && trip.members.some((member) => member.isGuest)}
        onClose={() => router.setParams({ joined: undefined })}
      />
      <InviteSheet trip={trip} visible={inviteOpen} onClose={() => setInviteOpen(false)} />
      {tour.element}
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

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  hero: { overflow: 'hidden', backgroundColor: colors.backgroundDeep },
  topActions: { flexDirection: 'row', gap: spacing.sm },
  topBar: {
    position: 'absolute',
    left: screenPadding,
    right: screenPadding,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  compactBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  // Leaves room for the back button and the owner's two buttons.
  compactTitle: {
    textAlign: 'center',
    paddingHorizontal: screenPadding + sizes.touchTarget * 2 + spacing.sm,
  },
  tabs: {
    justifyContent: 'center',
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.glassBorder,
  },
  // The tabs line up with the content below on wide screens (web, tablets).
  tabsInner: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  body: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: screenPadding,
  },
  titles: { marginTop: -spacing.huge, gap: spacing.sm, alignItems: 'flex-start' },
  content: { gap: spacing.xxl },
  section: { gap: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, alignSelf: 'stretch' },
  phase: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: sizes.touchTarget,
    backgroundColor: colors.accent,
  },
  flex: { flex: 1 },
});
