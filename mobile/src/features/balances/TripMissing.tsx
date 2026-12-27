import { router, Stack } from 'expo-router';
import { View } from 'react-native';

import { Button, Icon, Screen, Txt } from '@/components/ui';
import { space } from '@/theme';

export function TripMissing() {
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Trip not found' }} />
      <View style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.xl }}>
        <Icon name="map-outline" size={56} color="muted" />
        <Txt variant="heading" align="center">
          This trip is not on this phone
        </Txt>
      </View>
      <Button label="Go to trips" onPress={() => router.replace('/')} />
    </Screen>
  );
}
