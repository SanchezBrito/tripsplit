import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { colors, sizes, spacing } from '@/theme';

import type { LegalDoc } from './legal';

/** "Privacy · Terms" links, for sign-in and Settings. */
export function LegalLinks() {
  const { t } = useTranslation();
  const open = (doc: LegalDoc) => router.push({ pathname: '/legal', params: { doc } });
  return (
    <View style={styles.row}>
      {(['privacy', 'terms'] as const).map((doc) => (
        <PressableScale
          key={doc}
          haptic="select"
          accessibilityRole="link"
          onPress={() => open(doc)}
          style={styles.link}
        >
          <Text variant="captionStrong" color={colors.textSecondary}>
            {t(doc === 'privacy' ? 'legal.privacyLink' : 'legal.termsLink')}
          </Text>
        </PressableScale>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: spacing.lg },
  link: { minHeight: sizes.touchTarget, justifyContent: 'center' },
});
