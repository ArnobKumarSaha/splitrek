import type { CashShortfall, Id, Person } from '@splitrek/core';

import { Button } from '@/components/ui';
import { dayText } from '@/features/balances/date';
import { Notice } from '@/features/balances/Notice';
import { nameLookup } from '@/features/trip/entryText';

import { shortfallText } from './cash';
import { openNewEntry } from './links';

interface ShortfallsProps {
  tripId: Id;
  people: Person[];
  shortfalls: CashShortfall[];
}

export function Shortfalls({ tripId, people, shortfalls }: ShortfallsProps) {
  const nameOf = nameLookup(people);
  return shortfalls.map((shortfall) => {
    const { personId, currency, date } = shortfall;
    const name = nameOf(personId);
    return (
      <Notice
        key={`${personId}-${currency}`}
        heading="Some cash was not logged"
        text={shortfallText(shortfall, name, dayText(date))}>
        <Button
          kind="secondary"
          icon="hand-right"
          label={`Add handover to ${name}`}
          onPress={() => openNewEntry(tripId, { handover: '1', to: personId, date })}
        />
      </Notice>
    );
  });
}
