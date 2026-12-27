import { useState } from 'react';

import { Button, Txt } from '@/components/ui';
import type { Room } from '@/store/syncStore';

import { ShareForm } from './ShareForm';

/** The way out when the server is gone for good. */
export function NewLink({ room }: { room: Room }) {
  const [isOpen, setIsOpen] = useState(false);
  if (!isOpen) return <Button kind="secondary" icon="link" label="Use a new link" onPress={() => setIsOpen(true)} />;
  return (
    <>
      <Txt color="muted">
        If the server does not come back, share the trip again. The old link stops working for this phone, and everyone has to join again with the
        new one. Nothing on their phones is lost.
      </Txt>
      <ShareForm tripId={room.tripId} label="Make a new link" suggestedServer={room.server} onShared={() => setIsOpen(false)} />
    </>
  );
}
