import type { Entry, Id, LedgerProblem } from '@splitrek/core';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Icon, ListRow, Txt } from '@/components/ui';
import { space } from '@/theme';

import { count, entryTitle, problemText } from './entryText';

const collapsedCount = 3;

export function ProblemsCard({ tripId, entries, problems }: { tripId: Id; entries: Entry[]; problems: LedgerProblem[] }) {
  const [expanded, setExpanded] = useState(false);
  const flagged = entries
    .map((entry) => ({
      entry,
      reasons: [
        ...problems.filter((problem) => problem.entryId === entry.id).map(problemText),
        ...(entry.needsInfo ? ['Marked as needing more info'] : []),
      ],
    }))
    .filter(({ reasons }) => reasons.length > 0);
  if (flagged.length === 0) return null;

  const uncounted = new Set(problems.map((problem) => problem.entryId)).size;
  const visible = expanded ? flagged : flagged.slice(0, collapsedCount);
  return (
    <Card tone="warning">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Icon name="warning" color="onWarning" />
        <View style={{ flex: 1 }}>
          <Txt variant="heading" color="onWarning">
            {count(flagged.length, 'entry needs', 'entries need')} attention
          </Txt>
        </View>
      </View>
      {uncounted > 0 ? (
        <Txt variant="small" color="onWarning">
          {count(uncounted, 'entry is', 'entries are')} left out of the totals and balances until fixed.
        </Txt>
      ) : null}
      {visible.map(({ entry, reasons }) => (
        <ListRow
          key={entry.id}
          title={entryTitle(entry)}
          subtitle={reasons.join('. ')}
          right={<Icon name="chevron-forward" size={18} color="onWarning" />}
          onPress={() => router.push({ pathname: '/trip/[tripId]/entry/[entryId]', params: { tripId, entryId: entry.id } })}
        />
      ))}
      {flagged.length > collapsedCount ? (
        <Button
          kind="secondary"
          label={expanded ? 'Show fewer' : `Show all ${flagged.length}`}
          onPress={() => setExpanded(!expanded)}
        />
      ) : null}
      {problems.some((problem) => problem.type === 'missingRate') ? (
        <Button
          kind="secondary"
          icon="swap-horizontal"
          label="Set exchange rates"
          onPress={() => router.push({ pathname: '/trip/[tripId]/settings', params: { tripId } })}
        />
      ) : null}
    </Card>
  );
}
