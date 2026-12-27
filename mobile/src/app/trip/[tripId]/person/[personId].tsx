import { entryPeople } from '@splitrek/core';
import { Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Avatar, Card, Screen, Txt } from '@/components/ui';
import { CashBreakdown } from '@/features/balances/CashBreakdown';
import { ProblemList } from '@/features/balances/ProblemList';
import { toSettlementCurrency, tripBalances } from '@/features/balances/settlement';
import { personStatement } from '@/features/balances/statement';
import { StatementRow } from '@/features/balances/StatementRow';
import { TripMissing } from '@/features/balances/TripMissing';
import { money, nameLookup, netColor, netText } from '@/features/balances/wording';
import { useTrip } from '@/store/tripStore';
import { space } from '@/theme';

const longNameLength = 16;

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
  const sentenceVariant = person.name.length > longNameLength ? 'heading' : 'title';
  const nameOf = nameLookup(people);
  const lines = personStatement(person.id, entries, balances);
  const ownEntries = new Set(entries.filter((entry) => entryPeople(entry).includes(person.id)).map((entry) => entry.id));
  const problems = ledger.problems.filter((problem) => ownEntries.has(problem.entryId));

  return (
    <Screen>
      <Stack.Screen options={{ title: person.name }} />
      <Card>
        <View style={{ alignItems: 'center', gap: space.sm }}>
          <Avatar id={person.id} name={person.name} size={64} />
          <Txt variant={sentenceVariant} align="center">
            {person.name}{' '}
            <Txt variant={sentenceVariant} color={netColor(net)}>
              {net === 0 ? 'is settled up' : `${netText(net, trip.currency)} ${balances.cash ? 'when settling up' : 'in total'}`}
            </Txt>
          </Txt>
          {converted !== undefined && net !== 0 ? (
            <Txt color="muted" align="center">{`about ${money(converted, trip.settlementCurrency)}`}</Txt>
          ) : null}
        </View>
        {balances.cash ? <CashBreakdown balances={balances} cash={balances.cash} personId={person.id} /> : null}
      </Card>
      {problems.length > 0 ? (
        <ProblemList trip={trip} entries={entries} problems={problems} heading="Not counted yet" />
      ) : null}
      <Card>
        <Txt variant="heading">{lines.length === 1 ? '1 entry' : `${lines.length} entries`}</Txt>
        {lines.length > 0 ? (
          <Txt variant="small" color="muted">
            + is money to get back, − is money owed.
            {balances.cash ? ' Group cash someone only holds or passes on changes nothing.' : ''}
          </Txt>
        ) : null}
        <View>
          {lines.map((line) => (
            <StatementRow key={line.entry.id} trip={trip} line={line} nameOf={nameOf} />
          ))}
        </View>
      </Card>
    </Screen>
  );
}
