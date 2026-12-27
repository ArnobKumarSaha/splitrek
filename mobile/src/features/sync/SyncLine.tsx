import type { Id } from '@splitrek/core';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Icon, Txt } from '@/components/ui';
import { useRoom, useSyncProblem } from '@/store/syncStore';
import { usePendingCount } from '@/store/tripStore';
import { space } from '@/theme';

import { syncedText, waitingText } from './wording';

export function SyncLine({ tripId }: { tripId: Id }) {
  const room = useRoom(tripId);
  const problem = useSyncProblem(tripId);
  const pending = usePendingCount(tripId);
  if (!room) return null;
  const color = problem && problem.kind !== 'offline' ? 'negative' : 'muted';
  const text = [problem?.message ?? syncedText(room.syncedAt), pending > 0 && `${waitingText(pending)}.`].filter(Boolean).join(' ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Sync: ${text}`}
      onPress={() => router.push({ pathname: '/trip/[tripId]/sync', params: { tripId } })}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 32, opacity: pressed ? 0.6 : 1 })}>
      <Icon name={problem ? 'cloud-offline-outline' : 'cloud-done-outline'} size={18} color={color} />
      <View style={{ flex: 1 }}>
        <Txt variant="small" color={color}>
          {text}
        </Txt>
      </View>
      <Icon name="chevron-forward" size={16} color="muted" />
    </Pressable>
  );
}
