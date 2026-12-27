import { deletedEntries, removedPeople } from '@splitrek/core';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Icon, Row, Screen, Txt } from '@/components/ui';
import { DeletedEntryCard } from '@/features/search/DeletedEntryCard';
import { planRestore } from '@/features/search/restore';
import { EmptyState } from '@/features/trip/EmptyState';
import { nameLookup } from '@/features/trip/entryText';
import { TripNotFound } from '@/features/trip/TripNotFound';
import { useEvents, useTrip } from '@/store/tripStore';

export default function DeletedScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const state = useTrip(tripId);
  const events = useEvents(tripId);
  const [restored, setRestored] = useState('');
  if (!state?.trip) return <TripNotFound />;

  const { trip, people, entries } = state;
  const removed = removedPeople(events);
  const nameOf = nameLookup([...people, ...removed]);
  const deleted = deletedEntries(events);
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Deleted entries' }} />
      {restored ? (
        <View accessibilityLiveRegion="polite">
          <Row>
            <Icon name="checkmark-circle" size={20} color="positive" />
            <Txt>{restored} is back in the trip</Txt>
          </Row>
        </View>
      ) : null}
      {deleted.length === 0 ? (
        <EmptyState icon="trash-outline" title="No deleted entries">
          <Txt color="muted" align="center">
            Entries you delete are kept here, so you can restore them.
          </Txt>
        </EmptyState>
      ) : (
        deleted.map((item) => (
          <DeletedEntryCard
            key={item.entry.id}
            deleted={item}
            nameOf={nameOf}
            getPlan={() => planRestore(item, { trip, people, entries, removed })}
            onRestored={setRestored}
          />
        ))
      )}
    </Screen>
  );
}
