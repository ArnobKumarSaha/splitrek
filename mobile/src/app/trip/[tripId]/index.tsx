import { computeLedger } from '@splitrek/core';
import { router, Stack, useLocalSearchParams } from 'expo-router';

import { Button, Card, Screen, Txt } from '@/components/ui';
import { AddEntryBar } from '@/features/trip/AddEntryBar';
import { BalanceSummary } from '@/features/trip/BalanceSummary';
import { Columns } from '@/features/trip/Columns';
import { EntryList } from '@/features/trip/EntryList';
import { ProblemsCard } from '@/features/trip/ProblemsCard';
import { TripNotFound } from '@/features/trip/TripNotFound';
import { useTrip } from '@/store/tripStore';

export default function TripScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const state = useTrip(tripId);
  if (!state?.trip) return <TripNotFound />;

  const { trip, people, entries } = state;
  const ledger = computeLedger(trip, people, entries);
  const params = { tripId };
  return (
    <Screen footer={<AddEntryBar tripId={tripId} />}>
      <Stack.Screen options={{ title: trip.name }} />
      <BalanceSummary trip={trip} people={people} ledger={ledger} />
      <Columns>
        <Button kind="secondary" label="Balances" onPress={() => router.push({ pathname: '/trip/[tripId]/balances', params })} />
        <Button kind="secondary" label="Export" onPress={() => router.push({ pathname: '/trip/[tripId]/export', params })} />
        <Button kind="secondary" label="Settings" onPress={() => router.push({ pathname: '/trip/[tripId]/settings', params })} />
      </Columns>
      <ProblemsCard tripId={tripId} entries={entries} problems={ledger.problems} />
      {entries.length === 0 ? (
        <Card>
          <Txt variant="heading">No entries yet</Txt>
          <Txt color="muted">
            Add the first expense, or log cash handed over between people and money exchanged into another currency.
          </Txt>
        </Card>
      ) : (
        <EntryList tripId={tripId} people={people} entries={entries} />
      )}
    </Screen>
  );
}
