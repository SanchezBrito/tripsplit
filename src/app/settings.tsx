import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CurrencyPicker } from '@/components/currency-picker';
import { IconButton } from '@/components/icon-button';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Text } from '@/components/text';
import { usePreferences } from '@/features/settings/preferences-store';
import { currencyName } from '@/lib/currencies';
import { colors, screenPadding, spacing } from '@/theme';

export default function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const currency = usePreferences((state) => state.currency);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text variant="display" accessibilityRole="header">
          {t('settings.title')}
        </Text>
        <IconButton
          icon={X}
          accessibilityLabel={t('settings.close')}
          onPress={() => router.back()}
        />
      </View>

      <View style={styles.section}>
        <Text variant="title">{t('settings.language')}</Text>
        <LanguageSwitcher />
      </View>

      <View style={styles.section}>
        <View style={styles.sectionTitle}>
          <Text variant="title">{t('settings.currency')}</Text>
          <Text variant="caption">
            {t('settings.currencyHint', { currency: currencyName(currency, i18n.language) })}
          </Text>
        </View>
        <CurrencyPicker />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    padding: screenPadding,
    paddingTop: spacing.xxxl,
    gap: spacing.xxxl,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  section: { gap: spacing.md },
  sectionTitle: { gap: spacing.xs },
});
