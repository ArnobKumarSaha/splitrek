import { entryPeople } from '@splitrek/core';
import { Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Card, Screen, Txt } from '@/components/ui';
import { ProblemList } from '@/features/balances/ProblemList';
import { toSettlementCurrency, tripBalances } from '@/features/balances/settlement';
import { personStatement } from '@/features/balances/statement';
import { StatementRow } from '@/features/balances/StatementRow';
import { TripMissing } from '@/features/balances/TripMissing';
import { money, netColor, netText } from '@/features/balances/wording';
import { useTrip } from '@/store/tripStore';

export default function PersonScreen() {
  const { tripId, personId } = useLocalSearchParams<{ tripId: string; personId: string }>();
  const state = useTrip(tripId);
  if (!state?.trip) return <TripMissing />;

  const { trip, people, entries } = state;
  const person = people.find((candidate) => candidate.id === personId);
  if (!person) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Person not found' }} />
        <Txt variant="heading">This person is not in the trip</Txt>
      </Screen>
    );
  }

  const balances = tripBalances(trip, state);
  const { ledger } = balances;
  const net = ledger.net[person.id] ?? 0;
  const converted = toSettlementCurrency(Math.abs(net), balances);
  const lines = personStatement(person.id, entries, ledger);
  const ownEntries = new Set(entries.filter((entry) => entryPeople(entry).includes(person.id)).map((entry) => entry.id));
  const problems = ledger.problems.filter((problem) => ownEntries.has(problem.entryId));

  return (
    <Screen>
      <Stack.Screen options={{ title: person.name }} />
      <Card>
        <Txt variant="heading">{person.name}</Txt>
        <Txt variant="title" color={netColor(net)}>
          {netText(net, trip.currency)}
        </Txt>
        {converted !== undefined && net !== 0 ? (
          <Txt color="muted">{`About ${money(converted, trip.settlementCurrency)}`}</Txt>
        ) : null}
        <Txt variant="small" color="muted">
          Everything put in, minus everything received.
        </Txt>
      </Card>
      {problems.length > 0 ? (
        <ProblemList trip={trip} entries={entries} problems={problems} heading="Not counted yet" />
      ) : null}
      <Card>
        <Txt variant="heading">{lines.length === 1 ? '1 entry' : `${lines.length} entries`}</Txt>
        <View>
          {lines.map((line) => (
            <StatementRow key={line.entry.id} trip={trip} line={line} />
          ))}
        </View>
      </Card>
    </Screen>
  );
}
