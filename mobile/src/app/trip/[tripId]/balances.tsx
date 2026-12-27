import { Stack, useLocalSearchParams } from 'expo-router';

import { Screen } from '@/components/ui';
import { HoldersNote } from '@/features/balances/HoldersNote';
import { PeopleBalances } from '@/features/balances/PeopleBalances';
import { ProblemList } from '@/features/balances/ProblemList';
import { tripBalances } from '@/features/balances/settlement';
import { SettleUp } from '@/features/balances/SettleUp';
import { Spending } from '@/features/balances/Spending';
import { TripMissing } from '@/features/balances/TripMissing';
import { useTrip } from '@/store/tripStore';

export default function BalancesScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const state = useTrip(tripId);
  if (!state?.trip) return <TripMissing />;

  const balances = tripBalances(state.trip, state);
  const { problems } = balances.ledger;
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Settle up' }} />
      {problems.length > 0 ? (
        <ProblemList
          trip={state.trip}
          entries={state.entries}
          problems={problems}
          heading="Fix these before settling up"
        />
      ) : null}
      <HoldersNote balances={balances} />
      {problems.length === 0 ? <SettleUp balances={balances} hasEntries={state.entries.length > 0} /> : null}
      <PeopleBalances balances={balances} />
      <Spending balances={balances} />
    </Screen>
  );
}
