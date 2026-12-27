import type { Entry, LedgerProblem, Trip } from '@splitrek/core';
import { router } from 'expo-router';

import { Card, ListRow, Txt } from '@/components/ui';

import { entryTitle, problemText } from './wording';

interface ProblemListProps {
  trip: Trip;
  entries: Entry[];
  problems: LedgerProblem[];
  heading: string;
}

export function ProblemList({ trip, entries, problems, heading }: ProblemListProps) {
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  return (
    <Card tone="warning">
      <Txt variant="heading">{heading}</Txt>
      <Txt variant="small">These entries are not counted in any total. Tap one to fix it.</Txt>
      {problems.map((problem) => {
        const entry = byId.get(problem.entryId);
        return (
          <ListRow
            key={`${problem.entryId}-${problem.type}`}
            title={entry ? entryTitle(entry) : 'Entry'}
            subtitle={[entry?.date, problemText(problem)].filter(Boolean).join(' · ')}
            right={<Txt color="primary">Fix</Txt>}
            onPress={() => router.push(`/trip/${trip.id}/entry/${problem.entryId}`)}
          />
        );
      })}
    </Card>
  );
}
