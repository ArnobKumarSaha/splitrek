import { Stack, useLocalSearchParams } from 'expo-router';

import { Screen } from '@/components/ui';
import { CurrenciesSetting } from '@/features/trip/CurrenciesSetting';
import { NameSetting } from '@/features/trip/NameSetting';
import { PeopleSetting } from '@/features/trip/PeopleSetting';
import { RatesSetting } from '@/features/trip/RatesSetting';
import { RemoveTripSetting } from '@/features/trip/RemoveTripSetting';
import { TripNotFound } from '@/features/trip/TripNotFound';
import { useTrip } from '@/store/tripStore';

export default function TripSettingsScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const state = useTrip(tripId);
  if (!state?.trip) return <TripNotFound />;

  const { trip, people, entries } = state;
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Trip settings' }} />
      <NameSetting trip={trip} />
      <PeopleSetting tripId={tripId} people={people} entries={entries} />
      <CurrenciesSetting trip={trip} hasEntries={entries.length > 0} />
      <RatesSetting trip={trip} people={people} entries={entries} />
      <RemoveTripSetting trip={trip} />
    </Screen>
  );
}
