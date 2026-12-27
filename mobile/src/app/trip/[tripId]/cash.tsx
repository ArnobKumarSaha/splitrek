import { computeGroupCash, computeLedger } from '@splitrek/core';
import { Stack, useLocalSearchParams } from 'expo-router';

import { ActionTiles } from '@/components/ActionTiles';
import { Card, Screen, Txt } from '@/components/ui';
import { TripMissing } from '@/features/balances/TripMissing';
import { cashTotals, isCashInUse } from '@/features/cash/cash';
import { CashTotalsView } from '@/features/cash/CashTotalsView';
import { HolderList } from '@/features/cash/HolderList';
import { openCount, openNewEntry } from '@/features/cash/links';
import { MovementList } from '@/features/cash/MovementList';
import { Shortfalls } from '@/features/cash/Shortfalls';
import { EmptyState } from '@/features/trip/EmptyState';
import { UncountedNote } from '@/features/trip/UncountedNote';
import { useTrip } from '@/store/tripStore';

export default function CashScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const state = useTrip(tripId);
  if (!state?.trip) return <TripMissing />;

  const { trip, people, entries } = state;
  const { holdings, movements, shortfalls } = computeGroupCash(people, entries);
  const problemIds = new Set(computeLedger(trip, people, entries).problems.map((problem) => problem.entryId));
  const uncounted = entries.filter((entry) => problemIds.has(entry.id) && isCashInUse([entry])).length;
  const collect = { icon: 'wallet', label: 'Collect cash', onPress: () => openNewEntry(tripId, { kind: 'pool' }) } as const;
  const others = [
    { icon: 'hand-right', label: 'Hand over', onPress: () => openNewEntry(tripId, { handover: '1' }) },
    { icon: 'calculator', label: 'Count cash', onPress: () => openCount(tripId) },
  ] as const;
  const isEmpty = movements.length === 0;

  return (
    <Screen footer={<ActionTiles actions={isEmpty ? [collect] : [collect, ...others]} />}>
      <Stack.Screen options={{ title: 'Group cash' }} />
      {isEmpty ? (
        <EmptyState icon="wallet" title="No group cash yet">
          <Txt color="muted" align="center">
            When people bring cash for the group, log who brought it and who keeps it.
          </Txt>
          <UncountedNote uncounted={uncounted} />
        </EmptyState>
      ) : (
        <>
          <Card>
            <CashTotalsView totals={cashTotals(entries, movements)} />
            <UncountedNote uncounted={uncounted} />
            <HolderList holdings={holdings} people={people} />
          </Card>
          <Shortfalls tripId={tripId} people={people} shortfalls={shortfalls} />
          <MovementList tripId={tripId} people={people} entries={entries} movements={movements} />
        </>
      )}
    </Screen>
  );
}
