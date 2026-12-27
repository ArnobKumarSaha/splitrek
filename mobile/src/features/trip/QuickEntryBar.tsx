import type { Id } from '@splitrek/core';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Field, IconButton } from '@/components/ui';
import { space } from '@/theme';

export function QuickEntryBar({ tripId, example = '' }: { tripId: Id; example?: string }) {
  const [text, setText] = useState('');
  const quick = text.trim();
  const open = () => {
    if (!quick) return;
    router.push({ pathname: '/trip/[tripId]/entry/[entryId]', params: { tripId, entryId: 'new', kind: 'expense', quick } });
    setText('');
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.xs }}>
      <Field
        label="Quick expense"
        placeholder={`Breakfast ${example} 650`}
        value={text}
        onChangeText={setText}
        onSubmitEditing={open}
        returnKeyType="go"
        autoCorrect={false}
        maxLength={300}
      />
      <IconButton icon="arrow-forward-circle" label="Fill in the expense" color="primary" disabled={!quick} onPress={open} />
    </View>
  );
}
