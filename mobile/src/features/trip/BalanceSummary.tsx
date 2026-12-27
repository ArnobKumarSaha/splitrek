import type { Ledger, Person, Trip } from '@splitrek/core';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, Txt } from '@/components/ui';

import { money } from './entryText';
import { PersonBalance } from './PersonBalance';
import { UncountedNote } from './UncountedNote';

export function BalanceSummary({ trip, people, ledger }: { trip: Trip; people: Person[]; ledger: Ledger }) {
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
        {people.map((person) => (
          <PersonBalance key={person.id} person={person} net={ledger.net[person.id] ?? 0} currency={trip.currency} />
        ))}
      </View>
      <Button
        kind="secondary"
        icon="checkmark-done"
        label="Settle up"
        onPress={() => router.push({ pathname: '/trip/[tripId]/balances', params: { tripId: trip.id } })}
      />
    </Card>
  );
}
