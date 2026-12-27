import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, Txt } from '@/components/ui';
import { AvatarStack } from '@/features/trip/AvatarStack';
import { count } from '@/features/trip/entryText';
import { ErrorText } from '@/features/trip/ErrorText';
import { useAction } from '@/features/trip/useAction';
import { hostOf } from '@/lib/syncApi';
import { joinTrip, useRoom } from '@/store/syncStore';
import type { Invitation } from '@/store/syncStore';
import { useTrip } from '@/store/tripStore';

export function InvitationCard({ invitation }: { invitation: Invitation }) {
  const { trip, state, server } = invitation;
  const room = useRoom(trip.id);
  const hasCopy = Boolean(useTrip(trip.id)?.trip);
  const { busy, error, run } = useAction();
  const join = () =>
    run(async () => {
      await joinTrip(invitation);
      router.replace({ pathname: '/trip/[tripId]', params: { tripId: trip.id } });
    });
  return (
    <Card>
      <View>
        <Txt variant="small" color="muted">
          Is this the right trip?
        </Txt>
        <Txt variant="title">{trip.name}</Txt>
        <Txt color="muted">
          {`${count(state.people.length, 'person', 'people')}, ${count(state.entries.length, 'entry', 'entries')}`}
        </Txt>
      </View>
      <AvatarStack people={state.people} />
      {hasCopy ? (
        <Txt>This trip is already on this phone. Both copies will be combined, and changes made here will be shared.</Txt>
      ) : null}
      {room ? (
        <Txt color="onWarning">
          {`It is shared through another link now. This phone will stop using that one (${hostOf(room.server)}) and use the new link on ${hostOf(server)}.`}
        </Txt>
      ) : null}
      <ErrorText message={error} />
      <Button icon="people" label={room ? 'Switch to this link' : 'Join trip'} busy={busy} onPress={join} />
    </Card>
  );
}
