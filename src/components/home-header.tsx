import { Plus, UserPlus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { Person } from '@/features/trips/types';
import { colors, radius, sizes, spacing } from '@/theme';

import { Avatar } from './avatar';
import { IconButton } from './icon-button';
import { PressableScale } from './pressable-scale';

type Props = {
  me: Person;
  onAccountPress?: () => void;
  onJoinPress?: () => void;
  onCreateTripPress?: () => void;
};

export function HomeHeader({ me, onAccountPress, onJoinPress, onCreateTripPress }: Props) {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={t('header.account')}
        onPress={onAccountPress}
        style={styles.account}
      >
        <Avatar person={me} size="md" />
      </PressableScale>
      <View style={styles.spacer} />
      <IconButton
        icon={UserPlus}
        accessibilityLabel={t('header.joinTrip')}
        onPress={onJoinPress}
        onHero
      />
      <IconButton
        icon={Plus}
        variant="accent"
        accessibilityLabel={t('header.createTrip')}
        onPress={onCreateTripPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  account: {
    width: sizes.avatar.md + spacing.xs,
    height: sizes.avatar.md + spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spacer: { flex: 1 },
});
