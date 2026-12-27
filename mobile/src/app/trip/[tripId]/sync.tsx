import { Stack, useLocalSearchParams } from 'expo-router';

import { Screen, Txt } from '@/components/ui';
import { ConflictsCard } from '@/features/sync/ConflictsCard';
import { InviteCard } from '@/features/sync/InviteCard';
import { LinkWarning } from '@/features/sync/LinkWarning';
import { NewLink } from '@/features/sync/NewLink';
import { ShareForm } from '@/features/sync/ShareForm';
import { SyncStatusCard } from '@/features/sync/SyncStatusCard';
import { TripNotFound } from '@/features/trip/TripNotFound';
import { useRoom, useSyncProblem } from '@/store/syncStore';
import { useTrip } from '@/store/tripStore';

export default function SyncScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const state = useTrip(tripId);
  const room = useRoom(tripId);
  const problem = useSyncProblem(tripId);
  if (!state?.trip) return <TripNotFound />;

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Sync with friends' }} />
      {room ? (
        <>
          <SyncStatusCard tripId={tripId} room={room} />
          <ConflictsCard tripId={tripId} state={state} />
          {/* Before the first upload, a friend would find an empty trip. */}
          {room.cursor > 0 ? <InviteCard room={room} tripName={state.trip.name} /> : null}
          <LinkWarning />
          {problem ? <NewLink room={room} /> : null}
        </>
      ) : (
        <>
          <Txt color="muted">
            Everyone sees this trip on their own phone and adds what they paid. It still works without internet, and catches up later.
          </Txt>
          <LinkWarning />
          <ShareForm tripId={tripId} label="Start sharing" />
        </>
      )}
    </Screen>
  );
}
