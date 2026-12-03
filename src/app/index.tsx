import { router, useFocusEffect } from 'expo-router';
import { ChevronRight, History, Plane } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { HomeHeader } from '@/components/home-header';
import { Skeleton, TripCardSkeleton } from '@/components/skeleton';
import { Text } from '@/components/text';
import { useAuth } from '@/features/auth/auth-provider';
import { Globe } from '@/features/globe/globe';
import { useProfile } from '@/features/profile/use-profile';
import {
  PreferenceSheets,
  useCurrentPreferences,
  type PreferenceSheet,
} from '@/features/settings/preference-sheets';
import { mockMe } from '@/features/trips/mock-trips';
import type { Person, TripSummary } from '@/features/trips/types';
import { TripError } from '@/features/trips/api';
import { TripCarousel } from '@/features/trips/trip-carousel';
import { activeTrips } from '@/features/history/recap';
import { PressableScale } from '@/components/pressable-scale';
import { useDeleteTrip, useLeaveTrip, useTrips } from '@/features/trips/use-trips';
import { confirmDestructive, showMessage } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { colors, motion, radius, screenPadding, sizes, spacing } from '@/theme';

/** Wait for the push animation to finish before resetting the (now hidden) globe. */
const RESET_AFTER_OPEN_MS = 600;

/** Content column width; the globe never grows past it. */
const MAX_CONTENT_WIDTH = 520;

