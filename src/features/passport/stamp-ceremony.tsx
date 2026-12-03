import { Share2, Stamp as StampIcon } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { Globe } from '@/features/globe/globe';
import type { TripSummary } from '@/features/trips/types';
import { countryName } from '@/lib/country-name';
import { haptics } from '@/lib/haptics';
import { colors, motion, radius, screenPadding, sizes, spacing } from '@/theme';

import { levelFor, newAchievements, passportStats, type AchievementId } from './passport';
import { AchievementRow } from './passport-screen';
import { Stamp, stampTilt } from './stamp';

type Phase = 'spinning' | 'stamped';

const MAX_GLOBE = 360;
const STAMP_WIDTH = 140;
/** When the stamp touches the page, after it starts falling. */
const IMPACT_MS = 160;

/** What completing this trip earned: computed against my trips without it. */
function useRewards(trip: TripSummary, trips: TripSummary[]) {
  return useMemo(() => {
    const before = trips.map((other) =>
      other.id === trip.id ? { ...other, completedAt: null } : other,
    );
    const after = trips.map((other) =>
      other.id === trip.id ? { ...other, completedAt: other.completedAt ?? 'now' } : other,
    );
    const statsBefore = passportStats(before);
    const statsAfter = passportStats(after);
    const levelBefore = levelFor(statsBefore.countries);
    const levelAfter = levelFor(statsAfter.countries);
    const iso = trip.countryCode.toUpperCase();
    return {
      newCountry: !statsBefore.stamps.some((stamp) => stamp.iso === iso),
      levelUp: levelAfter.id !== levelBefore.id ? levelAfter.id : null,
      achievements: newAchievements(before, after),
      statsAfter,
    };
  }, [trip, trips]);
}

/**
 * Completing a trip: the globe spins like a roulette and stops on the country, a stamp
 * lands on it, then what was earned (new country, level, achievements). Full screen,
 * on top of the passport, which is where "See my passport" leaves you.
 */
export function StampCeremony({
  trip,
  trips,
  onClose,
  onShare,
}: {
  trip: TripSummary;
  trips: TripSummary[];
  onClose: () => void;
  onShare?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<Phase>('spinning');
  const rewards = useRewards(trip, trips);
  const globeSize = Math.min(width - screenPadding * 2, MAX_GLOBE);
  const iso = trip.countryCode.toUpperCase();
  const [spin] = useState(() => ({ lat: trip.lat, lng: trip.lng, iso }));
  const [points] = useState(() => [{ id: trip.id, lat: trip.lat, lng: trip.lng }]);

  // If the globe can't load (no connection to its library), the stamp comes anyway.
  useEffect(() => {
    const timer = setTimeout(() => setPhase('stamped'), motion.duration.ceremony);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.overlay} accessibilityViewIsModal>
      <SafeAreaView style={styles.safe}>
        <View style={styles.top}>
          {phase === 'spinning' ? (
            <PressableScale
              accessibilityRole="button"
              onPress={() => setPhase('stamped')}
              style={styles.skip}
              hitSlop={spacing.sm}
            >
              <Text variant="label" color={colors.textSecondary}>
                {t('welcome.skip')}
              </Text>
            </PressableScale>
          ) : null}
        </View>

        <View style={styles.titles}>
          <Text variant="captionStrong" color={colors.stamp}>
            {t('passport.ceremony.completed')}
          </Text>
          <Text variant="title" style={styles.center} accessibilityRole="header">
            {trip.name}
          </Text>
        </View>

        <View style={[styles.globe, { width: globeSize, height: globeSize }]}>
          <Globe
            points={points}
            focus={null}
            size={globeSize}
            altitude={2.6}
            spin={spin}
            onSpinDone={() => setPhase('stamped')}
            accessibilityLabel={t('passport.ceremony.globeLabel', {
              country: countryName(iso, locale),
            })}
          />
          {phase === 'stamped' ? (
            <StampDrop iso={iso} day={trip.endDate} locale={locale} reduceMotion={reduceMotion} />
          ) : null}
        </View>

        {phase === 'stamped' ? (
          <Rewards
            countryLabel={
              rewards.newCountry
                ? t('passport.ceremony.newCountry', { country: countryName(iso, locale) })
                : t('passport.ceremony.backAgain', { country: countryName(iso, locale) })
            }
            levelUp={rewards.levelUp}
            achievements={rewards.achievements}
            onClose={onClose}
            onShare={onShare}
          />
        ) : (
          <Text
            variant="body"
            color={colors.textSecondary}
            style={styles.center}
            accessibilityLiveRegion="polite"
          >
            {t('passport.ceremony.spinning')}
          </Text>
        )}
      </SafeAreaView>
    </View>
  );
}

/** The stamp falls from above, hits the page with a thud and leaves an ink ring. */
function StampDrop({
  iso,
  day,
  locale,
  reduceMotion,
}: {
  iso: string;
  day: string;
  locale: string;
  reduceMotion: boolean;
}) {
  const scale = useSharedValue(reduceMotion ? 1 : 2.8);
  const rotate = useSharedValue(reduceMotion ? stampTilt(iso) : -28);
  const opacity = useSharedValue(0);
  const ring = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      opacity.value = withTiming(1, { duration: motion.duration.base });
      haptics.stamp();
      return;
    }
    opacity.value = withTiming(1, { duration: IMPACT_MS });
    scale.value = withSpring(1, motion.spring.stamp);
    rotate.value = withSpring(stampTilt(iso), motion.spring.stamp);
    ring.value = withDelay(IMPACT_MS, withTiming(1, { duration: motion.duration.slow * 1.5 }));
    const thud = setTimeout(() => haptics.stamp(), IMPACT_MS);
    return () => clearTimeout(thud);
  }, [iso, opacity, reduceMotion, ring, rotate, scale]);

  const stampStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }, { rotate: `${rotate.value}deg` }],
  }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: ring.value === 0 ? 0 : 0.6 * (1 - ring.value),
    transform: [{ scale: 0.6 + ring.value * 1.2 }],
  }));

  return (
    <View style={styles.stampLayer} pointerEvents="none">
      {reduceMotion ? null : <Animated.View style={[styles.ring, ringStyle]} />}
      <Animated.View style={stampStyle}>
        {/* The tilt is animated here, so the stamp itself is drawn straight. */}
        <Stamp iso={iso} day={day} locale={locale} width={STAMP_WIDTH} tilted={false} />
      </Animated.View>
    </View>
  );
}

