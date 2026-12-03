import type { ComponentRef, Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Avatar } from '@/components/avatar';
import { Flag } from '@/components/flag';
import { Text } from '@/components/text';
import { formatMoney } from '@/lib/money';
import { onPhoto, palette, radius, spacing } from '@/theme';

import type { HistoryStats } from './recap';

/** The card's native view, which the screenshot is taken of. */
export type CardRef = ComponentRef<typeof View>;

/** Story format (9:16), the shape WhatsApp and Instagram stories expect. */
export const CARD_RATIO = 16 / 9;
/** Size the card is designed at; smaller screens get a slightly narrower card. */
export const CARD_WIDTH = 360;
/** The exported image, in pixels. */
export const CARD_EXPORT = { width: 1080, height: 1920 } as const;
/** More flags than this become "+N", so the row never overflows the card. */
const MAX_FLAGS = 12;
const FLAG_SIZE = 26;

type Props = {
  stats: HistoryStats;
  width: number;
  ref?: Ref<CardRef>;
};

/**
 * The "wrapped" summary as a picture to share. It is an image, not UI: text does not
 * follow the phone's text size (allowFontScaling off) so the layout always fits.
 */
export function ShareCard({ stats, width, ref }: Props) {
  const { t, i18n } = useTranslation();
  const height = width * CARD_RATIO;
  const years =
    stats.firstYear === stats.lastYear
      ? String(stats.firstYear)
      : `${stats.firstYear}–${stats.lastYear}`;
  const totals = stats.spentByCurrency
    .filter((entry) => entry.minor > 0)
    .map((entry) => formatMoney(entry.minor, entry.currency, i18n.language));
  const flags = stats.countries.slice(0, MAX_FLAGS);
  const moreFlags = stats.countries.length - flags.length;

  return (
    <View
      ref={ref}
      // Android only captures views that are not flattened away.
      collapsable={false}
      style={[styles.card, { width, height }]}
    >
      {/* Two soft lights in the corners: the night sky of the app's covers. */}
      <View style={[styles.glow, styles.glowTop, { width: width * 0.9, height: width * 0.9 }]} />
      <View style={[styles.glow, styles.glowBottom, { width: width * 0.8, height: width * 0.8 }]} />

      <View style={styles.header}>
        <Text variant="headline" color={onPhoto.text} allowFontScaling={false}>
          TripSplit
        </Text>
        <Text variant="captionStrong" color={palette.cityLight} allowFontScaling={false}>
          {years}
        </Text>
      </View>

      <Text
        variant="display"
        color={onPhoto.text}
        allowFontScaling={false}
        numberOfLines={2}
        adjustsFontSizeToFit
      >
        {t('history.card.title')}
      </Text>

      <View style={styles.stats}>
        <Stat
          value={String(stats.trips)}
          label={t('history.tripsCount', { count: stats.trips })}
          color={palette.cityLight}
        />
        <Stat
          value={String(stats.countries.length)}
          label={t('history.countriesCount', { count: stats.countries.length })}
          color={palette.aurora}
        />
        <Stat
          value={String(stats.days)}
          label={t('history.card.days', { count: stats.days })}
          color={palette.sky}
        />
      </View>

      {flags.length > 0 ? (
        <View style={styles.flags}>
          {flags.map((code) => (
            <Flag key={code} code={code} size={FLAG_SIZE} />
          ))}
          {moreFlags > 0 ? (
            <Text variant="captionStrong" color={onPhoto.textSoft} allowFontScaling={false}>
              +{moreFlags}
            </Text>
          ) : null}
        </View>
      ) : null}

      <View style={styles.facts}>
        {totals.length > 0 ? (
          <Fact label={t('history.totalSpent')}>
            <Text
              variant="title"
              color={palette.cityLight}
              allowFontScaling={false}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {totals.join(' + ')}
            </Text>
          </Fact>
        ) : null}

        {stats.topCompanion ? (
          <Fact label={t('history.topCompanion')}>
            <View style={styles.person}>
              <Avatar person={stats.topCompanion.person} size="sm" />
              <Text
                variant="bodyStrong"
                color={onPhoto.text}
                allowFontScaling={false}
                numberOfLines={1}
                style={styles.flex}
              >
                {stats.topCompanion.person.name} ·{' '}
                {t('history.tripsTogether', { count: stats.topCompanion.trips })}
              </Text>
            </View>
          </Fact>
        ) : null}

        {stats.longestTrip ? (
          <Fact label={t('history.longest')}>
            <Text
              variant="bodyStrong"
              color={onPhoto.text}
              allowFontScaling={false}
              numberOfLines={1}
            >
              {stats.longestTrip.trip.destinationName} ·{' '}
              {t('history.card.days', { count: stats.longestTrip.days })}
            </Text>
          </Fact>
        ) : null}
      </View>

      <Text
        variant="caption"
        color={onPhoto.textSoft}
        allowFontScaling={false}
        style={styles.footer}
      >
        {t('history.card.madeWith')}
      </Text>
    </View>
  );
}

function Stat({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <View style={styles.stat}>
      <Text
        variant="display"
        color={color}
        allowFontScaling={false}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      <Text variant="captionStrong" color={onPhoto.text} allowFontScaling={false} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.fact}>
      <Text variant="caption" color={onPhoto.textSoft} allowFontScaling={false}>
        {label}
      </Text>
      {children}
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
  glow: { position: 'absolute', borderRadius: radius.full },
  glowTop: { top: '-22%', right: '-35%', backgroundColor: palette.cityLight, opacity: 0.16 },
  glowBottom: { bottom: '-20%', left: '-38%', backgroundColor: palette.aurora, opacity: 0.12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stats: { flexDirection: 'row', gap: spacing.md },
  stat: { flex: 1 },
  flags: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
  facts: { gap: spacing.md },
  fact: { gap: 2 },
  person: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  footer: { marginTop: 'auto' },
});
