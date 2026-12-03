import { CircleHelp } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ListGroup } from '@/components/list-group';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { colors, sizes, spacing } from '@/theme';

import { tutorialSeen } from './tutorial-seen';

/** Settings > Help: show the guided tour again next time a trip opens. */
export function TutorialSettings() {
  const { t } = useTranslation();
  const seen = tutorialSeen.useSeen();
  return (
    <ListGroup title={t('tutorial.settingsTitle')}>
      <PressableScale
        accessibilityRole="button"
        disabled={!seen}
        onPress={() => tutorialSeen.reset()}
        style={styles.row}
      >
        <CircleHelp
          size={sizes.icon.md}
          color={colors.textPrimary}
          strokeWidth={sizes.iconStroke}
        />
        <View style={styles.flex}>
          <Text variant="body">{t('tutorial.again')}</Text>
          <Text variant="caption" accessibilityLiveRegion="polite">
            {seen ? t('tutorial.againHint') : t('tutorial.againReady')}
          </Text>
        </View>
      </PressableScale>
    </ListGroup>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: {
    minHeight: sizes.row,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
});
