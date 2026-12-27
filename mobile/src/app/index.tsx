import Ionicons from '@expo/vector-icons/Ionicons';
import { computeLedger } from '@splitrek/core';
import type { Entry, Person, Trip } from '@splitrek/core';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, ListRow, Screen, Txt } from '@/components/ui';
import { Columns } from '@/features/trip/Columns';
import { count, money } from '@/features/trip/entryText';
import { useTrips } from '@/store/tripStore';
import { space, useTheme } from '@/theme';

function TripCard({ trip, people, entries }: { trip: Trip; people: Person[]; entries: Entry[] }) {
  const theme = useTheme();
  const ledger = computeLedger(trip, people, entries);
  const uncounted = new Set(ledger.problems.map((problem) => problem.entryId)).size;
  const facts = [
    count(people.length, 'person', 'people'),
    `${money(ledger.totalSpent, trip.currency)} spent`,
    ...(uncounted > 0 ? [`${count(uncounted, 'entry', 'entries')} not counted`] : []),
  ];
  return (
    <Card>
      <ListRow
        title={trip.name}
        subtitle={facts.join(' · ')}
        right={<Ionicons name="chevron-forward" size={20} color={theme.muted} />}
        onPress={() => router.push({ pathname: '/trip/[tripId]', params: { tripId: trip.id } })}
      />
    </Card>
  );
}

export default function TripsScreen() {
  const trips = useTrips().reverse();
  return (
    <Screen
      footer={
        <Columns>
          <Button kind="secondary" label="Import backup" onPress={() => router.push('/import')} />
          <Button label="New trip" onPress={() => router.push('/trip/new')} />
        </Columns>
      }>
      {trips.map(({ trip, people, entries }) =>
        trip ? <TripCard key={trip.id} trip={trip} people={people} entries={entries} /> : null,
      )}
      {trips.length === 0 ? (
        <View style={{ gap: space.md, paddingVertical: space.xl }}>
          <Txt variant="title">No trips yet</Txt>
          <Txt color="muted">
            Start a trip, add the people in it, and log who paid for what in any currency. The app works out who owes whom.
          </Txt>
          <Txt color="muted">Everything stays on this device and works without internet.</Txt>
        </View>
      ) : null}
    </Screen>
  );
}
