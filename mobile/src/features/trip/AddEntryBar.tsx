import type { Entry, Id } from '@splitrek/core';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Button, Txt } from '@/components/ui';
import { space, useTheme } from '@/theme';

import { Columns } from './Columns';
import { kindLabels } from './entryText';

const otherKinds: Entry['kind'][] = ['transfer', 'exchange', 'refund'];

export function AddEntryBar({ tripId }: { tripId: Id }) {
  const theme = useTheme();
  const add = (kind: Entry['kind']) =>
    router.push({
      pathname: '/trip/[tripId]/entry/[entryId]',
      params: { tripId, entryId: 'new', kind },
    });
  return (
    <View style={{ gap: space.sm }}>
      <Columns>
        {otherKinds.map((kind) => (
          <Pressable
            key={kind}
            accessibilityRole="button"
            accessibilityLabel={`Add ${kindLabels[kind].toLowerCase()}`}
            onPress={() => add(kind)}
            style={({ pressed }) => ({
              minHeight: 44,
              borderRadius: 10,
              backgroundColor: theme.selected,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.7 : 1,
            })}>
            <Txt variant="small" bold>
              {kindLabels[kind]}
            </Txt>
          </Pressable>
        ))}
      </Columns>
      <Button label="Add expense" onPress={() => add('expense')} />
    </View>
  );
}
