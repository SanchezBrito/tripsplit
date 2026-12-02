import { router, useFocusEffect } from 'expo-router';
import { Plane } from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { HomeHeader } from '@/components/home-header';
import { Skeleton, TripCardSkeleton } from '@/components/skeleton';
import { Text } from '@/components/text';
import { TripCard } from '@/components/trip-card';
import { useAuth } from '@/features/auth/auth-provider';
import { Globe } from '@/features/globe/globe';
import { useProfile } from '@/features/profile/use-profile';
import { mockMe } from '@/features/trips/mock-trips';
import type { Person, TripSummary } from '@/features/trips/types';
import { TripError } from '@/features/trips/api';
import { useDeleteTrip, useLeaveTrip, useTrips } from '@/features/trips/use-trips';
import { confirmDestructive, showMessage } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { colors, motion, radius, screenPadding, spacing } from '@/theme';

/** Wait for the push animation to finish before resetting the (now hidden) globe. */
const RESET_AFTER_OPEN_MS = 600;

/** Content column width; the globe never grows past it. */
const MAX_CONTENT_WIDTH = 520;

export default function HomeScreen() {
  const { t } = useTranslation();
  const { isDemoMode, session } = useAuth();
  const { data: profile } = useProfile();
  const { data: trips, isPending, isError, refetch } = useTrips();
  const { width } = useWindowDimensions();
  const [focus, setFocus] = useState<{ lat: number; lng: number } | null>(null);
  /** With several trips, the first tap selects a card (and flies the globe), the second opens it. */
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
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
  const globeSize = Math.min(width, MAX_CONTENT_WIDTH) - screenPadding * 2;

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

  const selectOrOpen = (trip: TripSummary, all: TripSummary[]) => {
    if (all.length > 1 && selectedId !== trip.id) {
      haptics.select();
      setSelectedId(trip.id);
      setFocus({ lat: trip.lat, lng: trip.lng });
      scroll.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    openTrip(trip);
  };

  /**
   * Opens the trip. Once the trip screen covers the home, the selection is cleared and the
   * globe goes back to its starting view, so coming back starts from zero.
   */
  const openTrip = (trip: TripSummary) => {
    router.push({ pathname: '/trips/[id]', params: { id: trip.id } });
    setTimeout(() => {
      setSelectedId(null);
      setFocus(null);
    }, RESET_AFTER_OPEN_MS);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView ref={scroll} contentContainerStyle={styles.content}>
        <HomeHeader
          me={me}
          onAccountPress={() => router.push('/settings')}
          onJoinPress={joinTrip}
          onCreateTripPress={createTrip}
        />

        <View style={styles.titleBlock}>
          <Text variant="display" accessibilityRole="header">
            {t('home.title')}
          </Text>
          {trips && trips.length > 0 ? (
            <Text variant="caption">{t('home.destinations', { count: trips.length })}</Text>
          ) : null}
          {isDemoMode ? (
            <View style={styles.demoPill}>
              <Text variant="captionStrong" color={colors.route}>
                {t('home.demoMode')}
              </Text>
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
        ) : trips.length === 0 ? (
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
          <>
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

            <View style={styles.list}>
              {trips.map((trip, index) => (
                <Animated.View
                  key={trip.id}
                  entering={FadeInDown.delay(index * motion.stagger).springify()}
                >
                  <TripCard
                    trip={trip}
                    selected={trips.length > 1 && selectedId === trip.id}
                    onPress={() => selectOrOpen(trip, trips)}
                    onLongPress={() => void removeTrip(trip)}
                  />
                </Animated.View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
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
    borderColor: colors.route,
  },
  globeSlot: { alignItems: 'center', marginVertical: -spacing.lg },
  list: { gap: spacing.md },
  actions: { gap: spacing.sm },
  error: { gap: spacing.md, alignItems: 'flex-start' },
});
