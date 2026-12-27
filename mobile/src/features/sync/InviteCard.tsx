import { formatRoomLink } from '@splitrek/core';
import { setStringAsync } from 'expo-clipboard';
import { useState } from 'react';

import { Button, Card, Txt } from '@/components/ui';
import { ErrorText } from '@/features/trip/ErrorText';
import { useAction } from '@/features/trip/useAction';
import type { Room } from '@/store/syncStore';

import { QrCode } from './QrCode';
import { canShareLink, shareLink } from './shareLink';

export function InviteCard({ room, tripName }: { room: Room; tripName: string }) {
  const [copied, setCopied] = useState(false);
  const { error, run } = useAction();
  const link = formatRoomLink(room);
  const copy = () =>
    run(async () => {
      await setStringAsync(link);
      setCopied(true);
    });
  return (
    <Card>
      <Txt variant="heading">Invite friends</Txt>
      <Txt color="muted">They scan this with their phone camera, or open the link. They need Splitrek on their phone.</Txt>
      <QrCode text={link} label={`QR code to join ${tripName}`} />
      {canShareLink ? <Button icon="share-social" label="Send link" onPress={() => run(() => shareLink(link))} /> : null}
      <Button kind="secondary" icon={copied ? 'checkmark' : 'copy-outline'} label={copied ? 'Link copied' : 'Copy link'} onPress={copy} />
      <ErrorText message={error} />
    </Card>
  );
}
