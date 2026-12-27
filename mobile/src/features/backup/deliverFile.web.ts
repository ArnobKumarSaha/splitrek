import type { ExportFile } from './exportFile';

export const deliverVerb = 'Download';

export async function deliverFile({ name, mimeType, content }: ExportFile): Promise<void> {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
