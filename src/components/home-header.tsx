import { Plus, UserPlus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { Person } from '@/features/trips/types';
import { colors, radius, sizes, spacing, withAlpha } from '@/theme';

import { Avatar } from './avatar';
import { Flag } from './flag';
import { IconButton } from './icon-button';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

type Props = {
  me: Person;
  /** Flag code of the current language ("ES", "GB", "CAT", "FR"). */
  languageFlag: string;
  languageName: string;
  /** "€", "$"… and its code, for the screen reader. */
  currencySymbol: string;
  currencyCode: string;
  onAccountPress?: () => void;
  onLanguagePress?: () => void;
  onCurrencyPress?: () => void;
  onJoinPress?: () => void;
  onCreateTripPress?: () => void;
};

/** Top of the home: my avatar (settings), then language, currency, join and create. */
export function HomeHeader({
  me,
  languageFlag,
  languageName,
  currencySymbol,
  currencyCode,
  onAccountPress,
  onLanguagePress,
  onCurrencyPress,
  onJoinPress,
  onCreateTripPress,
}: Props) {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={t('header.account')}
        onPress={onAccountPress}
        style={styles.account}
      >
        <Avatar person={me} size="md" />
      </PressableScale>
      <View style={styles.spacer} />
      <PressableScale
        haptic="select"
        accessibilityRole="button"
        accessibilityLabel={t('header.language', { language: languageName })}
        onPress={onLanguagePress}
        style={styles.chip}
      >
        <Flag code={languageFlag} />
      </PressableScale>
      <PressableScale
        haptic="select"
        accessibilityRole="button"
        accessibilityLabel={t('header.currency', { currency: currencyCode })}
        onPress={onCurrencyPress}
        style={styles.chip}
      >
        <Text variant="bodyStrong" color={colors.onHero} numberOfLines={1} adjustsFontSizeToFit>
          {currencySymbol}
        </Text>
      </PressableScale>
      <IconButton
        icon={UserPlus}
        accessibilityLabel={t('header.joinTrip')}
        onPress={onJoinPress}
        onHero
      />
      <IconButton
        icon={Plus}
        variant="accent"
        accessibilityLabel={t('header.createTrip')}
        onPress={onCreateTripPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  account: {
    width: sizes.avatar.md + spacing.xs,
    height: sizes.avatar.md + spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spacer: { flex: 1 },
  // Same size and glass as the icon buttons on the header.
  chip: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    backgroundColor: withAlpha(colors.onHero, 0.12),
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: withAlpha(colors.onHero, 0.24),
  },
});
