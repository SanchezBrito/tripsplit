import { Plane, UserPlus } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { HomeHeader } from '@/components/home-header';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Text } from '@/components/text';
import { TripCard } from '@/components/trip-card';
import { mockMe, mockTrips } from '@/features/trips/mock-trips';
import { colors, motion, radius, screenPadding, shadows, spacing } from '@/theme';

/**
 * Phase 1 design showcase: the real home header and trip cards with mock data,
 * plus buttons and the language switcher. Becomes the real Home in phase 2.
 */
export default function Index() {
  const { t } = useTranslation();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <HomeHeader me={mockMe} />

        <View style={styles.titleBlock}>
          <Text variant="display">{t('home.title')}</Text>
          <Text variant="caption">{t('home.destinations', { count: mockTrips.length })}</Text>
        </View>

        {/* Placeholder for the real globe (phase 5). */}
        <View style={styles.globeSlot}>
          <View style={styles.globe} />
          <Text variant="caption">{t('home.globeSoon')}</Text>
        </View>

        <View style={styles.list}>
          {mockTrips.map((trip, index) => (
            <Animated.View
              key={trip.id}
              entering={FadeInDown.delay(index * motion.stagger).springify()}
            >
              <TripCard trip={trip} />
            </Animated.View>
          ))}
        </View>

        <View style={styles.section}>
          <Text variant="title">{t('dev.buttons')}</Text>
          <View style={styles.buttons}>
            <Button label={t('actions.createTrip')} icon={Plane} size="lg" />
            <Button label={t('actions.invite')} icon={UserPlus} variant="glass" size="lg" />
          </View>
        </View>

        <View style={styles.section}>
          <Text variant="title">{t('dev.language')}</Text>
          <LanguageSwitcher />
        </View>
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
  titleBlock: { gap: spacing.xs },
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
  section: { gap: spacing.md },
  buttons: { gap: spacing.md },
});
