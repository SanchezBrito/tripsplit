import { router } from 'expo-router';
import { ChevronDown, History, RotateCcw, Share2, X } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { DestinationBackdrop } from '@/components/destination-backdrop';
import { EmptyState } from '@/components/empty-state';
import { Flag } from '@/components/flag';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { useAuth } from '@/features/auth/auth-provider';
import { useTripPhoto } from '@/features/trips/cover-photo';
import { mockMe } from '@/features/trips/mock-trips';
import type { TripSummary } from '@/features/trips/types';
import { useSetTripCompleted, useTrips } from '@/features/trips/use-trips';
import { confirmAction } from '@/lib/confirm';
import { formatDateRange } from '@/lib/date';
import { haptics } from '@/lib/haptics';
import { formatMoney } from '@/lib/money';
import { colors, onPhoto, palette, radius, screenPadding, sizes, spacing } from '@/theme';

import { completedTrips, historyStats, tripRecap, type HistoryStats } from './recap';
import { SharePreview } from './share-preview';

/**
 * The travel history as a "wrapped": one full-screen slide per completed trip
 * (where, when, with whom, how much), between an intro and a final summary.
 * Scrolling snaps slide by slide; each slide's content glides in as it arrives.
 */
export function HistoryScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { session, isDemoMode } = useAuth();
  const myId = isDemoMode ? mockMe.id : (session?.user.id ?? '');
  const { data: trips = [] } = useTrips();
  const [height, setHeight] = useState(0);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });

  // Oldest first: the story is told in the order it happened.
  const history = completedTrips(trips).reverse();
  const stats = historyStats(history, myId);

  const close = (
    <View style={[styles.close, { top: insets.top + spacing.sm }]}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={t('common.close')}
        onPress={() => router.back()}
        style={styles.closeButton}
      >
        <X size={sizes.icon.md} color={onPhoto.text} strokeWidth={sizes.iconStroke} />
      </PressableScale>
    </View>
  );

  if (history.length === 0) {
    return (
      <View style={[styles.screen, styles.empty, { paddingTop: insets.top + spacing.xxl }]}>
        <EmptyState
          icon={History}
          title={t('history.emptyTitle')}
          body={t('history.emptyBody')}
          action={<Button label={t('history.back')} variant="glass" onPress={router.back} />}
        />
      </View>
    );
  }

  const onLayout = (event: LayoutChangeEvent) => setHeight(event.nativeEvent.layout.height);
  const page = { height, paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom };

  return (
    <View style={styles.screen} onLayout={onLayout}>
      {height > 0 ? (
        <Animated.ScrollView
          pagingEnabled
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          bounces={false}
          overScrollMode="never"
        >
          <View style={[styles.slide, page, styles.intro]}>
            <Reveal index={0} height={height} scrollY={scrollY} style={styles.slideBody}>
              <IntroSlide stats={stats} />
            </Reveal>
            <Hint />
          </View>

          {history.map((trip, index) => (
            <TripSlide
              key={trip.id}
              trip={trip}
              index={index + 1}
              total={history.length}
              myId={myId}
              page={page}
              scrollY={scrollY}
            />
          ))}

          <View style={[styles.slide, page, styles.outro]}>
            <Reveal
              index={history.length + 1}
              height={height}
              scrollY={scrollY}
              style={styles.slideBody}
            >
              <SummarySlide stats={stats} />
            </Reveal>
          </View>
        </Animated.ScrollView>
      ) : null}
      {close}
    </View>
  );
}

