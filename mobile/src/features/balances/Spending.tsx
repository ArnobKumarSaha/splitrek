import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, Txt } from '@/components/ui';
import { space } from '@/theme';

import { ShareBar } from './Bars';
import { PersonRow } from './PersonRow';
import type { TripBalances } from './settlement';
import { money } from './wording';

export function Spending({ balances: { trip, people, ledger } }: { balances: TripBalances }) {
  const largest = Math.max(0, ...people.map((person) => ledger.spent[person.id] ?? 0));
  return (
    <Card>
      <Txt variant="heading">Spending</Txt>
      <View>
        <Txt variant="small" color="muted">
          Whole trip
        </Txt>
        <Txt variant="title">{money(ledger.totalSpent, trip.currency)}</Txt>
      </View>
      <Txt variant="small" color="muted">
        Each person’s share of the costs, whoever paid.
      </Txt>
      {people.map((person) => {
        const spent = ledger.spent[person.id] ?? 0;
        const spentText = money(spent, trip.currency);
        return (
          <PersonRow key={person.id} person={person} spokenLabel={`${person.name} spent ${spentText}`}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md }}>
              <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 100 }}>
                <Txt lines={2}>{person.name}</Txt>
              </View>
              <Txt>{spentText}</Txt>
            </View>
            <ShareBar value={spent} largest={largest} />
          </PersonRow>
        );
      })}
      <Button
        label="See trip report"
        icon="bar-chart"
        kind="secondary"
        onPress={() => router.push({ pathname: '/trip/[tripId]/report', params: { tripId: trip.id } })}
      />
    </Card>
  );
}
