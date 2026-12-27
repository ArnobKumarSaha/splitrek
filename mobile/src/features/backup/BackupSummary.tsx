import { computeLedger } from '@splitrek/core';

import { Button, Card, ListRow, Txt } from '@/components/ui';
import { money } from '@/features/balances/wording';
import { getEvents, useTrip } from '@/store/tripStore';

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
  const facts = [
    { title: 'People', value: String(state.people.length) },
    { title: 'Entries', value: String(state.entries.length) },
    { title: 'Total spent', value: money(totalSpent, trip.currency) },
  ];

  return (
    <Card>
      <Txt variant="heading">{trip.name}</Txt>
      {facts.map((fact) => (
        <ListRow key={fact.title} title={fact.title} right={<Txt bold>{fact.value}</Txt>} />
      ))}
      {existing ? (
        <Txt>
          {newCount === 0
            ? 'This trip is already on this phone, and the backup has nothing new.'
            : `This trip is already on this phone. ${newCount === 1 ? '1 change' : `${newCount} changes`} from the backup will be merged into it.`}
        </Txt>
      ) : null}
      <Button
        label={existing ? (newCount === 0 ? 'Open trip' : 'Merge into trip') : 'Import trip'}
        busy={isSaving}
        onPress={onConfirm}
      />
    </Card>
  );
}
