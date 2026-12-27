import { router, Stack, useLocalSearchParams } from 'expo-router';

import { TripMissing } from '@/features/balances/TripMissing';
import { CountCash } from '@/features/cash/CountCash';
import { useTrip } from '@/store/tripStore';

export default function CountScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const state = useTrip(tripId);
  if (!state?.trip) return <TripMissing />;

  const leave = () => {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/trip/[tripId]/cash', params: { tripId } });
  };
  return (
    <>
      <Stack.Screen options={{ title: 'Count cash' }} />
      <CountCash trip={state.trip} people={state.people} entries={state.entries} onDone={leave} />
    </>
  );
}
