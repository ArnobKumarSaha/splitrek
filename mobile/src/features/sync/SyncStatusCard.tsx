import type { Id } from '@splitrek/core';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Txt } from '@/components/ui';
import { hostOf } from '@/lib/syncApi';
import { syncTrip, useSyncProblem } from '@/store/syncStore';
import type { Room } from '@/store/syncStore';
import { usePendingCount } from '@/store/tripStore';

import { syncedText, waitingText } from './wording';

export function SyncStatusCard({ tripId, room }: { tripId: Id; room: Room }) {
  const pending = usePendingCount(tripId);
  const problem = useSyncProblem(tripId);
  const [busy, setBusy] = useState(false);
  const syncNow = async () => {
    setBusy(true);
    await syncTrip(tripId);
    setBusy(false);
  };
  return (
    <Card>
      <View style={{ gap: 2 }}>
        <Txt bold>{syncedText(room.syncedAt)}</Txt>
        <Txt variant="small" color="muted">
          {pending > 0 ? waitingText(pending) : 'All changes are uploaded'}
        </Txt>
        <Txt variant="small" color="muted">
          Server: {hostOf(room.server)}
        </Txt>
      </View>
      {problem ? (
        <View accessibilityRole="alert">
          <Txt color="negative">{problem.message}</Txt>
        </View>
      ) : null}
      <Button kind="secondary" icon="sync" label="Sync now" busy={busy} onPress={syncNow} />
    </Card>
  );
}
