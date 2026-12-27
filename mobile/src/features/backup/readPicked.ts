import type { DocumentPickerAsset } from 'expo-document-picker';
import { File } from 'expo-file-system';

export const readPicked = (asset: DocumentPickerAsset): Promise<string> => new File(asset.uri).text();
