import type { Trip } from '@splitrek/core';
import { useState } from 'react';

import { Button, Field } from '@/components/ui';

import { ErrorText } from './ErrorText';
import { SettingsSection } from './SettingsSection';
import { updateTrip } from './updateTrip';
import { useAction } from './useAction';

export function NameSetting({ trip }: { trip: Trip }) {
  const [name, setName] = useState(trip.name);
  const { busy, error, run } = useAction();
  const trimmed = name.trim();
  return (
    <SettingsSection icon="airplane-outline" title="Trip">
      <Field
        label="Trip name"
        value={name}
        onChangeText={setName}
        maxLength={60}
        error={trimmed ? undefined : 'Enter a trip name'}
      />
      {trimmed && trimmed !== trip.name ? (
        <Button
          icon="checkmark"
          label="Save name"
          busy={busy}
          onPress={() => run(() => updateTrip(trip.id, (current) => ({ ...current, name: trimmed })))}
        />
      ) : null}
      <ErrorText message={error} />
    </SettingsSection>
  );
}
