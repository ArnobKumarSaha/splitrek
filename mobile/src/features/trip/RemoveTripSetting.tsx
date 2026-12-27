import type { Trip } from '@splitrek/core';
import { router } from 'expo-router';
import { useState } from 'react';

import { Button, Card, Txt } from '@/components/ui';
import { notUploadedText } from '@/features/sync/wording';
import { removeTrip, useRoom } from '@/store/syncStore';
import { usePendingCount } from '@/store/tripStore';

import { Columns } from './Columns';
import { ErrorText } from './ErrorText';
import { useAction } from './useAction';

export function RemoveTripSetting({ trip }: { trip: Trip }) {
  const [confirming, setConfirming] = useState(false);
  const { busy, error, run } = useAction();
  const isShared = Boolean(useRoom(trip.id));
  const pending = usePendingCount(trip.id);
  if (!confirming) {
    return <Button kind="danger" icon="trash-outline" label="Remove trip from this device" onPress={() => setConfirming(true)} />;
  }
  const remove = () =>
    run(async () => {
      await removeTrip(trip.id);
      router.dismissTo('/');
    });
  return (
    <Card tone="warning">
      <Txt variant="heading">Remove {trip.name}?</Txt>
      <Txt>
        {isShared
          ? 'It is deleted from this device and stops syncing. Your friends keep it, and you can join again with the link.'
          : 'All its people and entries are deleted from this device. Without a backup file, you cannot get them back.'}
      </Txt>
      {isShared && pending > 0 ? (
        <Txt bold color="onWarning">
          {notUploadedText(pending)}
        </Txt>
      ) : null}
      <Button
        kind="secondary"
        icon="share-outline"
        label="Export a backup first"
        onPress={() => router.push({ pathname: '/trip/[tripId]/export', params: { tripId: trip.id } })}
      />
      <Columns>
        <Button kind="secondary" label="Keep trip" onPress={() => setConfirming(false)} />
        <Button kind="danger" label="Remove" busy={busy} onPress={remove} />
      </Columns>
      <ErrorText message={error} />
    </Card>
  );
}
