import { Share } from 'react-native';

export const canShareLink = true;

export async function shareLink(link: string): Promise<void> {
  await Share.share({ message: link });
}
