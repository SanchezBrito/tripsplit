import { router } from 'expo-router';
import { Plane } from 'lucide-react-native';
import { useRef, useState } from 'react';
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
import { Text } from '@/components/text';
import { TripCard } from '@/components/trip-card';
import { useAuth } from '@/features/auth/auth-provider';
import { Globe } from '@/features/globe/globe';
import { useProfile } from '@/features/profile/use-profile';
import { mockMe, mockTrips } from '@/features/trips/mock-trips';
import type { Person, TripSummary } from '@/features/trips/types';
import { colors, radius, motion, screenPadding, spacing } from '@/theme';

/** Content column width; the globe never grows past it. */
const MAX_CONTENT_WIDTH = 520;

export default function HomeScreen() {
  const { t } = useTranslation();
  const { isDemoMode, session } = useAuth();
  const { data: profile } = useProfile();
  const { width } = useWindowDimensions();
  const scroll = useRef<ScrollViewInstance>(null);
  const [focus, setFocus] = useState<{ lat: number; lng: number } | null>(null);

  const me: Person = isDemoMode
    ? mockMe
    : { id: session?.user.id ?? 'me', name: profile?.display_name ?? '' };
  // Real trips arrive in phase 3. Until then a signed-in user sees the empty state.
  const trips: TripSummary[] = isDemoMode ? mockTrips : [];
  const globeSize = Math.min(width, MAX_CONTENT_WIDTH) - screenPadding * 2;

  /** Tapping a trip scrolls up and flies the globe to the destination. */
  const showOnGlobe = (trip: TripSummary) => {
    scroll.current?.scrollTo({ y: 0, animated: true });
    setFocus({ lat: trip.lat, lng: trip.lng });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView ref={scroll} contentContainerStyle={styles.content}>
        <HomeHeader me={me} onAccountPress={() => router.push('/settings')} />

        <View style={styles.titleBlock}>
          <Text variant="display" accessibilityRole="header">
            {t('home.title')}
          </Text>
          {trips.length > 0 ? (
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

        {trips.length === 0 ? (
          <EmptyState
            icon={Plane}
            title={t('home.empty.title')}
            body={t('home.empty.body')}
            action={<Button label={t('actions.createTrip')} icon={Plane} size="lg" />}
          />
        ) : (
          <>
            <View style={styles.globeSlot}>
              <Globe
                points={trips.map((trip) => ({ id: trip.id, lat: trip.lat, lng: trip.lng }))}
                focus={focus}
                size={globeSize}
                accessibilityLabel={t('home.globeLabel')}
              />
            </View>

            <View style={styles.list}>
              {trips.map((trip, index) => (
                <Animated.View
                  key={trip.id}
                  entering={FadeInDown.delay(index * motion.stagger).springify()}
                >
                  <TripCard trip={trip} onPress={() => showOnGlobe(trip)} />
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
});
