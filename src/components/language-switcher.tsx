import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { SUPPORTED_LANGUAGES, type Language } from '@/i18n';

/** Temporary dev switcher. Will be restyled with the design system. */
export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();

  return (
    <View
      style={styles.row}
      accessibilityRole="radiogroup"
      accessibilityLabel={t('settings.language')}
    >
      {SUPPORTED_LANGUAGES.map((lang: Language) => {
        const selected = i18n.language === lang;
        return (
          <Pressable
            key={lang}
            onPress={() => i18n.changeLanguage(lang)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            style={[styles.option, selected && styles.optionSelected]}
          >
            <Text style={selected && styles.textSelected}>{t(`settings.languages.${lang}`)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  option: { paddingVertical: 8, paddingHorizontal: 14, borderWidth: 1, borderRadius: 8 },
  optionSelected: { backgroundColor: '#000' },
  textSelected: { color: '#fff' },
});
