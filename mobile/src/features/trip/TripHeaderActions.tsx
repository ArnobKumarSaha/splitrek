import type { Id } from '@splitrek/core';
import { router } from 'expo-router';
import { View } from 'react-native';

import { IconButton } from '@/components/ui';

export function TripHeaderActions({ tripId }: { tripId: Id }) {
  const params = { tripId };
  return (
    <View style={{ flexDirection: 'row' }}>
      <IconButton
        icon="search"
        label="Search entries"
        onPress={() => router.push({ pathname: '/trip/[tripId]/search', params })}
      />
      <IconButton
        icon="people-outline"
        label="Sync with friends"
        onPress={() => router.push({ pathname: '/trip/[tripId]/sync', params })}
      />
      <IconButton
        icon="share-outline"
        label="Export"
        onPress={() => router.push({ pathname: '/trip/[tripId]/export', params })}
      />
      <IconButton
        icon="create-outline"
        label="Edit trip"
        onPress={() => router.push({ pathname: '/trip/[tripId]/settings', params })}
      />
    </View>
  );
}
