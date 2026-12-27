import { router, Stack } from 'expo-router';

import { Button, Screen, Txt } from '@/components/ui';

export function TripMissing() {
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Trip not found' }} />
      <Txt variant="heading">This trip is not on this phone</Txt>
      <Button label="Go to trips" onPress={() => router.replace('/')} />
    </Screen>
  );
}
