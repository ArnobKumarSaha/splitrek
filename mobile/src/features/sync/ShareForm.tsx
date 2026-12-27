import { parseServer } from '@splitrek/core';
import type { Id } from '@splitrek/core';
import { useState } from 'react';

import { Button, Card, Field, Txt } from '@/components/ui';
import { ErrorText } from '@/features/trip/ErrorText';
import { useAction } from '@/features/trip/useAction';
import { hostOf } from '@/lib/syncApi';
import { defaultServer, shareTrip } from '@/store/syncStore';

interface ShareFormProps {
  tripId: Id;
  label: string;
  /** Filled in when this build has no server of its own. */
  suggestedServer?: string;
  onShared?: () => void;
}

export function ShareForm({ tripId, label, suggestedServer = '', onShared }: ShareFormProps) {
  const [ownServer, setOwnServer] = useState<string | null>(defaultServer ? null : suggestedServer);
  const [showErrors, setShowErrors] = useState(false);
  const { busy, error, run } = useAction();
  const server = ownServer === null ? defaultServer : parseServer(ownServer);

  const share = () => {
    setShowErrors(true);
    if (!server) return;
    void run(async () => {
      await shareTrip(tripId, server);
      onShared?.();
    });
  };

  return (
    <Card>
      {ownServer === null ? (
        <>
          <Txt variant="small" color="muted">
            {`The trip is stored on ${defaultServer ? hostOf(defaultServer) : ''}, encrypted. The server cannot read names or amounts.`}
          </Txt>
          <Button kind="secondary" label="Use another server" disabled={busy} onPress={() => setOwnServer('')} />
        </>
      ) : (
        <>
          <Field
            label="Server address"
            placeholder="https://"
            value={ownServer}
            onChangeText={setOwnServer}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            error={showErrors && !server ? 'Enter an address that starts with https://' : undefined}
          />
          <Txt variant="small" color="muted">
            The address of a Splitrek server that you or a friend runs. The trip is stored there encrypted, so the server cannot read names or
            amounts. Your friends do not need to enter it.
          </Txt>
        </>
      )}
      <ErrorText message={error} />
      <Button icon="people" label={label} busy={busy} onPress={share} />
    </Card>
  );
}
