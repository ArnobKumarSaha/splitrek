import type { DeletedEntry } from '@splitrek/core';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, IconBadge, ListRow, Txt } from '@/components/ui';
import { Columns } from '@/features/trip/Columns';
import { dayLabel } from '@/features/trip/days';
import { entryAmounts, entryPeopleText, entryTitle } from '@/features/trip/entryText';
import type { NameOf } from '@/features/trip/entryText';
import { ErrorText } from '@/features/trip/ErrorText';
import { useAction } from '@/features/trip/useAction';
import { entryIcon } from '@/lib/icons';

import { restoreEntry } from './restore';
import type { RestorePlan } from './restore';
import { RestoreNotice } from './RestoreNotice';

interface DeletedEntryCardProps {
  deleted: DeletedEntry;
  nameOf: NameOf;
  /** Called only when needed: it recalculates the whole ledger. */
  getPlan: () => RestorePlan;
  onRestored: (title: string) => void;
}

const timeText = (time: number) =>
  new Date(time).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

const isClear = (plan: RestorePlan) => !plan.blocked && plan.returning.length === 0 && plan.problems.length === 0;

export function DeletedEntryCard({ deleted: { entry, deletedAt }, nameOf, getPlan, onRestored }: DeletedEntryCardProps) {
  const [isAsking, setIsAsking] = useState(false);
  const { busy, error, run } = useAction();
  const title = entryTitle(entry);
  const plan = isAsking ? getPlan() : undefined;
  const restore = ({ returning }: RestorePlan) =>
    run(async () => {
      await restoreEntry(entry, returning);
      onRestored(title);
    });
  const start = () => {
    const current = getPlan();
    if (isClear(current)) void restore(current);
    else setIsAsking(true);
  };

  return (
    <Card>
      <ListRow
        title={title}
        subtitle={[dayLabel(entry.date), entryPeopleText(entry, nameOf), entry.note].filter(Boolean).join(' · ')}
        left={<IconBadge name={entryIcon(entry)} />}
        right={
          <View style={{ maxWidth: '45%' }}>
            {entryAmounts(entry).map((text) => (
              <Txt key={text} align="right" bold>
                {text}
              </Txt>
            ))}
          </View>
        }
      />
      <Txt variant="small" color="muted">
        Deleted {timeText(deletedAt)}
      </Txt>
      {plan && !isClear(plan) ? (
        <>
          <RestoreNotice tripId={entry.tripId} plan={plan} />
          <Columns>
            <Button kind="secondary" label={plan.blocked ? 'Close' : 'Cancel'} disabled={busy} onPress={() => setIsAsking(false)} />
            {plan.blocked ? null : (
              <Button label={plan.returning.length > 0 ? 'Restore both' : 'Restore anyway'} busy={busy} onPress={() => restore(plan)} />
            )}
          </Columns>
        </>
      ) : (
        <Button
          kind="secondary"
          icon="arrow-undo"
          label="Restore"
          spokenLabel={`Restore ${title}`}
          busy={busy}
          onPress={start}
        />
      )}
      <ErrorText message={error} />
    </Card>
  );
}
