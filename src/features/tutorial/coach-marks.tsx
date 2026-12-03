import { useEffect, useState, type ComponentRef, type RefObject } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { Button } from '@/components/button';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { colors, motion, onPhoto, radius, screenPadding, sizes, spacing } from '@/theme';

/** A ref to any view the tour can point at. */
export type TargetView = ComponentRef<typeof View>;

export type CoachStep = {
  id: string;
  /** The element to point at. Steps whose element isn't on screen are skipped. */
  target: RefObject<TargetView | null>;
  title: string;
  body: string;
};

type Hole = { x: number; y: number; width: number; height: number };

/** Room around the highlighted element. */
const PAD = spacing.sm;
const BUBBLE_MAX = 340;

/** Where the element is on screen, or null if it isn't there (not mounted, off screen). */
function measure(target: RefObject<TargetView | null>, screenHeight: number): Promise<Hole | null> {
  return new Promise((resolve) => {
    const node = target.current;
    if (!node) return resolve(null);
    node.measureInWindow((x, y, width, height) => {
      const visible = width > 0 && height > 0 && y >= 0 && y + height <= screenHeight;
      resolve(
        visible
          ? { x: x - PAD, y: y - PAD, width: width + PAD * 2, height: height + PAD * 2 }
          : null,
      );
    });
  });
}

/**
 * A guided tour: the screen dims except for one element, with a bubble explaining it.
 * "Next" (or a tap anywhere) goes on; "Skip" ends it. Works the same on web.
 */
export function CoachMarks({ steps, onDone }: { steps: CoachStep[]; onDone: () => void }) {
  const { t } = useTranslation();
  const window = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [hole, setHole] = useState<Hole | null>(null);
  const step = steps[index];

  useEffect(() => {
    if (!step) return;
    let cancelled = false;
    void measure(step.target, window.height).then((found) => {
      if (cancelled) return;
      // Nothing to point at: go to the next step (or finish).
      if (!found) setIndex((current) => current + 1);
      else setHole(found);
    });
    return () => {
      cancelled = true;
    };
  }, [step, window.height]);

  useEffect(() => {
    if (!step) onDone();
  }, [step, onDone]);

  if (!step || !hole) return null;

  const last = index === steps.length - 1;
  const next = () => {
    setHole(null);
    setIndex(index + 1);
  };
  const bubbleWidth = Math.min(window.width - screenPadding * 2, BUBBLE_MAX);
  const bubbleLeft = Math.min(
    Math.max(screenPadding, hole.x + hole.width / 2 - bubbleWidth / 2),
    window.width - screenPadding - bubbleWidth,
  );
  // Below the element if it is in the top half of the screen, otherwise above it.
  const below = hole.y + hole.height / 2 < window.height / 2;
  const bubblePosition = below
    ? { top: hole.y + hole.height + spacing.md }
    : { bottom: window.height - hole.y + spacing.md };

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onDone}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={last ? onDone : next}
        accessible={false}
        importantForAccessibility="no"
      >
        {/* Four dim panels around the hole. */}
        <View style={[styles.dim, { left: 0, right: 0, top: 0, height: Math.max(0, hole.y) }]} />
        <View style={[styles.dim, { left: 0, right: 0, top: hole.y + hole.height, bottom: 0 }]} />
        <View
          style={[
            styles.dim,
            { left: 0, width: Math.max(0, hole.x), top: hole.y, height: hole.height },
          ]}
        />
        <View
          style={[
            styles.dim,
            { left: hole.x + hole.width, right: 0, top: hole.y, height: hole.height },
          ]}
        />
        <View
          pointerEvents="none"
          style={[
            styles.ring,
            { left: hole.x, top: hole.y, width: hole.width, height: hole.height },
          ]}
        />
      </Pressable>

      <Animated.View
        key={step.id}
        entering={reduceMotion ? undefined : FadeIn.duration(motion.duration.base)}
        style={[styles.bubble, bubblePosition, { left: bubbleLeft, width: bubbleWidth }]}
        accessibilityViewIsModal
      >
        <Text variant="captionStrong" color={colors.accentText}>
          {t('tutorial.progress', { current: index + 1, total: steps.length })}
        </Text>
        <Text variant="headline" accessibilityRole="header">
          {step.title}
        </Text>
        <Text variant="body" color={colors.textSecondary}>
          {step.body}
        </Text>
        <View style={styles.buttons}>
          {!last ? (
            <PressableScale accessibilityRole="button" onPress={onDone} style={styles.skip}>
              <Text variant="label" color={colors.textSecondary}>
                {t('welcome.skip')}
              </Text>
            </PressableScale>
          ) : null}
          <Button
            label={last ? t('tutorial.done') : t('tutorial.next')}
            onPress={last ? onDone : next}
            style={styles.flex}
          />
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  dim: { position: 'absolute', backgroundColor: onPhoto.scrim },
  ring: {
    position: 'absolute',
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  bubble: {
    position: 'absolute',
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.xs },
  skip: { minHeight: sizes.touchTarget, justifyContent: 'center', paddingHorizontal: spacing.sm },
});
