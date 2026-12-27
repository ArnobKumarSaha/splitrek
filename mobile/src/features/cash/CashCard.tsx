import type { Entry, GroupCash, Id, Person } from '@splitrek/core';
import { Pressable, View } from 'react-native';

import { Button, Card, Icon, Txt } from '@/components/ui';
import { dayText } from '@/features/balances/date';
import { nameLookup } from '@/features/trip/entryText';
import { space } from '@/theme';

import { cashTotals, shortfallText } from './cash';
import { CashTotalsView } from './CashTotalsView';
import { HolderList } from './HolderList';
import { openCash, openNewEntry } from './links';

interface CashCardProps {
  tripId: Id;
  people: Person[];
  entries: Entry[];
  cash: GroupCash;
}

export function CashCard({ tripId, people, entries, cash }: CashCardProps) {
  const nameOf = nameLookup(people);
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Group cash, open details"
        onPress={() => openCash(tripId)}
        style={({ pressed }) => ({ gap: space.sm, opacity: pressed ? 0.6 : 1 })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 32 }}>
          <Icon name="wallet" color="primary" />
          <View style={{ flex: 1 }}>
            <Txt variant="heading">Group cash</Txt>
          </View>
          <Txt variant="small" color="primary" bold>
            Details
          </Txt>
          <Icon name="chevron-forward" size={18} color="primary" />
        </View>
        <CashTotalsView totals={cashTotals(entries, cash.movements)} />
      </Pressable>
      <HolderList holdings={cash.holdings} people={people} />
      {cash.shortfalls.map((shortfall) => (
        <View key={`${shortfall.personId}-${shortfall.currency}`} style={{ flexDirection: 'row', gap: space.sm }}>
          <Icon name="warning" size={18} color="onWarning" />
          <View style={{ flex: 1 }}>
            <Txt variant="small" color="onWarning">
              {shortfallText(shortfall, nameOf(shortfall.personId), dayText(shortfall.date))}
            </Txt>
          </View>
        </View>
      ))}
      <Button
        kind="secondary"
        icon="hand-right"
        label="Hand over cash"
        onPress={() => openNewEntry(tripId, { handover: '1' })}
      />
    </Card>
  );
}
