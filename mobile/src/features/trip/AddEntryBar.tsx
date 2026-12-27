import type { Entry, Id } from '@splitrek/core';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Button, Icon, Txt } from '@/components/ui';
import { kindIcons } from '@/lib/icons';
import { radius, space, useTheme } from '@/theme';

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
              flexDirection: 'row',
              gap: space.xs,
              borderRadius: radius.md,
              backgroundColor: theme.raised,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.7 : 1,
            })}>
            <Icon name={kindIcons[kind]} size={18} color="primary" />
            <Txt variant="small" bold lines={1}>
              {kindLabels[kind]}
            </Txt>
          </Pressable>
        ))}
      </Columns>
      <Button icon="add" label="Add expense" onPress={() => add('expense')} />
    </View>
  );
}
