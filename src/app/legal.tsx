import { router, useLocalSearchParams } from 'expo-router';
import { X } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/icon-button';
import { Text } from '@/components/text';
import { isLegalDoc, LEGAL_CONTACT, LEGAL_DOCS, LEGAL_UPDATED } from '@/features/legal/legal';
import { colors, screenPadding, spacing } from '@/theme';

/** Privacy policy or terms of use. Open before and after signing in. */
export default function LegalScreen() {
  const { t, i18n } = useTranslation();
  const params = useLocalSearchParams<{ doc?: string }>();
  const doc = isLegalDoc(params.doc) ? params.doc : 'privacy';
  const updated = new Intl.DateTimeFormat(i18n.language, {
    timeZone: 'UTC',
    dateStyle: 'long',
  }).format(new Date(`${LEGAL_UPDATED}T00:00:00Z`));

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text variant="title" accessibilityRole="header" style={styles.flex}>
          {t(doc === 'privacy' ? 'legal.privacyTitle' : 'legal.termsTitle')}
        </Text>
        <IconButton
          icon={X}
          accessibilityLabel={t('settings.close')}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      </View>
      <Text variant="caption">{t('legal.updated', { date: updated })}</Text>
      {LEGAL_DOCS[doc].map((section) => (
        <View key={section} style={styles.section}>
          <Text variant="bodyStrong" accessibilityRole="header">
            {t(`legal.${doc}.${section}.title` as 'legal.privacy.who.title')}
          </Text>
          <Text variant="body" color={colors.textSecondary}>
            {t(`legal.${doc}.${section}.body` as 'legal.privacy.who.body', {
              contact: LEGAL_CONTACT ?? t('legal.contactMissing'),
            })}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    padding: screenPadding,
    paddingTop: spacing.xxxl,
    gap: spacing.lg,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  section: { gap: spacing.xs },
});
