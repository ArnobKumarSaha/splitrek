import type { GroupCash, Ledger, Person, Trip } from '@splitrek/core';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, Txt } from '@/components/ui';
import { holdingLines } from '@/features/cash/cash';

import { money } from './entryText';
import { PersonBalance } from './PersonBalance';
import { UncountedNote } from './UncountedNote';

interface BalanceSummaryProps {
  trip: Trip;
  people: Person[];
  ledger: Ledger;
  /** Missing when the trip never used group cash. */
  cash: GroupCash | undefined;
}

export function BalanceSummary({ trip, people, ledger, cash }: BalanceSummaryProps) {
  const isAllSettled = people.every((person) => !ledger.net[person.id]);
  const uncounted = new Set(ledger.problems.map((problem) => problem.entryId)).size;
  return (
    <Card>
      <View>
        <Txt variant="small" color="muted">
          Total spent
        </Txt>
        <Txt variant="title">{money(ledger.totalSpent, trip.currency)}</Txt>
      </View>
      <UncountedNote uncounted={uncounted} />
      <View>
        {people.map((person) => {
          const net = ledger.net[person.id] ?? 0;
          return (
            <PersonBalance
              key={person.id}
              person={person}
              net={isAllSettled ? 0 : net + (ledger.held[person.id] ?? 0)}
              isSettled={net === 0}
              currency={trip.currency}
              holdings={cash ? holdingLines(cash.holdings, person.id) : []}
            />
          );
        })}
      </View>
      {cash && cash.holdings.length > 0 ? (
        <Txt variant="small" color="muted">
          Holding group cash is not a debt, so it is listed separately. Settle up takes it into account.
        </Txt>
      ) : null}
      <Button
        kind="secondary"
        icon="checkmark-done"
        label="Settle up"
        onPress={() => router.push({ pathname: '/trip/[tripId]/balances', params: { tripId: trip.id } })}
      />
    </Card>
  );
}
