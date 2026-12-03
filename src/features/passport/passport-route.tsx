import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

import { PassportScreen } from './passport-screen';
import { RankingSection } from './ranking-section';
import { StampCeremony } from './stamp-ceremony';
import { useNewStamps } from './use-new-stamps';
import { usePassport } from './use-passport';

/**
 * /passport. With ?stamp=<trip id> (a trip just completed), the stamp ceremony plays
 * on top first; closing it leaves you on the passport with the new stamp.
 */
export function PassportRoute() {
  const { stamp } = useLocalSearchParams<{ stamp?: string }>();
  const { completed, trips } = usePassport();
  const { markStamped } = useNewStamps();
  // Only a trip of mine that really is completed can be stamped.
  const trip = stamp ? completed.find((candidate) => candidate.id === stamp) : undefined;

  const finish = () => {
    if (trip) markStamped(trip.id);
    router.setParams({ stamp: undefined });
  };

  return (
    <View style={styles.screen}>
      <PassportScreen ranking={<RankingSection />} />
      {trip ? <StampCeremony key={trip.id} trip={trip} trips={trips} onClose={finish} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
});
