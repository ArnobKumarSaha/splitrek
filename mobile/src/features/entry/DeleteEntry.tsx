import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Txt } from '@/components/ui';
import { space } from '@/theme';

interface DeleteEntryProps {
  disabled: boolean;
  onDelete: () => void;
}

export function DeleteEntry({ disabled, onDelete }: DeleteEntryProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  if (!isConfirming) {
    return <Button label="Delete entry" kind="danger" disabled={disabled} onPress={() => setIsConfirming(true)} />;
  }
  return (
    <Card tone="warning">
      <Txt bold>Delete this entry?</Txt>
      <Txt variant="small">Everyone&apos;s balance will be recalculated without it.</Txt>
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
