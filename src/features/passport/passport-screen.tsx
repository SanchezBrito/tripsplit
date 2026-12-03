import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AnimatedNumber } from '@/components/animated-number';
import { IconButton } from '@/components/icon-button';
import { ProgressBar } from '@/components/progress-bar';
import { Skeleton, SkeletonBox } from '@/components/skeleton';
import { Text } from '@/components/text';
import { countryName } from '@/lib/country-name';
import { colors, radius, screenPadding, sizes, spacing } from '@/theme';

import { ACHIEVEMENT_ICONS, LEVEL_ICONS } from './achievement-icons';
import { formatPercent, type Achievement } from './passport';
import { Stamp } from './stamp';
import { usePassport } from './use-passport';
import { WORLD_COUNTRY_COUNT } from './world-countries';
import { WorldMap } from './world-map';

const MAX_WIDTH = 640;

/** The traveller's passport: % of the world, level, map, stamps and achievements. */
export function PassportScreen({ ranking, actions }: { ranking?: ReactNode; actions?: ReactNode }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, MAX_WIDTH) - screenPadding * 2;
  const passport = usePassport();
  const { stats, level } = passport;
  const [selected, setSelected] = useState<string | null>(null);

  const visited = new Set(stats.stamps.map((stamp) => stamp.iso));
  const places = passport.completed.map((trip) => ({ lat: trip.lat, lng: trip.lng }));
  const selectedTrips = selected
    ? passport.completed.filter((trip) => trip.countryCode.toUpperCase() === selected)
    : [];
  const LevelIcon = LEVEL_ICONS[level.id];
  const stampWidth = (contentWidth - spacing.md * 2) / 3;
  const unlocked = passport.achievements.filter((achievement) => achievement.unlocked).length;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text variant="title" accessibilityRole="header" style={styles.flex}>
          {t('passport.title')}
        </Text>
        <IconButton
          icon={X}
          accessibilityLabel={t('settings.close')}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      </View>

      {passport.isPending ? (
        <Skeleton>
          <SkeletonBox height={sizes.row * 4} />
        </Skeleton>
      ) : (
        <>
          <View
            style={styles.hero}
            accessible
            accessibilityLabel={t('passport.percentLabel', {
              percent: formatPercent(stats.percent, locale),
              countries: stats.countries,
              total: WORLD_COUNTRY_COUNT,
            })}
          >
            {/* Tenths of a percent, so the count is a whole number. */}
            <AnimatedNumber
              variant="hero"
              color={colors.stamp}
              value={Math.round(stats.percent * 10)}
              format={(tenths) =>
                t('passport.percent', { percent: formatPercent(tenths / 10, locale) })
              }
            />
            <Text variant="body" color={colors.textSecondary}>
              {t('passport.ofTheWorld', { countries: stats.countries, total: WORLD_COUNTRY_COUNT })}
            </Text>
          </View>

          <View style={styles.panel}>
            <View style={styles.levelRow}>
              <View style={styles.levelIcon}>
                <LevelIcon
                  size={sizes.icon.md}
                  color={colors.stamp}
                  strokeWidth={sizes.iconStroke}
                />
              </View>
              <View style={styles.flex}>
                <Text variant="bodyStrong">{t(`passport.levels.${level.id}`)}</Text>
                <Text variant="caption">
                  {level.next
                    ? t('passport.nextLevel', {
                        count: level.remaining,
                        level: t(`passport.levels.${level.next}`),
                      })
                    : t('passport.topLevel')}
                </Text>
              </View>
            </View>
            <ProgressBar progress={level.progress} accessibilityLabel={t('passport.levelLabel')} />
          </View>

          <View style={styles.facts}>
            <Fact value={`${stats.continents.length}/6`} label={t('passport.continents')} />
            <Fact value={String(stats.places)} label={t('passport.places')} />
            <Fact value={new Intl.NumberFormat(locale).format(stats.km)} label={t('passport.km')} />
            <Fact value={String(stats.days)} label={t('passport.days')} />
          </View>

          <View style={styles.section}>
            <WorldMap
              width={contentWidth}
              visited={visited}
              places={places}
              selected={selected}
              onSelect={(iso) => setSelected(iso === selected ? null : iso)}
            />
            <Text variant="caption" accessibilityLiveRegion="polite">
              {selected
                ? `${countryName(selected, locale)} · ${selectedTrips.map((trip) => trip.destinationName).join(', ')}`
                : t('passport.mapHint')}
            </Text>
          </View>

          {ranking}

          <View style={styles.section}>
            <Text variant="captionStrong" color={colors.textSecondary} accessibilityRole="header">
              {t('passport.stamps', { count: stats.stamps.length })}
            </Text>
            {stats.stamps.length === 0 ? (
              <Text variant="body" color={colors.textSecondary}>
                {t('passport.noStamps')}
              </Text>
            ) : (
              <View style={styles.stamps}>
                {[...stats.stamps].reverse().map((stamp) => (
                  <Stamp
                    key={stamp.iso}
                    iso={stamp.iso}
                    day={stamp.day}
                    locale={locale}
                    width={stampWidth}
                  />
                ))}
              </View>
            )}
          </View>

          <View style={styles.section}>
            <Text variant="captionStrong" color={colors.textSecondary} accessibilityRole="header">
              {t('passport.achievements', {
                unlocked,
                total: passport.achievements.length,
              })}
            </Text>
            <View style={styles.achievements}>
              {passport.achievements.map((achievement) => (
                <AchievementRow key={achievement.id} achievement={achievement} />
              ))}
            </View>
          </View>

          {actions}
        </>
      )}
    </ScrollView>
  );
}

function Fact({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.fact} accessible accessibilityLabel={`${value} ${label}`}>
      <Text variant="headline">{value}</Text>
      <Text variant="caption">{label}</Text>
    </View>
  );
}

export function AchievementRow({ achievement }: { achievement: Achievement }) {
  const { t } = useTranslation();
  const Icon = ACHIEVEMENT_ICONS[achievement.id];
  const tone = achievement.unlocked ? colors.stamp : colors.textSecondary;
  const progress =
    !achievement.unlocked && achievement.target > 1
      ? `${achievement.current}/${achievement.target}`
      : null;
  return (
    <View
      style={[styles.achievement, !achievement.unlocked && styles.locked]}
      accessible
      accessibilityLabel={[
        t(`passport.badges.${achievement.id}.title`),
        t(`passport.badges.${achievement.id}.body`),
        achievement.unlocked ? t('passport.unlocked') : (progress ?? t('passport.locked')),
      ].join('. ')}
    >
      <View style={[styles.badge, { borderColor: tone }]}>
        <Icon size={sizes.icon.md} color={tone} strokeWidth={sizes.iconStroke} />
      </View>
      <View style={styles.flex}>
        <Text variant="bodyStrong">{t(`passport.badges.${achievement.id}.title`)}</Text>
        <Text variant="caption">{t(`passport.badges.${achievement.id}.body`)}</Text>
      </View>
      {progress ? <Text variant="captionStrong">{progress}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    padding: screenPadding,
    paddingTop: spacing.xxxl,
    gap: spacing.xl,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  hero: { alignItems: 'center', gap: spacing.xs },
  panel: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  levelIcon: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.stamp,
  },
  facts: { flexDirection: 'row', justifyContent: 'space-between' },
  fact: { alignItems: 'center', flex: 1 },
  section: { gap: spacing.md },
  stamps: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  achievements: { gap: spacing.xs },
  achievement: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.row,
    paddingVertical: spacing.xs,
  },
  locked: { opacity: 0.55 },
  badge: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
});
