import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/icon-button';
import { ListGroup } from '@/components/list-group';
import { Text } from '@/components/text';
import { useAuth } from '@/features/auth/auth-provider';
import { AccountSection } from '@/features/profile/account-section';
import { LegalLinks } from '@/features/legal/legal-links';
import { AppearanceEditor } from '@/features/settings/appearance-editor';
import { TutorialSettings } from '@/features/tutorial/tutorial-settings';
import { colors, screenPadding, sizes, spacing } from '@/theme';

/** Appearance and account. Language and currency live on the home header. */
export default function SettingsScreen() {
  const { t } = useTranslation();
  const { isDemoMode } = useAuth();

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

      <AppearanceEditor />

      {isDemoMode ? (
        <ListGroup title={t('settings.account')} footer={t('settings.demoModeHint')}>
          <View style={styles.row}>
            <Text variant="bodyStrong">{t('home.demoMode')}</Text>
          </View>
        </ListGroup>
      ) : (
        <AccountSection />
      )}

      <TutorialSettings />

      <LegalLinks />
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
  row: {
    minHeight: sizes.row,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
});
