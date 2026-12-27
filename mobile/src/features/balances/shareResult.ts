import { isAvailableAsync, shareAsync } from 'expo-sharing';
import type { RefObject } from 'react';
import { Share } from 'react-native';
import type { ViewInstance } from 'react-native';
import { captureRef } from 'react-native-view-shot';

export const canShareImage = true;
export const shareTextLabel = 'Share as text';

export async function shareText(text: string): Promise<string> {
  await Share.share({ message: text });
  return '';
}

export async function shareImage(card: RefObject<ViewInstance | null>): Promise<void> {
  if (!(await isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  const path = await captureRef(card, { format: 'png', fileName: 'who-pays-whom' });
  const uri = path.startsWith('file://') ? path : `file://${path}`;
  await shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Who pays whom' });
}
