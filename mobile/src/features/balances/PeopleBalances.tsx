import { rateToNumber } from '@splitrek/core';
import type { RateSource } from '@splitrek/core';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Card, ListRow, Txt } from '@/components/ui';

import { toSettlementCurrency } from './settlement';
import type { TripBalances } from './settlement';
import { money, netColor, netText } from './wording';

const sourceTexts: Record<RateSource, string> = {
  manual: 'set by you',
  exchange: 'from your own exchanges',
  market: 'market rate',
};

export function PeopleBalances({ balances }: { balances: TripBalances }) {
  const { trip, people, ledger, settlementRate } = balances;
  return (
    <Card>
      <Txt variant="heading">Balances</Txt>
      {people.length === 0 ? <Txt color="muted">Nobody has been added to this trip yet.</Txt> : null}
      {people.map((person) => {
        const net = ledger.net[person.id] ?? 0;
        const converted = toSettlementCurrency(Math.abs(net), balances);
        return (
          <ListRow
            key={person.id}
            title={person.name}
            subtitle="See why"
            onPress={() => router.push(`/trip/${trip.id}/person/${person.id}`)}
            right={
              <View style={{ alignItems: 'flex-end', maxWidth: '62%', gap: 2 }}>
                <Txt bold align="right" color={netColor(net)}>
                  {netText(net, trip.currency)}
                </Txt>
                {converted !== undefined && net !== 0 ? (
                  <Txt variant="small" color="muted" align="right">
                    {money(converted, trip.settlementCurrency)}
                  </Txt>
                ) : null}
              </View>
            }
          />
        );
      })}
      {settlementRate ? (
        <Txt variant="small" color="muted">
          {`1 ${trip.settlementCurrency} = ${Number(rateToNumber(settlementRate.rate).toPrecision(6))} ${trip.currency}, ${sourceTexts[settlementRate.source]}`}
        </Txt>
      ) : null}
    </Card>
  );
}
