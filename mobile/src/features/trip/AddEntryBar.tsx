import type { Entry, Id } from '@splitrek/core';
import { router } from 'expo-router';
import { View } from 'react-native';

import { ActionTiles } from '@/components/ActionTiles';
import { Button } from '@/components/ui';
import { kindIcons } from '@/lib/icons';
import { space } from '@/theme';

import { kindLabels } from './entryText';

const otherKinds: Entry['kind'][] = ['transfer', 'exchange', 'refund', 'pool'];

export function AddEntryBar({ tripId }: { tripId: Id }) {
  const add = (kind: Entry['kind']) =>
    router.push({
      pathname: '/trip/[tripId]/entry/[entryId]',
      params: { tripId, entryId: 'new', kind },
    });
  return (
    <View style={{ gap: space.sm }}>
      <ActionTiles
        actions={otherKinds.map((kind) => ({
          icon: kindIcons[kind],
          label: kindLabels[kind],
          spokenLabel: kind === 'pool' ? kindLabels[kind] : `Add ${kindLabels[kind].toLowerCase()}`,
          onPress: () => add(kind),
        }))}
      />
      <Button icon="add" label="Add expense" onPress={() => add('expense')} />
    </View>
  );
}
