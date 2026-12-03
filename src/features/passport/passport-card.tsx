import { router } from 'expo-router';
import { ChevronRight, Stamp } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { PressableScale } from '@/components/pressable-scale';
import { ProgressBar } from '@/components/progress-bar';
import { Text } from '@/components/text';
import { colors, motion, radius, sizes, spacing } from '@/theme';

import { formatPercent } from './passport';
import { useMyPlace } from './ranking-section';
import { useNewStamps } from './use-new-stamps';
import { usePassport } from './use-passport';

/** Home, under the globe: how much of the world I have seen. Opens the passport. */
export function PassportCard() {
  const { t, i18n } = useTranslation();
  const { stats, level, isPending } = usePassport();
  const { newIds } = useNewStamps();
  const newStamp = newIds[0];
  const place = useMyPlace();
  const footer = newStamp
    ? t('passport.newStamp')
    : place
      ? t('passport.ranking.myPlace', { ordinal: place.place, count: place.total })
      : null;
  const glow = useGlow(Boolean(newStamp));
  if (isPending) return null;

  const percent = t('passport.percent', { percent: formatPercent(stats.percent, i18n.language) });
  const detail = level.next
    ? t('passport.nextLevel', { count: level.remaining, level: t(`passport.levels.${level.next}`) })
    : t('passport.topLevel');

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={[
        t('passport.cardTitle'),
        percent,
        t(`passport.levels.${level.id}`),
        detail,
        footer,
      ]
        .filter(Boolean)
        .join('. ')}
      onPress={() =>
        router.push(newStamp ? { pathname: '/passport', params: { stamp: newStamp } } : '/passport')
      }
      style={styles.card}
    >
      {newStamp ? <Animated.View pointerEvents="none" style={[styles.glow, glow]} /> : null}
      <View style={styles.row}>
        <View style={styles.icon}>
          <Stamp size={sizes.icon.md} color={colors.stamp} strokeWidth={sizes.iconStroke} />
        </View>
        <View style={styles.flex}>
          <Text variant="bodyStrong">{t('passport.cardTitle')}</Text>
          <Text variant="caption">
            {t(`passport.levels.${level.id}`)} · {detail}
          </Text>
        </View>
        <Text variant="headline" color={colors.stamp}>
          {percent}
        </Text>
        <ChevronRight size={sizes.icon.sm} color={colors.textSecondary} strokeWidth={2} />
      </View>
      <ProgressBar progress={level.progress} accessibilityLabel={t('passport.levelLabel')} />
      {footer ? (
        <Text variant="captionStrong" color={newStamp ? colors.stamp : colors.textSecondary}>
          {footer}
        </Text>
      ) : null}
    </PressableScale>
  );
}

/** A slow pulsing ink border while there is a new stamp to see. */
function useGlow(active: boolean) {
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (!active || reduceMotion) return;
    pulse.value = withRepeat(withTiming(0.25, { duration: motion.duration.slow * 2 }), -1, true);
  }, [active, pulse, reduceMotion]);
  return useAnimatedStyle(() => ({ opacity: pulse.value }));
}

const styles = StyleSheet.create({
  glow: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 2,
    borderColor: colors.stamp,
  },
  card: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  icon: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.stamp,
  },
});
