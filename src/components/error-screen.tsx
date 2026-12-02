import { router, type ErrorBoundaryProps } from 'expo-router';
import { RefreshCw, TriangleAlert } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, radius, screenPadding, sizes, spacing } from '@/theme';

import { Button } from './button';
import { Text } from './text';

/**
 * Shown instead of a blank screen when a screen crashes (Expo Router error boundary).
 * The technical message is shown small and selectable, so it can be copied into a bug report.
 */
export function ErrorScreen({ error, retry }: ErrorBoundaryProps) {
  const { t } = useTranslation();
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.icon}>
        <TriangleAlert size={sizes.icon.lg} color={colors.danger} strokeWidth={sizes.iconStroke} />
      </View>
      <Text variant="title" accessibilityRole="header">
        {t('errors.title')}
      </Text>
      <Text variant="body" color={colors.textSecondary}>
        {t('errors.body')}
      </Text>
      <View style={styles.details}>
        <Text variant="caption" selectable>
          {error.name}: {error.message}
        </Text>
      </View>
      <Button label={t('errors.retry')} icon={RefreshCw} size="lg" onPress={() => void retry()} />
      <Button label={t('errors.home')} variant="glass" onPress={() => router.replace('/')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    padding: screenPadding,
    gap: spacing.lg,
  },
  icon: {
    width: sizes.touchTarget + spacing.lg,
    height: sizes.touchTarget + spacing.lg,
    borderRadius: radius.full,
    backgroundColor: colors.glass,
    alignItems: 'center',
    justifyContent: 'center',
  },
  details: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
});