function Rewards({
  countryLabel,
  levelUp,
  achievements,
  onClose,
  onShare,
}: {
  countryLabel: string;
  levelUp: ReturnType<typeof levelFor>['id'] | null;
  achievements: AchievementId[];
  onClose: () => void;
  onShare?: () => void;
}) {
  const { t } = useTranslation();
  const enter = (index: number) =>
    FadeInDown.duration(motion.duration.slow).delay(500 + index * motion.stagger * 3);

  return (
    <View style={styles.rewards}>
      <ScrollView contentContainerStyle={styles.rewardList}>
        <Animated.View entering={enter(0)} style={styles.rewardLine}>
          <StampIcon size={sizes.icon.md} color={colors.stamp} strokeWidth={sizes.iconStroke} />
          <Text variant="bodyStrong" accessibilityLiveRegion="polite">
            {countryLabel}
          </Text>
        </Animated.View>
        {levelUp ? (
          <Animated.View entering={enter(1)}>
            <Text variant="headline" color={colors.stamp} style={styles.center}>
              {t('passport.ceremony.levelUp', { level: t(`passport.levels.${levelUp}`) })}
            </Text>
          </Animated.View>
        ) : null}
        {achievements.map((id, index) => (
          <Animated.View key={id} entering={enter(index + 2)}>
            <AchievementRow
              achievement={{ id, unlocked: true, day: null, current: 1, target: 1 }}
            />
          </Animated.View>
        ))}
      </ScrollView>
      <Animated.View entering={FadeIn.delay(900)} style={styles.buttons}>
        <Button label={t('passport.ceremony.seePassport')} size="lg" onPress={onClose} />
        {onShare ? (
          <Button
            label={t('passport.share.button')}
            icon={Share2}
            variant="glass"
            onPress={onShare}
          />
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: colors.background, zIndex: 10 },
  safe: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.lg,
    paddingHorizontal: screenPadding,
    paddingBottom: spacing.lg,
  },
  top: { alignSelf: 'stretch', alignItems: 'flex-end', minHeight: sizes.touchTarget },
  skip: { minHeight: sizes.touchTarget, justifyContent: 'center', paddingHorizontal: spacing.sm },
  titles: { alignItems: 'center', gap: spacing.xs },
  center: { textAlign: 'center' },
  globe: { alignItems: 'center', justifyContent: 'center' },
  stampLayer: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: STAMP_WIDTH * 1.3,
    height: STAMP_WIDTH * 1.3,
    borderRadius: radius.full,
    borderWidth: spacing.xs * 1.5,
    borderColor: colors.stamp,
  },
  rewards: { alignSelf: 'stretch', maxWidth: 520, width: '100%', gap: spacing.md, flex: 1 },
  rewardList: { gap: spacing.sm },
  rewardLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  buttons: { gap: spacing.sm },
});
