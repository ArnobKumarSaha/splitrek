import type { Id } from '@splitrek/core';
import { router } from 'expo-router';
import { View } from 'react-native';

import { IconButton } from '@/components/ui';

export function TripHeaderActions({ tripId }: { tripId: Id }) {
  const params = { tripId };
  return (
    <View style={{ flexDirection: 'row' }}>
      <IconButton
        icon="share-outline"
        label="Export"
        onPress={() => router.push({ pathname: '/trip/[tripId]/export', params })}
      />
      <IconButton
        icon="settings-outline"
        label="Settings"
        onPress={() => router.push({ pathname: '/trip/[tripId]/settings', params })}
      />
    </View>
  );
}
