import { findConflicts } from '@splitrek/core';
import type { Conflict, Id, TripState } from '@splitrek/core';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, Txt } from '@/components/ui';
import { Notice } from '@/features/balances/Notice';
import { entryTitle } from '@/features/balances/wording';
import { Columns } from '@/features/trip/Columns';
import { ErrorText } from '@/features/trip/ErrorText';
import { useAction } from '@/features/trip/useAction';
import { confirmLatest, getEvents } from '@/store/tripStore';
import { space } from '@/theme';

const listConflicts = (tripId: Id, state: TripState) =>
  state.conflicts.length > 0 ? findConflicts(getEvents(tripId), state.conflicts) : [];

function conflictTitle({ shown }: Conflict): string {
  if (shown.entity === 'trip') return 'Trip name, currency or rates';
  if (shown.entity === 'person') return shown.data?.name ?? 'A person';
  return shown.data ? entryTitle(shown.data) : 'An entry';
}

export function ConflictsCard({ tripId, state }: { tripId: Id; state: TripState }) {
  const conflicts = listConflicts(tripId, state);
  if (conflicts.length === 0) return null;
  return (
    <Notice
      heading={conflicts.length === 1 ? 'Changed by two people at once' : `${conflicts.length} things changed by two people at once`}
      text="Neither had seen the other's change. The later one was kept and replaced the earlier one. Check that it is right.">
      {conflicts.map((conflict) => (
        <ConflictRow key={conflict.head.entityId} tripId={tripId} conflict={conflict} />
      ))}
    </Notice>
  );
}

function ConflictRow({ tripId, conflict }: { tripId: Id; conflict: Conflict }) {
  const { busy, error, run } = useAction();
  const { head } = conflict;
  const title = conflictTitle(conflict);
  const open = () =>
    head.entity === 'entry'
      ? router.push({ pathname: '/trip/[tripId]/entry/[entryId]', params: { tripId, entryId: head.entityId } })
      : router.push({ pathname: '/trip/[tripId]/settings', params: { tripId } });
  return (
    <View style={{ gap: space.sm }}>
      <View>
        <Txt bold>{title}</Txt>
        {head.data ? null : <Txt variant="small">Deleted by one person while another changed it.</Txt>}
      </View>
      <Columns>
        {head.data ? <Button kind="secondary" label="Open" spokenLabel={`Open ${title}`} onPress={open} /> : null}
        <Button
          kind="secondary"
          label="It is right"
          spokenLabel={`${title} is right`}
          busy={busy}
          onPress={() => run(() => confirmLatest(head))}
        />
      </Columns>
      <ErrorText message={error} />
    </View>
  );
}
