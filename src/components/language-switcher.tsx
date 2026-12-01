import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { SUPPORTED_LANGUAGES } from '@/i18n';
import { colors, radius, sizes, spacing } from '@/theme';

import { PressableScale } from './pressable-scale';
import { Text } from './text';

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();

  return (
    <View
      style={styles.row}
      accessibilityRole="radiogroup"
      accessibilityLabel={t('settings.language')}
    >
      {SUPPORTED_LANGUAGES.map((lang) => {
        const selected = i18n.language === lang;
        return (
          <PressableScale
            key={lang}
            haptic="select"
            onPress={() => i18n.changeLanguage(lang)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            style={[styles.option, selected ? styles.selected : null]}
          >
            <Text variant="label" color={selected ? colors.onAccent : colors.textPrimary}>
              {t(`settings.languages.${lang}`)}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  option: {
    minHeight: sizes.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    backgroundColor: colors.glass,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
  },
  selected: { backgroundColor: colors.accent, borderColor: colors.accent },
});
