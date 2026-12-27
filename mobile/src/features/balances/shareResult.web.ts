import { setStringAsync } from 'expo-clipboard';

// Capturing in a browser needs another library, and the browser is only a preview.
export const canShareImage = false;
export const shareTextLabel = 'Copy as text';

export async function shareText(text: string): Promise<string> {
  await setStringAsync(text);
  return 'Copied. Paste it into your chat.';
}

export async function shareImage(): Promise<void> {
  throw new Error('Images can only be shared from the phone app.');
}
