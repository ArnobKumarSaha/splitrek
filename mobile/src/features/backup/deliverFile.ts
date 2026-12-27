import { File, Paths } from 'expo-file-system';
import { isAvailableAsync, shareAsync } from 'expo-sharing';

import type { IconName } from '@/lib/icons';

import type { ExportFile } from './exportFile';

export const deliverVerb = 'Share';
export const deliverIcon: IconName = 'share-outline';

export async function deliverFile({ name, mimeType, content }: ExportFile): Promise<void> {
  if (!(await isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(content);
  await shareAsync(file.uri, { mimeType, dialogTitle: name });
}
