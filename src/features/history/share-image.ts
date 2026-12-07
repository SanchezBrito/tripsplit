import * as Sharing from 'expo-sharing';
import type { RefObject } from 'react';
import { Platform, Share } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { CARD_EXPORT, type CardRef } from './share-card';

export type ShareResult = 'shared' | 'copied';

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
    ...(Platform.OS === 'android' ? { mimeType: 'image/png' } : {}),
  });
  return 'shared';
}
