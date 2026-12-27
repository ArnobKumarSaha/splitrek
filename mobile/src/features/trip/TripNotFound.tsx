import { router, Stack } from 'expo-router';

import { Button, Screen, Txt } from '@/components/ui';

export function TripNotFound() {
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Trip not found' }} />
      <Txt variant="heading">This trip is not on this device</Txt>
      <Txt color="muted">It may have been removed. If you have a backup file, you can import it from the trip list.</Txt>
      <Button label="Go to trips" onPress={() => router.dismissTo('/')} />
    </Screen>
  );
}
