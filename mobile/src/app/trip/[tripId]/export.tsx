import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Icon, Screen, Txt } from '@/components/ui';
import { deliverFile } from '@/features/backup/deliverFile';
import { ExportOption } from '@/features/backup/ExportOption';
import { tripFile } from '@/features/backup/tripFiles';
import type { ExportFormat } from '@/features/backup/tripFiles';
import { ProblemList } from '@/features/balances/ProblemList';
import { tripBalances } from '@/features/balances/settlement';
import { TripMissing } from '@/features/balances/TripMissing';
import { errorText } from '@/features/balances/wording';
import type { IconName } from '@/lib/icons';
import { getEvents, useTrip } from '@/store/tripStore';
import { space } from '@/theme';

const options: { format: ExportFormat; icon: IconName; title: string; description: string }[] = [
  { format: 'xlsx', icon: 'grid', title: 'Excel', description: 'Entries, balances and payments. Opens in Google Sheets too.' },
  { format: 'csv', icon: 'list', title: 'CSV', description: 'A plain table with one row per entry.' },
  { format: 'json', icon: 'archive', title: 'Backup', description: 'The whole trip, to import on another phone.' },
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
      {options.map(({ format, icon, title, description }) => (
        <ExportOption
          key={format}
          icon={icon}
          title={title}
          description={description}
          isBusy={busy === format}
          isDisabled={busy !== undefined}
          error={failure?.format === format ? `Could not export the file: ${failure.message}` : ''}
          onPress={() => deliver(format)}
        />
      ))}
      <View style={{ flexDirection: 'row', gap: space.sm, paddingHorizontal: space.sm }}>
        <Icon name="lock-closed" size={18} color="muted" />
        <View style={{ flex: 1 }}>
          <Txt variant="small" color="muted">
            {`Files contain the names and spending of everyone in ${trip.name}. Share them only with people you trust.`}
          </Txt>
        </View>
      </View>
      {problems.length > 0 ? (
        <ProblemList trip={trip} entries={state.entries} problems={problems} heading="Missing from the totals" />
      ) : null}
    </Screen>
  );
}
