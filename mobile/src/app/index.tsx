import { router, Stack } from 'expo-router';

import { Button, Screen, Txt } from '@/components/ui';
import { AppearanceButton } from '@/features/trip/AppearanceButton';
import { EmptyState } from '@/features/trip/EmptyState';
import { TripCard } from '@/features/trip/TripCard';
import { useTrips } from '@/store/tripStore';

export default function TripsScreen() {
  const trips = useTrips().reverse();
  return (
    <Screen footer={<Button icon="add" label="New trip" onPress={() => router.push('/trip/new')} />}>
      <Stack.Screen options={{ title: 'Splitrek', headerRight: () => <AppearanceButton /> }} />
      {trips.map(({ trip, people, entries }) =>
        trip ? <TripCard key={trip.id} trip={trip} people={people} entries={entries} /> : null,
      )}
      {trips.length === 0 ? (
        <EmptyState icon="airplane" title="Share trip costs fairly">
          <Txt color="muted" align="center">
            Note who paid for what, in any currency. Splitrek works out who owes whom, even without internet.
          </Txt>
        </EmptyState>
      ) : null}
      <Button kind="secondary" icon="people-outline" label="Join a friend's trip" onPress={() => router.push('/join')} />
      <Button
        kind="secondary"
        icon="cloud-upload-outline"
        label="Import backup"
        onPress={() => router.push('/import')}
      />
    </Screen>
  );
}
