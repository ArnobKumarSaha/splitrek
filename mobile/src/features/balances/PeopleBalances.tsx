import { router } from 'expo-router';
import { View } from 'react-native';

import { Card, Txt } from '@/components/ui';
import { space } from '@/theme';

import { BalanceBar } from './Bars';
import { PersonRow } from './PersonRow';
import { toSettlementCurrency } from './settlement';
import type { TripBalances } from './settlement';
import { money, netColor, netText, netWord } from './wording';

export function PeopleBalances({ balances }: { balances: TripBalances }) {
  const { trip, people, ledger } = balances;
  const largest = Math.max(0, ...people.map((person) => Math.abs(ledger.net[person.id] ?? 0)));
  return (
    <Card>
      <Txt variant="heading">Where everyone stands</Txt>
      <Txt variant="small" color="muted">
        {people.length === 0 ? 'Nobody has been added to this trip yet.' : 'Tap a person to see how it adds up.'}
      </Txt>
      {people.map((person) => {
        const net = ledger.net[person.id] ?? 0;
        const converted = net === 0 ? undefined : toSettlementCurrency(Math.abs(net), balances);
        const status = netText(net, trip.currency);
        const convertedText = converted === undefined ? '' : `about ${money(converted, trip.settlementCurrency)}`;
        return (
          <PersonRow
            key={person.id}
            person={person}
            spokenLabel={[person.name, status, convertedText].filter(Boolean).join(', ')}
            onPress={() => router.push(`/trip/${trip.id}/person/${person.id}`)}>
            <Txt lines={2}>{person.name}</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.xs }}>
              <Txt bold color={netColor(net)}>
                {netWord(net)}
              </Txt>
              {net === 0 ? null : (
                <Txt bold color={netColor(net)}>
                  {money(Math.abs(net), trip.currency)}
                </Txt>
              )}
            </View>
            {convertedText ? (
              <Txt variant="small" color="muted">
                {convertedText}
              </Txt>
            ) : null}
            <BalanceBar net={net} largest={largest} />
          </PersonRow>
        );
      })}
    </Card>
  );
}
