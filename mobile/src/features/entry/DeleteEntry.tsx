import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Txt } from '@/components/ui';
import { space } from '@/theme';

interface DeleteEntryProps {
  noun: string;
  disabled: boolean;
  onDelete: () => void;
}

export function DeleteEntry({ noun, disabled, onDelete }: DeleteEntryProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  if (!isConfirming) {
    return (
      <Button
        label={`Delete ${noun}`}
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
        {`Delete this ${noun}?`}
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