/** Content that fades and rises into place as its slide scrolls in. */
function Reveal({
  index,
  height,
  scrollY,
  style,
  children,
}: {
  index: number;
  height: number;
  scrollY: SharedValue<number>;
  style?: object;
  children: React.ReactNode;
}) {
  const animated = useAnimatedStyle(() => {
    const progress = (scrollY.get() - index * height) / height;
    return {
      opacity: interpolate(progress, [-0.6, 0, 0.6], [0, 1, 0], Extrapolation.CLAMP),
      transform: [
        {
          translateY: interpolate(progress, [-1, 0, 1], [height * 0.25, 0, -height * 0.15]),
        },
      ],
    };
  });
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

function Hint() {
  const { t } = useTranslation();
  return (
    <View style={styles.hint} accessible accessibilityLabel={t('history.scrollHint')}>
      <Text variant="caption" color={onPhoto.textSoft}>
        {t('history.scrollHint')}
      </Text>
      <ChevronDown size={sizes.icon.md} color={onPhoto.textSoft} strokeWidth={sizes.iconStroke} />
    </View>
  );
}

function BigStat({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <View style={styles.bigStat}>
      <Text variant="hero" color={color}>
        {value}
      </Text>
      <Text variant="bodyStrong" color={onPhoto.text}>
        {label}
      </Text>
    </View>
  );
}

function IntroSlide({ stats }: { stats: HistoryStats }) {
  const { t } = useTranslation();
  const years =
    stats.firstYear === stats.lastYear
      ? String(stats.firstYear)
      : `${stats.firstYear}–${stats.lastYear}`;
  return (
    <>
      <View style={styles.titleBlock}>
        <Text variant="captionStrong" color={palette.cityLight}>
          {years}
        </Text>
        <Text variant="display" color={onPhoto.text} accessibilityRole="header">
          {t('history.introTitle')}
        </Text>
      </View>
      <BigStat
        value={String(stats.trips)}
        label={t('history.tripsCount', { count: stats.trips })}
        color={palette.cityLight}
      />
      <BigStat
        value={String(stats.countries.length)}
        label={t('history.countriesCount', { count: stats.countries.length })}
        color={palette.aurora}
      />
      <BigStat
        value={String(stats.days)}
        label={t('history.daysCount', { count: stats.days })}
        color={palette.sky}
      />
    </>
  );
}

function TripSlide({
  trip,
  index,
  total,
  myId,
  page,
  scrollY,
}: {
  trip: TripSummary;
  index: number;
  total: number;
  myId: string;
  page: { height: number; paddingTop: number; paddingBottom: number };
  scrollY: SharedValue<number>;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const recap = tripRecap(trip, myId);
  const { photo } = useTripPhoto(trip);
  const setCompleted = useSetTripCompleted();
  const money = (minor: number) => formatMoney(minor, trip.currency, locale);
  const names = recap.companions.map((person) => person.name.split(' ')[0]).join(', ');

  const reopen = async () => {
    const confirmed = await confirmAction({
      title: t('history.reopenTitle', { name: trip.name }),
      message: t('history.reopenBody'),
      confirmLabel: t('history.reopen'),
      cancelLabel: t('common.cancel'),
    });
    if (confirmed) {
      setCompleted.mutate(
        { id: trip.id, completed: false },
        { onSuccess: () => haptics.success() },
      );
    }
  };

  return (
    <View style={[styles.slide, page]}>
      <DestinationBackdrop photo={photo} cover={trip.cover} shade={0.95} />
      <Reveal index={index} height={page.height} scrollY={scrollY} style={styles.slideBody}>
        <Text variant="captionStrong" color={onPhoto.textSoft}>
          {t('history.tripOf', { index, total })}
        </Text>

        {/* Where */}
        <View style={styles.where}>
          <Flag code={trip.countryCode} size={sizes.flagLarge} />
          <Text variant="hero" color={onPhoto.text} numberOfLines={2} adjustsFontSizeToFit>
            {trip.destinationName}
          </Text>
          <Text variant="headline" color={onPhoto.text}>
            {trip.name}
          </Text>
        </View>

        {/* When */}
        <Fact
          label={t('history.when')}
          value={formatDateRange(trip.startDate, trip.endDate, locale)}
          detail={t('history.daysCount', { count: recap.days })}
        />

        {/* With whom */}
        <View style={styles.fact}>
          <Text variant="captionStrong" color={palette.aurora}>
            {t('history.withWhom')}
          </Text>
          {recap.companions.length > 0 ? (
            <View style={styles.people}>
              {recap.companions.slice(0, 6).map((person) => (
                <Avatar key={person.id} person={person} size="sm" />
              ))}
              <Text variant="bodyStrong" color={onPhoto.text} style={styles.flex} numberOfLines={2}>
                {names}
              </Text>
            </View>
          ) : (
            <Text variant="bodyStrong" color={onPhoto.text}>
              {t('history.solo')}
            </Text>
          )}
        </View>

        {/* How much */}
        <View style={styles.fact}>
          <Text variant="captionStrong" color={palette.cityLight}>
            {t('history.howMuch')}
          </Text>
          <Text variant="display" color={palette.cityLight}>
            {money(recap.spentMinor)}
          </Text>
          <Text variant="body" color={onPhoto.text}>
            {t('history.perPersonDay', {
              person: money(recap.perPersonMinor),
              day: money(recap.perDayMinor),
            })}
          </Text>
          {recap.topCategory ? (
            <Text variant="caption" color={onPhoto.textSoft}>
              {t('history.topCategory', {
                category: t(`blocks.categories.${recap.topCategory.category}`),
                amount: money(recap.topCategory.spentMinor),
              })}
            </Text>
          ) : null}
        </View>

        <View style={styles.tripActions}>
          <Button
            label={t('history.openTrip')}
            variant="glass"
            onPress={() => router.push({ pathname: '/trips/[id]', params: { id: trip.id } })}
            style={styles.flex}
          />
          {trip.myRole === 'owner' ? (
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={t('history.reopen')}
              onPress={() => void reopen()}
              style={styles.roundButton}
            >
              <RotateCcw size={sizes.icon.md} color={onPhoto.text} strokeWidth={sizes.iconStroke} />
            </PressableScale>
          ) : null}
        </View>
      </Reveal>
    </View>
  );
}

function Fact({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <View style={styles.fact}>
      <Text variant="captionStrong" color={palette.sky}>
        {label}
      </Text>
      <Text variant="title" color={onPhoto.text}>
        {value}
      </Text>
      {detail ? (
        <Text variant="body" color={onPhoto.textSoft}>
          {detail}
        </Text>
      ) : null}
    </View>
  );
}

function SummarySlide({ stats }: { stats: HistoryStats }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const totals = stats.spentByCurrency
    .filter((entry) => entry.minor > 0)
    .map((entry) => formatMoney(entry.minor, entry.currency, locale));

  const [previewOpen, setPreviewOpen] = useState(false);

  // Text version for WhatsApp (*bold*), used where an image can't be shared (web).
  const shareText = [
    `✈️ *${t('history.shareTitle')}*`,
    t('history.shareCounts', {
      trips: t('history.card.trips', { count: stats.trips }),
      countries: t('history.card.countries', { count: stats.countries.length }),
      days: t('history.card.days', { count: stats.days }),
    }),
    totals.length > 0 ? `💸 ${t('history.totalSpent')}: *${totals.join(' + ')}*` : '',
    stats.topCompanion
      ? `👯 ${t('history.topCompanionShare', { name: stats.topCompanion.person.name })}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <>
      <Text variant="display" color={onPhoto.text} accessibilityRole="header">
        {t('history.summaryTitle')}
      </Text>

      <View style={styles.flags}>
        {stats.countries.map((code) => (
          <Flag key={code} code={code} size={sizes.flagLarge} />
        ))}
      </View>

      {totals.length > 0 ? (
        <View style={styles.fact}>
          <Text variant="captionStrong" color={palette.cityLight}>
            {t('history.totalSpent')}
          </Text>
          {totals.map((total) => (
            <Text key={total} variant="display" color={palette.cityLight}>
              {total}
            </Text>
          ))}
        </View>
      ) : null}

      {stats.topCompanion ? (
        <View style={styles.fact}>
          <Text variant="captionStrong" color={palette.aurora}>
            {t('history.topCompanion')}
          </Text>
          <View style={styles.people}>
            <Avatar person={stats.topCompanion.person} size="md" />
            <View style={styles.flex}>
              <Text variant="title" color={onPhoto.text}>
                {stats.topCompanion.person.name}
              </Text>
              <Text variant="body" color={onPhoto.textSoft}>
                {t('history.tripsTogether', { count: stats.topCompanion.trips })}
              </Text>
            </View>
          </View>
        </View>
      ) : null}

      {stats.longestTrip ? (
        <Fact
          label={t('history.longest')}
          value={stats.longestTrip.trip.destinationName}
          detail={t('history.daysCount', { count: stats.longestTrip.days })}
        />
      ) : null}

      <Button label={t('history.share')} icon={Share2} onPress={() => setPreviewOpen(true)} />
      <SharePreview
        stats={stats}
        visible={previewOpen}
        onClose={() => setPreviewOpen(false)}
        fallbackText={shareText}
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: palette.night },
  empty: { paddingHorizontal: screenPadding, backgroundColor: colors.background },
  slide: {
    width: '100%',
    overflow: 'hidden',
    paddingHorizontal: screenPadding,
    justifyContent: 'center',
  },
  slideBody: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.xl,
  },
  intro: { backgroundColor: palette.night },
  outro: { backgroundColor: palette.cabin },
  titleBlock: { gap: spacing.xs },
  bigStat: { gap: 0 },
  where: { gap: spacing.xs, alignItems: 'flex-start' },
  fact: { gap: spacing.xs },
  people: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  flags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tripActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  roundButton: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: onPhoto.chip,
  },
  hint: {
    position: 'absolute',
    bottom: spacing.xl,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  close: { position: 'absolute', right: screenPadding },
  closeButton: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: onPhoto.chip,
  },
});
