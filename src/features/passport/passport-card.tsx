import { router } from 'expo-router';
import { ChevronRight, Stamp } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { PressableScale } from '@/components/pressable-scale';
import { ProgressBar } from '@/components/progress-bar';
import { Text } from '@/components/text';
import { colors, radius, sizes, spacing } from '@/theme';

import { formatPercent } from './passport';
import { usePassport } from './use-passport';

/** Home, under the globe: how much of the world I have seen. Opens the passport. */
export function PassportCard({ footer }: { footer?: string | null }) {
  const { t, i18n } = useTranslation();
  const { stats, level, isPending } = usePassport();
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
      onPress={() => router.push('/passport')}
      style={styles.card}
    >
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
        <Text variant="captionStrong" color={colors.stamp}>
          {footer}
        </Text>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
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
