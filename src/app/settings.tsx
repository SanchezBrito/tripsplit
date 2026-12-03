import { router } from 'expo-router';
import { LogOut, X } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/icon-button';
import { ListGroup } from '@/components/list-group';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { signOut } from '@/features/auth/api';
import { useAuth } from '@/features/auth/auth-provider';
import { AppearanceEditor } from '@/features/settings/appearance-editor';
import { colors, screenPadding, sizes, spacing } from '@/theme';

/** Appearance and account. Language and currency live on the home header. */
export default function SettingsScreen() {
  const { t } = useTranslation();
  const { session, isDemoMode } = useAuth();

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
        <ListGroup title={t('settings.account')}>
          <View style={styles.row}>
            <Text variant="body" numberOfLines={1}>
              {session?.user.email}
            </Text>
          </View>
          <PressableScale
            accessibilityRole="button"
            onPress={() => void signOut()}
            style={[styles.row, styles.signOut]}
          >
            <LogOut size={sizes.icon.md} color={colors.danger} strokeWidth={sizes.iconStroke} />
            <Text variant="bodyStrong" color={colors.danger}>
              {t('settings.signOut')}
            </Text>
          </PressableScale>
        </ListGroup>
      )}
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
  signOut: { justifyContent: 'flex-start' },
});
