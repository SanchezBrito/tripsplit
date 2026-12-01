import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Disclosure } from '@/components/disclosure';
import { Flag } from '@/components/flag';
import { IconButton } from '@/components/icon-button';
import { ListGroup } from '@/components/list-group';
import { OptionList } from '@/components/option-list';
import { Text } from '@/components/text';
import { usePreferences } from '@/features/settings/preferences-store';
import { isSupportedLanguage, LANGUAGE_FLAGS, SUPPORTED_LANGUAGES } from '@/i18n';
import { currencyFlagCode, currencyName, SUPPORTED_CURRENCIES } from '@/lib/currencies';
import { colors, screenPadding, spacing } from '@/theme';

type Section = 'language' | 'currency' | null;

export default function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const currency = usePreferences((state) => state.currency);
  const setCurrency = usePreferences((state) => state.setCurrency);
  const setLanguage = usePreferences((state) => state.setLanguage);
  // Only one section open at a time keeps the screen calm.
  const [open, setOpen] = useState<Section>(null);

  const language = isSupportedLanguage(i18n.language) ? i18n.language : 'es';
  const toggle = (section: Exclude<Section, null>) =>
    setOpen((current) => (current === section ? null : section));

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

      <ListGroup title={t('settings.preferences')} footer={t('settings.currencyHint')}>
        <Disclosure
          title={t('settings.language')}
          value={t(`settings.languages.${language}`)}
          leading={<Flag code={LANGUAGE_FLAGS[language]} />}
          open={open === 'language'}
          onToggle={() => toggle('language')}
        >
          <OptionList
            accessibilityLabel={t('settings.language')}
            selected={language}
            onSelect={(value) => {
              setLanguage(value);
              setOpen(null);
            }}
            options={SUPPORTED_LANGUAGES.map((lang) => ({
              value: lang,
              label: t(`settings.languages.${lang}`),
              leading: <Flag code={LANGUAGE_FLAGS[lang]} />,
            }))}
          />
        </Disclosure>

        <Disclosure
          title={t('settings.currency')}
          value={currency}
          leading={<Flag code={currencyFlagCode(currency)} />}
          open={open === 'currency'}
          onToggle={() => toggle('currency')}
        >
          <OptionList
            accessibilityLabel={t('settings.currency')}
            selected={currency}
            onSelect={(value) => {
              setCurrency(value);
              setOpen(null);
            }}
            options={SUPPORTED_CURRENCIES.map((code) => ({
              value: code,
              label: currencyName(code, i18n.language),
              detail: code,
              leading: <Flag code={currencyFlagCode(code)} />,
            }))}
          />
        </Disclosure>
      </ListGroup>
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
    gap: spacing.xxl,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
