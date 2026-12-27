import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button, Card, Screen, Txt } from '@/components/ui';
import { deliverFile, deliverVerb } from '@/features/backup/deliverFile';
import { tripFile } from '@/features/backup/tripFiles';
import type { ExportFormat } from '@/features/backup/tripFiles';
import { ProblemList } from '@/features/balances/ProblemList';
import { tripBalances } from '@/features/balances/settlement';
import { TripMissing } from '@/features/balances/TripMissing';
import { errorText } from '@/features/balances/wording';
import { getEvents, useTrip } from '@/store/tripStore';

const options: { format: ExportFormat; title: string; description: string; button: string }[] = [
  {
    format: 'xlsx',
    title: 'Spreadsheet',
    description: 'Excel file with entries, balances and payments. Also opens in Google Sheets and LibreOffice.',
    button: 'XLSX',
  },
  {
    format: 'csv',
    title: 'Plain table',
    description: 'CSV file with one row per entry.',
    button: 'CSV',
  },
  {
    format: 'json',
    title: 'Backup',
    description: 'The whole trip with its edit history. Import it on another phone, or on this one if the app is reinstalled.',
    button: 'backup',
  },
];

export default function ExportScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const state = useTrip(tripId);
  const [busy, setBusy] = useState<ExportFormat>();
  const [failure, setFailure] = useState<{ format: ExportFormat; message: string }>();
  if (!state?.trip) return <TripMissing />;

  const { trip } = state;
  const { problems } = tripBalances(trip, state).ledger;

  const deliver = async (format: ExportFormat) => {
    setBusy(format);
    setFailure(undefined);
    try {
      await deliverFile(tripFile(format, trip, state, getEvents(trip.id)));
    } catch (cause) {
      setFailure({ format, message: errorText(cause) });
    }
    setBusy(undefined);
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Export' }} />
      <Txt color="muted">{`Files contain the names and spending of everyone in ${trip.name}.`}</Txt>
      {options.map(({ format, title, description, button }) => (
        <Card key={format}>
          <Txt variant="heading">{title}</Txt>
          <Txt color="muted">{description}</Txt>
          <Button
            label={`${deliverVerb} ${button}`}
            kind="secondary"
            busy={busy === format}
            disabled={busy !== undefined}
            onPress={() => deliver(format)}
          />
          {failure?.format === format ? (
            <Txt color="negative">{`Could not export the file: ${failure.message}`}</Txt>
          ) : null}
        </Card>
      ))}
      {problems.length > 0 ? (
        <ProblemList trip={trip} entries={state.entries} problems={problems} heading="Missing from the totals" />
      ) : null}
    </Screen>
  );
}