export default function HomeScreen() {
  const { t } = useTranslation();
  const { isDemoMode, session } = useAuth();
  const { data: profile } = useProfile();
  const { data: allTrips, isPending, isError, refetch } = useTrips();
  // Completed trips live in the history, not here.
  const trips = allTrips ? activeTrips(allTrips) : undefined;
  const pastTrips = allTrips ? allTrips.length - (trips?.length ?? 0) : 0;
  const { width } = useWindowDimensions();
  const [focus, setFocus] = useState<{ lat: number; lng: number } | null>(null);
  const preferences = useCurrentPreferences();
  const [sheet, setSheet] = useState<PreferenceSheet>(null);
  // The globe stops drawing while another screen covers the home.
  const [visible, setVisible] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setVisible(true);
      return () => setVisible(false);
    }, []),
  );

  const me: Person = isDemoMode
    ? mockMe
    : { id: session?.user.id ?? 'me', name: profile?.display_name ?? '' };
  const contentWidth = Math.min(width, MAX_CONTENT_WIDTH) - screenPadding * 2;
  const globeSize = contentWidth;

  const createTrip = () => router.push('/trips/new');
  const joinTrip = () => router.push('/join');

  const deleteTrip = useDeleteTrip();
  const leaveTrip = useLeaveTrip();

  /** Long press on a card: the organiser can delete the trip, anyone else can leave it. */
  const removeTrip = async (trip: TripSummary) => {
    haptics.press();
    const isOwner = trip.myRole === 'owner';
    const confirmed = await confirmDestructive({
      title: t(isOwner ? 'trips.deleteTitle' : 'trip.leaveTitle', { name: trip.name }),
      message: t(isOwner ? 'trips.deleteBody' : 'trip.leaveBody'),
      confirmLabel: t(isOwner ? 'trips.deleteConfirm' : 'trip.leaveConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (!confirmed) return;
    try {
      await (isOwner ? deleteTrip : leaveTrip).mutateAsync(trip.id);
      haptics.success();
    } catch (error) {
      const key = error instanceof TripError ? error.key : 'trips.errors.generic';
      showMessage(trip.name, t(key));
    }
  };

  /**
   * Opens the trip. Once the trip screen covers the home, the selection is cleared and the
   * globe goes back to its starting view, so coming back starts from zero.
   */
  const openTrip = (trip: TripSummary) => {
    router.push({ pathname: '/trips/[id]', params: { id: trip.id } });
    setTimeout(() => setFocus(null), RESET_AFTER_OPEN_MS);
  };

  const hasTrips = Boolean(trips && trips.length > 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        // No rubber-band past the top or bottom: the screen ends where the content ends.
        bounces={false}
        overScrollMode="never"
      >
        {/* Header band: plain in templates A and C, sea green in B. */}
        <View style={styles.hero}>
          <HomeHeader
            me={me}
            languageFlag={preferences.languageFlag}
            languageName={preferences.languageName}
            currencySymbol={preferences.currencySymbol}
            currencyCode={preferences.currency}
            onLanguagePress={() => setSheet('language')}
            onCurrencyPress={() => setSheet('currency')}
            onAccountPress={() => router.push('/settings')}
            onJoinPress={joinTrip}
            onCreateTripPress={createTrip}
          />

          <View style={styles.titleBlock}>
            <Text variant="display" accessibilityRole="header" color={colors.onHero}>
              {t('home.title')}
            </Text>
            {trips && hasTrips ? (
              <Text variant="caption" color={colors.onHeroSoft}>
                {t('home.destinations', { count: trips.length })}
              </Text>
            ) : null}
            {isDemoMode ? (
              <View style={styles.demoPill}>
                <Text variant="captionStrong" color={colors.onHero}>
                  {t('home.demoMode')}
                </Text>
              </View>
            ) : null}
          </View>

          {trips && hasTrips ? (
            <View style={styles.globeSlot}>
              <Globe
                points={trips.map((trip) => ({ id: trip.id, lat: trip.lat, lng: trip.lng }))}
                focus={focus}
                size={globeSize}
                paused={!visible}
                onPointPress={(id) => {
                  const trip = trips.find((candidate) => candidate.id === id);
                  if (trip) openTrip(trip);
                }}
                accessibilityLabel={t('home.globeLabel')}
              />
            </View>
          ) : null}
        </View>

        {isPending ? (
          <Skeleton>
            <View style={styles.list}>
              <TripCardSkeleton />
              <TripCardSkeleton />
            </View>
          </Skeleton>
        ) : isError ? (
          <View style={styles.error}>
            <Text variant="body">{t('home.loadError')}</Text>
            <Button label={t('home.retry')} variant="glass" onPress={() => void refetch()} />
          </View>
        ) : !trips || trips.length === 0 ? (
          <EmptyState
            icon={Plane}
            title={t('home.empty.title')}
            body={t('home.empty.body')}
            action={
              <View style={styles.actions}>
                <Button
                  label={t('actions.createTrip')}
                  icon={Plane}
                  size="lg"
                  onPress={createTrip}
                />
                <Button label={t('home.joinWithCode')} variant="glass" onPress={joinTrip} />
              </View>
            }
          />
        ) : (
          <Animated.View entering={FadeInDown.duration(motion.duration.slow).springify()}>
            <TripCarousel
              trips={trips}
              width={contentWidth}
              onActiveChange={(trip) => setFocus({ lat: trip.lat, lng: trip.lng })}
              onOpen={openTrip}
              onLongPress={(trip) => void removeTrip(trip)}
            />
          </Animated.View>
        )}
        {!isPending && !isError ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityHint={t('history.buttonHint', { count: pastTrips })}
            onPress={() => router.push('/history')}
            style={styles.historyButton}
          >
            <View style={styles.historyIcon}>
              <History
                size={sizes.icon.md}
                color={colors.onAccent}
                strokeWidth={sizes.iconStroke}
              />
            </View>
            <View style={styles.flex}>
              <Text variant="bodyStrong">{t('history.button')}</Text>
              <Text variant="caption">{t('history.buttonHint', { count: pastTrips })}</Text>
            </View>
            <ChevronRight
              size={sizes.icon.md}
              color={colors.textSecondary}
              strokeWidth={sizes.iconStroke}
            />
          </PressableScale>
        ) : null}
      </ScrollView>
      <PreferenceSheets open={sheet} onClose={() => setSheet(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // The status bar area takes the header color; the rest of the screen the background.
  safe: { flex: 1, backgroundColor: colors.hero },
  scroll: { backgroundColor: colors.background },
  hero: {
    gap: spacing.xxl,
    marginHorizontal: -screenPadding,
    marginTop: -screenPadding,
    paddingHorizontal: screenPadding,
    paddingTop: screenPadding,
    paddingBottom: spacing.xl,
    backgroundColor: colors.hero,
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
  },
  content: {
    // Keeps the layout phone-sized when opened in a wide browser window.
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    padding: screenPadding,
    gap: spacing.xxl,
  },
  titleBlock: { gap: spacing.xs, alignItems: 'flex-start' },
  demoPill: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.onHero,
  },
  globeSlot: { alignItems: 'center', marginTop: -spacing.lg, marginBottom: -spacing.xl },
  list: { gap: spacing.md },
  actions: { gap: spacing.sm },
  error: { gap: spacing.md, alignItems: 'flex-start' },
  flex: { flex: 1 },
  historyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.surface,
  },
  historyIcon: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
});
