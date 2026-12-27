import { computeLedger } from '@splitrek/core';
import { View } from 'react-native';

import { Button, Card, Icon, Txt } from '@/components/ui';
import { money } from '@/features/balances/wording';
import type { IconName } from '@/lib/icons';
import { getEvents, useTrip } from '@/store/tripStore';
import { space } from '@/theme';

import type { ParsedBackup } from './backup';

interface BackupSummaryProps {
  backup: ParsedBackup;
  isSaving: boolean;
  onConfirm: () => void;
}

export function BackupSummary({ backup: { trip, tripId, state, events }, isSaving, onConfirm }: BackupSummaryProps) {
  const existing = useTrip(tripId);
  const known = new Set(getEvents(tripId).map((event) => event.id));
  const newCount = events.filter((event) => !known.has(event.id)).length;
  const { totalSpent } = computeLedger(trip, state.people, state.entries);
  const facts: { icon: IconName; title: string; value: string }[] = [
    { icon: 'people', title: 'People', value: String(state.people.length) },
    { icon: 'receipt', title: 'Entries', value: String(state.entries.length) },
    { icon: 'wallet', title: 'Total spent', value: money(totalSpent, trip.currency) },
  ];

  return (
    <Card>
      <View>
        <Txt variant="small" color="muted">
          Is this the right trip?
        </Txt>
        <Txt variant="title">{trip.name}</Txt>
      </View>
      {facts.map((fact) => (
        <View key={fact.title} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Icon name={fact.icon} size={20} color="muted" />
          <Txt color="muted">{fact.title}</Txt>
          <View style={{ flex: 1 }}>
            <Txt bold align="right">
              {fact.value}
            </Txt>
          </View>
        </View>
      ))}
      {existing ? (
        <Txt>
          {newCount === 0
            ? 'This trip is already on this phone, and the backup has nothing new.'
            : `This trip is already on this phone. ${newCount === 1 ? '1 change' : `${newCount} changes`} from the backup will be added to it.`}
        </Txt>
      ) : null}
      <Button
        label={existing ? (newCount === 0 ? 'Open trip' : 'Add changes to trip') : 'Import trip'}
        icon={existing && newCount === 0 ? 'arrow-forward' : 'checkmark'}
        busy={isSaving}
        onPress={onConfirm}
      />
    </Card>
  );
}
