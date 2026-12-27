import type { Trip, TripEvent, TripState } from '@splitrek/core';

import { localDate } from '../balances/date.ts';
import { toBackup } from './backup.ts';
import { toCsv } from './csv.ts';
import type { ExportFile } from './exportFile.ts';
import { entryTable } from './table.ts';
import { tripSheets } from './workbook.ts';
import { toXlsx } from './xlsx.ts';

export type ExportFormat = 'csv' | 'xlsx' | 'json';

const mimeTypes: Record<ExportFormat, string> = {
  csv: 'text/csv',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  json: 'application/json',
};

function fileContent(format: ExportFormat, trip: Trip, state: TripState, events: TripEvent[]) {
  switch (format) {
    case 'csv':
      return new TextEncoder().encode(toCsv(entryTable(trip, state.people, state.entries)));
    case 'xlsx':
      return toXlsx(tripSheets(trip, state.people, state.entries));
    case 'json':
      return new TextEncoder().encode(toBackup(events));
  }
}

export function tripFile(format: ExportFormat, trip: Trip, state: TripState, events: TripEvent[]): ExportFile {
  const slug = trip.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'trip';
  const kind = format === 'json' ? '-backup' : '';
  return {
    name: `${slug}${kind}-${localDate(new Date())}.${format}`,
    mimeType: mimeTypes[format],
    content: fileContent(format, trip, state, events),
  };
}
