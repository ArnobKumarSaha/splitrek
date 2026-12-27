import { computeGroupCash, computeLedger } from '@splitrek/core';
import { Stack, useLocalSearchParams } from 'expo-router';

import { Screen, Txt } from '@/components/ui';
import { isCashInUse } from '@/features/cash/cash';
import { CashCard } from '@/features/cash/CashCard';
import { ConflictsCard } from '@/features/sync/ConflictsCard';
import { SyncLine } from '@/features/sync/SyncLine';
import { AddEntryBar } from '@/features/trip/AddEntryBar';
import { AvatarStack } from '@/features/trip/AvatarStack';
import { BalanceSummary } from '@/features/trip/BalanceSummary';
import { EmptyState } from '@/features/trip/EmptyState';
import { EntryList } from '@/features/trip/EntryList';
import { ProblemsCard } from '@/features/trip/ProblemsCard';
import { QuickEntryBar } from '@/features/trip/QuickEntryBar';
import { TripHeaderActions } from '@/features/trip/TripHeaderActions';
import { TripNotFound } from '@/features/trip/TripNotFound';
import { useTrip } from '@/store/tripStore';

export default function TripScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const state = useTrip(tripId);
  if (!state?.trip) return <TripNotFound />;

  const { trip, people, entries } = state;
  const ledger = computeLedger(trip, people, entries);
  const cash = isCashInUse(entries) ? computeGroupCash(people, entries) : undefined;
  return (
    <Screen footer={<AddEntryBar tripId={tripId} />}>
      <Stack.Screen options={{ title: trip.name, headerRight: () => <TripHeaderActions tripId={tripId} /> }} />
      <SyncLine tripId={tripId} />
      <ConflictsCard tripId={tripId} state={state} />
      {people.length > 0 ? <QuickEntryBar tripId={tripId} example={people[0]?.name} /> : null}
      {entries.length === 0 ? (
        <EmptyState icon="receipt" title="Add your first expense">
          <AvatarStack people={people} />
          <Txt color="muted" align="center">
            Enter what was bought, who paid and who shared it. You will see here who owes what.
          </Txt>
          <Txt variant="small" color="muted" align="center">
            Transfer: cash given to a friend. Exchange: money changed to another currency. Refund: money that came back. Collect cash: money
            brought together for the group, and who keeps it.
          </Txt>
        </EmptyState>
      ) : (
        <>
          <BalanceSummary trip={trip} people={people} ledger={ledger} cash={cash} />
          {cash ? <CashCard tripId={tripId} people={people} entries={entries} cash={cash} /> : null}
          <ProblemsCard tripId={tripId} entries={entries} problems={ledger.problems} />
          <EntryList trip={trip} people={people} entries={entries} shares={ledger.shares} />
        </>
      )}
    </Screen>
  );
}
