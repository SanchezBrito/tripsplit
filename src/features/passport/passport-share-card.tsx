import type { Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CARD_RATIO, type CardRef } from '@/features/history/share-card';
import { Text } from '@/components/text';
import { onPhoto, palette, radius, sizes, spacing } from '@/theme';

import { ACHIEVEMENT_ICONS, LEVEL_ICONS } from './achievement-icons';
import {
  formatPercent,
  latestAchievements,
  type Achievement,
  type passportStats,
  type levelFor,
} from './passport';
import { WORLD_COUNTRY_COUNT } from './world-countries';
import { WorldMap } from './world-map';

/** The map on a night background: stamp ink that reads on dark, land in cabin blue. */
const MAP_TONES = { ink: palette.ember, land: palette.cabin, background: palette.night };

type Props = {
  stats: ReturnType<typeof passportStats>;
  level: ReturnType<typeof levelFor>;
  achievements: Achievement[];
  places: { lat: number; lng: number }[];
  width: number;
  ref?: Ref<CardRef>;
};

/**
 * The passport as a story image (9:16): % of the world, level, map in stamp ink and the
 * latest achievements. An image, not UI: text ignores the phone's text size so it fits.
 */
export function PassportShareCard({ stats, level, achievements, places, width, ref }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const height = width * CARD_RATIO;
  const inner = width - spacing.lg * 2;
  const visited = new Set(stats.stamps.map((stamp) => stamp.iso));
  const LevelIcon = LEVEL_ICONS[level.id];
  const badges = latestAchievements(achievements);

  return (
    <View ref={ref} collapsable={false} style={[styles.card, { width, height }]}>
      <View style={[styles.glow, { width: width * 0.9, height: width * 0.9 }]} />

      <View style={styles.header}>
        <Text variant="headline" color={onPhoto.text} allowFontScaling={false}>
          TripSplit
        </Text>
        <Text variant="captionStrong" color={palette.ember} allowFontScaling={false}>
          {t('passport.title')}
        </Text>
      </View>

      <View>
        <Text
          variant="hero"
          color={palette.ember}
          allowFontScaling={false}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {t('passport.percent', { percent: formatPercent(stats.percent, locale) })}
        </Text>
        <Text variant="body" color={onPhoto.text} allowFontScaling={false}>
          {t('passport.ofTheWorld', { countries: stats.countries, total: WORLD_COUNTRY_COUNT })}
        </Text>
      </View>

      <WorldMap width={inner} visited={visited} places={places} tones={MAP_TONES} />

      <View style={styles.level}>
        <LevelIcon size={sizes.icon.md} color={palette.ember} strokeWidth={sizes.iconStroke} />
        <Text variant="title" color={onPhoto.text} allowFontScaling={false}>
          {t(`passport.levels.${level.id}`)}
        </Text>
      </View>

      <View style={styles.facts}>
        <Fact value={`${stats.continents.length}/6`} label={t('passport.continents')} />
        <Fact value={String(stats.places)} label={t('passport.places')} />
        <Fact value={new Intl.NumberFormat(locale).format(stats.km)} label={t('passport.km')} />
      </View>

      {badges.length > 0 ? (
        <View style={styles.badges}>
          {badges.map((badge) => {
            const Icon = ACHIEVEMENT_ICONS[badge.id];
            return (
              <View key={badge.id} style={styles.badge}>
                <Icon size={sizes.icon.sm} color={palette.ember} strokeWidth={sizes.iconStroke} />
                <Text
                  variant="bodyStrong"
                  color={onPhoto.text}
                  allowFontScaling={false}
                  numberOfLines={1}
                  style={styles.flex}
                >
                  {t(`passport.badges.${badge.id}.title`)}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}

      <Text
        variant="caption"
        color={onPhoto.textSoft}
        allowFontScaling={false}
        style={styles.footer}
      >
        {t('passport.share.footer')}
      </Text>
    </View>
  );
}

function Fact({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.fact}>
      <Text variant="headline" color={onPhoto.text} allowFontScaling={false} numberOfLines={1}>
        {value}
      </Text>
      <Text variant="caption" color={onPhoto.textSoft} allowFontScaling={false} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    overflow: 'hidden',
    padding: spacing.lg,
    gap: spacing.lg,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: palette.night,
  },
  glow: {
    position: 'absolute',
    top: '-20%',
    right: '-40%',
    borderRadius: radius.full,
    backgroundColor: palette.ember,
    opacity: 0.12,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  level: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  facts: { flexDirection: 'row', gap: spacing.md },
  fact: { flex: 1 },
  badges: { gap: spacing.sm },
  badge: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  footer: { marginTop: 'auto' },
});
