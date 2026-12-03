import { HandCoins, ReceiptText, Wallet, type LucideIcon } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { onboardingSeen } from '@/features/onboarding/onboarding-seen';
import { haptics } from '@/lib/haptics';
import { colors, radius, screenPadding, sizes, spacing } from '@/theme';

type Slide = { key: 'plan' | 'split' | 'settle'; icon: LucideIcon };

/** What TripSplit does, in the order a trip happens: plan, spend, settle. */
const SLIDES: Slide[] = [
  { key: 'plan', icon: Wallet },
  { key: 'split', icon: ReceiptText },
  { key: 'settle', icon: HandCoins },
];

const MAX_WIDTH = 440;

/** First launch only: three short screens, then sign in. "Skip" is always there. */
export default function WelcomeScreen() {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const list = useRef<ComponentRef<typeof FlatList<Slide>>>(null);
  const [index, setIndex] = useState(0);
  const last = index === SLIDES.length - 1;

  // Marking it seen switches the route guard, which opens sign-in.
  const finish = () => {
    haptics.success();
    onboardingSeen.markSeen();
  };

  const next = () => {
    if (last) return finish();
    haptics.tap();
    list.current?.scrollToIndex({ index: index + 1 });
    setIndex(index + 1);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <PressableScale
          accessibilityRole="button"
          onPress={finish}
          style={styles.skip}
          hitSlop={spacing.sm}
        >
          <Text variant="label" color={colors.textSecondary}>
            {t('welcome.skip')}
          </Text>
        </PressableScale>
      </View>

      <FlatList
        ref={list}
        data={SLIDES}
        keyExtractor={(slide) => slide.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onMomentumScrollEnd={(event) =>
          setIndex(Math.round(event.nativeEvent.contentOffset.x / width))
        }
        renderItem={({ item }) => <SlideView slide={item} width={width} />}
      />

      <View style={styles.bottom}>
        <View
          style={styles.dots}
          accessible
          accessibilityLabel={t('welcome.step', { index: index + 1, total: SLIDES.length })}
        >
          {SLIDES.map((slide, i) => (
            <View key={slide.key} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
        <Button
          label={last ? t('welcome.start') : t('welcome.next')}
          size="lg"
          onPress={next}
          style={styles.button}
        />
      </View>
    </SafeAreaView>
  );
}

function SlideView({ slide, width }: { slide: Slide; width: number }) {
  const { t } = useTranslation();
  const Icon = slide.icon;
  return (
    <View style={[styles.slide, { width }]}>
      <View style={styles.content}>
        <View style={styles.iconCircle}>
          <Icon size={sizes.icon.xl} color={colors.accentText} strokeWidth={sizes.iconStroke} />
        </View>
        <Text variant="display" style={styles.center} accessibilityRole="header">
          {t(`welcome.${slide.key}.title`)}
        </Text>
        <Text variant="body" color={colors.textSecondary} style={styles.center}>
          {t(`welcome.${slide.key}.body`)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  top: { alignItems: 'flex-end', paddingHorizontal: screenPadding },
  skip: { minHeight: sizes.touchTarget, justifyContent: 'center', paddingHorizontal: spacing.sm },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: screenPadding,
  },
  content: { maxWidth: MAX_WIDTH, alignItems: 'center', gap: spacing.lg },
  iconCircle: {
    width: sizes.touchTarget * 2.5,
    height: sizes.touchTarget * 2.5,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  center: { textAlign: 'center' },
  bottom: {
    alignItems: 'center',
    gap: spacing.lg,
    paddingHorizontal: screenPadding,
    paddingBottom: spacing.lg,
  },
  dots: { flexDirection: 'row', gap: spacing.sm },
  dot: {
    width: spacing.sm,
    height: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.track,
  },
  dotActive: { width: spacing.lg, backgroundColor: colors.accent },
  button: { alignSelf: 'stretch', maxWidth: MAX_WIDTH, width: '100%' },
});
