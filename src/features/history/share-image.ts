import * as Sharing from 'expo-sharing';
import type { RefObject } from 'react';
import { Platform, Share } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { CARD_EXPORT, type CardRef } from './share-card';

export type ShareResult = 'shared' | 'copied';

/**
 * Takes a picture of the card and opens the phone's share menu with it
 * (WhatsApp, Instagram, Messages...). If the phone can't share files, it shares
 * the text version instead.
 */
export async function shareCardImage(
  card: RefObject<CardRef | null>,
  options: { dialogTitle: string; fallbackText: string },
): Promise<ShareResult> {
  if (!card.current || !(await Sharing.isAvailableAsync())) {
    await Share.share({ message: options.fallbackText });
    return 'shared';
  }
  const uri = await captureRef(card, {
    format: 'png',
    quality: 1,
    result: 'tmpfile',
    ...CARD_EXPORT,
  });
  await Sharing.shareAsync(uri, {
    dialogTitle: options.dialogTitle,
    // iOS reads the type from the file's .png extension; giving it again would add a
    // second extension to the file name. Android needs it explicitly.
    ...(Platform.OS === 'android' ? { mimeType: 'image/png' } : {}),
  });
  return 'shared';
}
