export interface ExportFile {
  name: string;
  mimeType: string;
  content: Uint8Array<ArrayBuffer>;
}
