import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

import { PassportScreen } from './passport-screen';
import { PassportShareButton, PassportSharePreview } from './passport-share';
import { RankingSection } from './ranking-section';
import { StampCeremony } from './stamp-ceremony';
import { useNewStamps } from './use-new-stamps';
import { usePassport } from './use-passport';

export function PassportRoute() {
  const { stamp } = useLocalSearchParams<{ stamp?: string }>();
  const { completed, trips } = usePassport();
  const { markStamped } = useNewStamps();
  const [shareOpen, setShareOpen] = useState(false);
  const trip = stamp ? completed.find((candidate) => candidate.id === stamp) : undefined;

  const finish = () => {
    if (trip) markStamped(trip.id);
    router.setParams({ stamp: undefined });
  };

  return (
    <View style={styles.screen}>
      <PassportScreen
        ranking={<RankingSection />}
        actions={<PassportShareButton onPress={() => setShareOpen(true)} />}
      />
      {trip ? (
        <StampCeremony
          key={trip.id}
          trip={trip}
          trips={trips}
          onClose={finish}
          onShare={() => {
            finish();
            setShareOpen(true);
          }}
        />
      ) : null}
      <PassportSharePreview visible={shareOpen} onClose={() => setShareOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
});
