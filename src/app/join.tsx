import { router } from 'expo-router';
import { KeyRound } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/button';
import { ScreenHeader } from '@/components/screen-header';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { TripError } from '@/features/trips/api';
import { inviteCodeSchema } from '@/features/trips/schemas';
import { useJoinTrip } from '@/features/trips/use-trips';
import { haptics } from '@/lib/haptics';
import { colors, screenPadding, spacing } from '@/theme';

export default function JoinTripScreen() {
  const { t } = useTranslation();
  const joinTrip = useJoinTrip();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const parsed = inviteCodeSchema.safeParse(code);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'join.errors.invalidFormat');
      return;
    }
    setError(null);
    try {
      const id = await joinTrip.mutateAsync(parsed.data);
      haptics.success();
      // "joined" makes the trip ask whether you are one of its guests (if it has any).
      router.replace({ pathname: '/trips/[id]', params: { id, joined: '1' } });
    } catch (caught) {
      setError(caught instanceof TripError ? caught.key : 'trips.errors.generic');
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader
        title={t('join.title')}
        dismiss="close"
        dismissLabel={t('common.close')}
        onDismiss={() => router.back()}
      />
      <Text variant="body" color={colors.textSecondary}>
        {t('join.body')}
      </Text>
      <TextField
        label={t('join.code')}
        icon={KeyRound}
        value={code}
        onChangeText={setCode}
        autoCapitalize="characters"
        autoCorrect={false}
        autoFocus
        maxLength={300}
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
        error={error ? t(error as 'join.errors.notFound') : undefined}
      />
      <Button
        label={t('join.submit')}
        size="lg"
        onPress={() => void submit()}
        loading={joinTrip.isPending}
      />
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
    gap: spacing.xl,
  },
});
