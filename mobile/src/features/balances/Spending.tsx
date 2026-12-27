import { Card, ListRow, Txt } from '@/components/ui';

import type { TripBalances } from './settlement';
import { money } from './wording';

export function Spending({ balances: { trip, people, ledger } }: { balances: TripBalances }) {
  return (
    <Card>
      <Txt variant="heading">Spending</Txt>
      <Txt variant="small" color="muted">
        What each person used, whoever paid for it.
      </Txt>
      {people.map((person) => (
        <ListRow
          key={person.id}
          title={person.name}
          right={<Txt>{money(ledger.spent[person.id] ?? 0, trip.currency)}</Txt>}
        />
      ))}
      <ListRow title="Total" right={<Txt bold>{money(ledger.totalSpent, trip.currency)}</Txt>} />
    </Card>
  );
}
