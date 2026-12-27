import type { Entry, LedgerProblem, Trip } from '@splitrek/core';
import { router } from 'expo-router';

import { Button, Icon, IconBadge, ListRow, Row, Txt } from '@/components/ui';
import { entryIcon } from '@/lib/icons';

import { dayText } from './date';
import { Notice } from './Notice';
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
    <Notice heading={heading} text="These entries are not counted in any total. Tap one to fix it.">
      {problems.map((problem) => {
        const entry = byId.get(problem.entryId);
        return (
          <ListRow
            key={`${problem.entryId}-${problem.type}`}
            left={<IconBadge name={entry ? entryIcon(entry) : 'receipt'} color="onWarning" />}
            title={entry ? entryTitle(entry) : 'Entry'}
            subtitle={[entry && dayText(entry.date), problemText(problem)].filter(Boolean).join(' · ')}
            right={
              <Row>
                <Txt color="onWarning" bold>
                  Fix
                </Txt>
                <Icon name="chevron-forward" size={18} color="onWarning" />
              </Row>
            }
            onPress={() => router.push(`/trip/${trip.id}/entry/${problem.entryId}`)}
          />
        );
      })}
      {problems.some((problem) => problem.type === 'missingRate') ? (
        <Button
          label="Set exchange rates"
          icon="swap-horizontal"
          kind="secondary"
          onPress={() => router.push(`/trip/${trip.id}/settings`)}
        />
      ) : null}
    </Notice>
  );
}
