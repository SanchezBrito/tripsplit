import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Avatar } from '@/components/avatar';
import { Text } from '@/components/text';
import { colors, radius, sizes, spacing } from '@/theme';

import { rankPositions } from './ranking';
import { useRanking } from './ranking-api';

/** "Ranking": me and the people I have travelled with, by countries visited. */
export function RankingSection() {
  const { t } = useTranslation();
  const { data: entries } = useRanking();
  if (!entries || entries.length === 0) return null;
  const positions = rankPositions(entries);

  return (
    <View style={styles.section}>
      <Text variant="captionStrong" color={colors.textSecondary} accessibilityRole="header">
        {t('passport.ranking.title')}
      </Text>
      <View style={styles.list}>
        {entries.map((entry, index) => {
          const name = entry.isMe ? t('trip.you') : entry.name;
          const detail = t('passport.ranking.detail', {
            countries: t('passport.ranking.countries', { count: entry.countries }),
            trips: t('passport.ranking.trips', { count: entry.trips }),
          });
          return (
            <View
              key={entry.userId}
              style={[styles.row, entry.isMe && styles.me]}
              accessible
              accessibilityLabel={`${positions[index]}. ${name}, ${detail}`}
            >
              <Text variant="headline" color={colors.stamp} style={styles.position}>
                {positions[index]}
              </Text>
              <Avatar person={{ id: entry.userId, name: entry.name }} size="sm" />
              <View style={styles.flex}>
                <Text variant="bodyStrong" numberOfLines={1}>
                  {name}
                </Text>
                <Text variant="caption">{detail}</Text>
              </View>
            </View>
          );
        })}
      </View>
      <Text variant="caption">
        {entries.length === 1 ? t('passport.ranking.alone') : t('passport.ranking.hint')}
      </Text>
    </View>
  );
}

/** "2nd of 6": my place, for the home card. null when I am alone. */
export function useMyPlace(): { place: number; total: number } | null {
  const { data: entries } = useRanking();
  if (!entries || entries.length < 2) return null;
  const index = entries.findIndex((entry) => entry.isMe);
  if (index < 0) return null;
  return { place: rankPositions(entries)[index]!, total: entries.length };
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  list: { gap: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.row,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderCurve: 'continuous',
  },
  me: { backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.stamp },
  position: { width: sizes.icon.lg, textAlign: 'center' },
  flex: { flex: 1 },
});
