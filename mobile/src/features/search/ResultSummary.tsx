import { spentOn } from '@splitrek/core';
import type { Entry, Ledger, Trip } from '@splitrek/core';
import { View } from 'react-native';

import { Card, Txt } from '@/components/ui';
import { count, money } from '@/features/trip/entryText';
import { UncountedNote } from '@/features/trip/UncountedNote';
import { space } from '@/theme';

interface ResultSummaryProps {
  trip: Trip;
  found: Entry[];
  shares: Ledger['shares'];
  hasPeopleFilter: boolean;
}

export function ResultSummary({ trip, found, shares, hasPeopleFilter }: ResultSummaryProps) {
  return (
    <Card>
      <View
        accessibilityLiveRegion="polite"
        style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: space.md }}>
        <Txt variant="heading">{count(found.length, 'entry', 'entries')}</Txt>
        <Txt variant="heading">{money(spentOn(found, shares), trip.currency)} spent</Txt>
      </View>
      {hasPeopleFilter ? (
        <Txt variant="small" color="muted">
          The full cost of these entries, not just the chosen people&apos;s part.
        </Txt>
      ) : null}
      <UncountedNote uncounted={found.filter((entry) => !shares[entry.id]).length} />
    </Card>
  );
}
