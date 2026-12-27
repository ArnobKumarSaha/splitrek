import { decimalText } from './table.ts';
import type { Cell } from './table.ts';
import { storedZip } from './zip.ts';

export interface Sheet {
  name: string;
  rows: Cell[][];
}

const xmlHeader = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const mainNs = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const relationNs = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const packageNs = 'http://schemas.openxmlformats.org/package/2006';
const contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml';

const escapes: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

const escapeXml = (text: string) =>
  text
    // XML 1.0 has no way to write these characters, not even escaped.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/[&<>"]/g, (character) => escapes[character] ?? '');

function columnName(index: number): string {
  const letter = String.fromCharCode(65 + (index % 26));
  return index < 26 ? letter : columnName(Math.floor(index / 26) - 1) + letter;
}

function cellXml(cell: Cell, reference: string): string {
  if (cell === undefined || cell === '') return '';
  if (typeof cell !== 'string') return `<c r="${reference}"><v>${decimalText(cell)}</v></c>`;
  return `<c r="${reference}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(cell)}</t></is></c>`;
}

function sheetXml({ rows }: Sheet): string {
  const body = rows.map((row, rowIndex) => {
    const cells = row.map((cell, index) => cellXml(cell, `${columnName(index)}${rowIndex + 1}`));
    return `<row r="${rowIndex + 1}">${cells.join('')}</row>`;
  });
  const columns = Math.max(1, ...rows.map((row) => row.length));
  return `${xmlHeader}<worksheet xmlns="${mainNs}"><cols><col min="1" max="${columns}" width="20" customWidth="1"/></cols><sheetData>${body.join('')}</sheetData></worksheet>`;
}

export function toXlsx(sheets: Sheet[]): Uint8Array<ArrayBuffer> {
  const path = (index: number) => `worksheets/sheet${index + 1}.xml`;
  const overrides = sheets.map((_, index) => `<Override PartName="/xl/${path(index)}" ContentType="${contentType}.worksheet+xml"/>`);
  const listed = sheets.map((sheet, index) => `<sheet name="${escapeXml(sheet.name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`);
  const relations = sheets.map((_, index) => `<Relationship Id="rId${index + 1}" Type="${relationNs}/worksheet" Target="${path(index)}"/>`);
  return storedZip([
    {
      name: '[Content_Types].xml',
      content: `${xmlHeader}<Types xmlns="${packageNs}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="${contentType}.sheet.main+xml"/>${overrides.join('')}</Types>`,
    },
    {
      name: '_rels/.rels',
      content: `${xmlHeader}<Relationships xmlns="${packageNs}/relationships"><Relationship Id="rId1" Type="${relationNs}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    },
    {
      name: 'xl/workbook.xml',
      content: `${xmlHeader}<workbook xmlns="${mainNs}" xmlns:r="${relationNs}"><sheets>${listed.join('')}</sheets></workbook>`,
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      content: `${xmlHeader}<Relationships xmlns="${packageNs}/relationships">${relations.join('')}</Relationships>`,
    },
    ...sheets.map((sheet, index) => ({ name: `xl/${path(index)}`, content: sheetXml(sheet) })),
  ]);
}
