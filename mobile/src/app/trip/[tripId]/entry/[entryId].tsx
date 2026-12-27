import type { Entry } from '@splitrek/core';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button, Screen, Txt } from '@/components/ui';
import { EntryForm } from '@/features/entry/EntryForm';
import { kindOptions } from '@/features/entry/kinds';
import { useTrip } from '@/store/tripStore';

type Params = { tripId: string; entryId: string; kind?: string };

export default function EntryScreen() {
  const params = useLocalSearchParams<Params>();
  return <EntryLoader key={`${params.tripId}/${params.entryId}`} {...params} />;
}

function EntryLoader({ tripId, entryId, kind }: Params) {
  const state = useTrip(tripId);
  // Kept from the first render, so deleting the entry does not swap the form out before the screen closes.
  const [original] = useState<Entry | undefined>(() => state?.entries.find((entry) => entry.id === entryId));

  const leave = () => {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/trip/[tripId]', params: { tripId } });
  };

  if (!state?.trip) {
    return <Unavailable message="This trip is not on this device." label="All trips" onPress={() => router.replace('/')} />;
  }
  if (entryId !== 'new' && !original) {
    return <Unavailable message="This entry no longer exists." label="Go back" onPress={leave} />;
  }
  if (!original && state.people.length === 0) {
    return <Unavailable message="Add people to the trip before logging money." label="Go back" onPress={leave} />;
  }
  return (
    <EntryForm
      trip={state.trip}
      people={state.people}
      entries={state.entries}
      original={original}
      initialKind={kindOptions.find((option) => option.value === kind)?.value ?? 'expense'}
      onDone={leave}
    />
  );
}

function Unavailable({ message, label, onPress }: { message: string; label: string; onPress: () => void }) {
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Entry' }} />
      <Txt>{message}</Txt>
      <Button label={label} icon="arrow-back" onPress={onPress} />
    </Screen>
  );
}
