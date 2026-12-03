import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Thin wrapper so components never call expo-haptics directly.
 * Web has no haptic engine, and a failed vibration must never break a tap.
 */
const enabled = Platform.OS !== 'web';

export const haptics = {
  /** Light tap: buttons, cards. */
  tap: () => {
    if (enabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  /** Long press: a firmer bump that says "more options". */
  press: () => {
    if (enabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  },
  /** A heavy thud: a passport stamp landing. */
  stamp: () => {
    if (enabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
  },
  /** Selection change: pickers, language switch. */
  select: () => {
    if (enabled) void Haptics.selectionAsync().catch(() => {});
  },
  /** Something needs attention (e.g. a budget is running out). */
  warning: () => {
    if (enabled)
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  },
  /** Something was saved. */
  success: () => {
    if (enabled)
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
};
