import { parseRoomLink } from '@splitrek/core';
import type { Id } from '@splitrek/core';
import { router } from 'expo-router';
import { useEffect, useEffectEvent, useState } from 'react';

import { Button, Card, Field, Screen, Txt } from '@/components/ui';
import { ErrorText } from '@/features/trip/ErrorText';
import { findRoom, openInvitation, syncErrorText } from '@/store/syncStore';
import type { Invitation } from '@/store/syncStore';

import { InvitationCard } from './InvitationCard';

export function JoinTrip({ initialLink }: { initialLink: string }) {
  const [link, setLink] = useState(initialLink);
  const [invitation, setInvitation] = useState<Invitation>();
  const [joinedId, setJoinedId] = useState<Id>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const find = async () => {
    setError('');
    const parsed = parseRoomLink(link);
    const known = parsed && findRoom(parsed);
    if (known) {
      setJoinedId(known.tripId);
      return;
    }
    setBusy(true);
    try {
      setInvitation(await openInvitation(link));
    } catch (cause) {
      setError(syncErrorText(cause));
    }
    setBusy(false);
  };
  const findInitial = useEffectEvent(() => {
    if (initialLink) void find();
  });
  useEffect(() => findInitial(), []);

  if (joinedId) {
    return (
      <Screen>
        <Card>
          <Txt variant="heading">You are already in this trip</Txt>
          <Txt color="muted">This phone syncs it. There is nothing more to do.</Txt>
          <Button
            icon="arrow-forward"
            label="Open trip"
            onPress={() => router.replace({ pathname: '/trip/[tripId]', params: { tripId: joinedId } })}
          />
        </Card>
      </Screen>
    );
  }
  if (invitation) {
    return (
      <Screen>
        <InvitationCard invitation={invitation} />
      </Screen>
    );
  }
  return (
    <Screen>
      <Card>
        <Txt variant="heading">Join a trip</Txt>
        <Txt color="muted">Scan the QR code on your friend&apos;s phone with your camera, or paste the link they sent you.</Txt>
        <Field
          label="Link"
          placeholder="https://…/join#…"
          value={link}
          onChangeText={setLink}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="go"
          onSubmitEditing={() => void find()}
        />
        <ErrorText message={error} />
        <Button icon="search" label={error ? 'Try again' : 'Find trip'} busy={busy} disabled={!link.trim()} onPress={() => void find()} />
      </Card>
    </Screen>
  );
}
