import { router, Stack } from 'expo-router';

import { Button, Screen, Txt } from '@/components/ui';

import { EmptyState } from './EmptyState';

export function TripNotFound() {
  return (
    <Screen footer={<Button label="Go to trips" onPress={() => router.dismissTo('/')} />}>
      <Stack.Screen options={{ title: 'Trip not found', headerRight: undefined }} />
      <EmptyState icon="help" title="This trip is not on this device">
        <Txt color="muted" align="center">
          It may have been removed. If you have a backup file, you can import it from the trip list.
        </Txt>
      </EmptyState>
    </Screen>
  );
}
