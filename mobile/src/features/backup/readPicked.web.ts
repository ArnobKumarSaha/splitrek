import type { DocumentPickerAsset } from 'expo-document-picker';

export async function readPicked(asset: DocumentPickerAsset): Promise<string> {
  if (!asset.file) throw new Error('The browser did not provide the file.');
  return asset.file.text();
}
