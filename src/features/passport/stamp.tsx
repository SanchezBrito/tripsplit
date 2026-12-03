import { StyleSheet, View } from 'react-native';

import { Flag } from '@/components/flag';
import { Text } from '@/components/text';
import { countryName } from '@/lib/country-name';
import { colors, radius, spacing } from '@/theme';

/** A small stable tilt per country, so a page of stamps looks hand-stamped. */
export function stampTilt(iso: string): number {
  const code = (iso.charCodeAt(0) || 0) * 31 + (iso.charCodeAt(1) || 0);
  return ((code % 13) - 6) * 1.2;
}

type Props = {
  iso: string;
  /** Day the stamp was earned ("2027-03-16"). */
  day: string;
  locale: string;
  width: number;
  /** Hand-stamped tilt (default). Off when the tilt is animated from outside. */
  tilted?: boolean;
};

/** A passport stamp: double ink border, flag, country and date. */
export function Stamp({ iso, day, locale, width, tilted = true }: Props) {
  const name = countryName(iso, locale);
  const date = new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${day}T00:00:00Z`));

  return (
    <View
      style={[
        styles.outer,
        { width },
        tilted ? { transform: [{ rotate: `${stampTilt(iso)}deg` }] } : null,
      ]}
      accessible
      accessibilityLabel={`${name}, ${date}`}
    >
      <View style={styles.inner}>
        <Flag code={iso} size={width * 0.3} />
        <Text variant="captionStrong" color={colors.stamp} numberOfLines={1} style={styles.center}>
          {name}
        </Text>
        <Text variant="caption" color={colors.stamp} numberOfLines={1} style={styles.center}>
          {date}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    padding: 3,
    borderWidth: 2,
    borderColor: colors.stamp,
    borderRadius: radius.md,
    borderCurve: 'continuous',
  },
  inner: {
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderWidth: 1,
    borderColor: colors.stamp,
    borderStyle: 'dashed',
    borderRadius: radius.sm,
    borderCurve: 'continuous',
  },
  center: { textAlign: 'center' },
});
