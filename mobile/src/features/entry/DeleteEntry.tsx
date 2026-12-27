import type { Entry } from '@splitrek/core';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Txt } from '@/components/ui';
import { space } from '@/theme';

interface DeleteEntryProps {
  kind: Entry['kind'];
  disabled: boolean;
  onDelete: () => void;
}

export function DeleteEntry({ kind, disabled, onDelete }: DeleteEntryProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  if (!isConfirming) {
    return (
      <Button
        label={`Delete ${kind}`}
        icon="trash"
        kind="danger"
        disabled={disabled}
        onPress={() => setIsConfirming(true)}
      />
    );
  }
  return (
    <Card tone="warning">
      <Txt bold color="onWarning">
        {`Delete this ${kind}?`}
      </Txt>
      <Txt variant="small" color="onWarning">
        Everyone&apos;s balance will be recalculated without it.
      </Txt>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Button label="Keep it" kind="secondary" disabled={disabled} onPress={() => setIsConfirming(false)} />
        </View>
        <View style={{ flex: 1 }}>
          <Button label="Yes, delete" kind="danger" disabled={disabled} onPress={onDelete} />
        </View>
      </View>
    </Card>
  );
}
