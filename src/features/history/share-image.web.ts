import type { RefObject } from 'react';

import type { CardRef } from './share-card';

export type ShareResult = 'shared' | 'copied';

/**
 * Web version: browsers can't take a picture of the page without an extra library,
 * so the web shares the text. Where the browser has no share menu (most desktops),
 * the text is copied to the clipboard instead.
 */
export async function shareCardImage(
  _card: RefObject<CardRef | null>,
  options: { dialogTitle: string; fallbackText: string },
): Promise<ShareResult> {
  if (typeof navigator.share === 'function') {
    await navigator.share({ title: options.dialogTitle, text: options.fallbackText });
    return 'shared';
  }
  await navigator.clipboard.writeText(options.fallbackText);
  return 'copied';
}
