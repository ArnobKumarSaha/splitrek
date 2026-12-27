import type { Ledger, Person, Trip } from '@splitrek/core';
import { View } from 'react-native';

import { Card, Txt } from '@/components/ui';
import { space } from '@/theme';

import { money } from './entryText';

function balanceText(net: number, currency: string): string {
  if (net === 0) return 'Settled';
  return net > 0 ? `gets ${money(net, currency)}` : `owes ${money(-net, currency)}`;
}

export function BalanceSummary({ trip, people, ledger }: { trip: Trip; people: Person[]; ledger: Ledger }) {
  return (
    <Card>
      <View>
        <Txt variant="small" color="muted">
          Total spent
        </Txt>
        <Txt variant="title">{money(ledger.totalSpent, trip.currency)}</Txt>
      </View>
      <View style={{ gap: space.sm }}>
        {people.map((person) => {
          const net = ledger.net[person.id] ?? 0;
          return (
            <View key={person.id} style={{ flexDirection: 'row', gap: space.md }}>
              <View style={{ flex: 1 }}>
                <Txt lines={1}>{person.name}</Txt>
              </View>
              <Txt color={net > 0 ? 'positive' : net < 0 ? 'negative' : 'muted'}>{balanceText(net, trip.currency)}</Txt>
            </View>
          );
        })}
      </View>
    </Card>
  );
}
