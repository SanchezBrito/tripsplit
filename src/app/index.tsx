import { router } from 'expo-router';
import { Plane } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { HomeHeader } from '@/components/home-header';
import { Text } from '@/components/text';
import { TripCard } from '@/components/trip-card';
import { useAuth } from '@/features/auth/auth-provider';
import { useProfile } from '@/features/profile/use-profile';
import { mockMe, mockTrips } from '@/features/trips/mock-trips';
import type { Person, TripSummary } from '@/features/trips/types';
import { colors, motion, radius, screenPadding, shadows, spacing } from '@/theme';

export default function HomeScreen() {
  const { t } = useTranslation();
  const { isDemoMode, session } = useAuth();
  const { data: profile } = useProfile();

  const me: Person = isDemoMode
    ? mockMe
    : { id: session?.user.id ?? 'me', name: profile?.display_name ?? '' };
  // Real trips arrive in phase 3. Until then a signed-in user sees the empty state.
  const trips: TripSummary[] = isDemoMode ? mockTrips : [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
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
            {/* Placeholder for the real globe (phase 5). */}
            <View style={styles.globeSlot}>
              <View style={styles.globe} />
              <Text variant="caption">{t('home.globeSoon')}</Text>
            </View>

            <View style={styles.list}>
              {trips.map((trip, index) => (
                <Animated.View
                  key={trip.id}
                  entering={FadeInDown.delay(index * motion.stagger).springify()}
                >
                  <TripCard trip={trip} />
                </Animated.View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const GLOBE_SIZE = 200;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: {
    // Keeps the layout phone-sized when opened in a wide browser window.
    width: '100%',
    maxWidth: 520,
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
  globeSlot: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg },
  globe: {
    width: GLOBE_SIZE,
    height: GLOBE_SIZE,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    boxShadow: shadows.atmosphere,
  },
  list: { gap: spacing.md },
});
