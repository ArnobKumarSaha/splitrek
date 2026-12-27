import type { Entry, Ledger, Person, Trip } from '@splitrek/core';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Card, IconBadge, ListRow, Txt } from '@/components/ui';
import { entryIcon } from '@/lib/icons';
import { space } from '@/theme';

import { dayLabel, groupByDay } from './days';
import { entryAmounts, entryPeopleText, entryTitle, money, nameLookup } from './entryText';

interface EntryListProps {
  trip: Trip;
  people: Person[];
  entries: Entry[];
  shares: Ledger['shares'];
}

export function EntryList({ trip, people, entries, shares }: EntryListProps) {
  const nameOf = nameLookup(people);
  return groupByDay(entries, shares).map((day) => (
    <View key={day.date} style={{ gap: space.sm }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          columnGap: space.md,
          paddingHorizontal: space.xs,
        }}>
        <View accessibilityRole="header">
          <Txt bold>{dayLabel(day.date)}</Txt>
        </View>
        {day.spent === undefined ? null : <Txt color="muted">{money(day.spent, trip.currency)} spent</Txt>}
      </View>
      <Card>
        {day.entries.map((entry) => (
          <ListRow
            key={entry.id}
            title={entryTitle(entry)}
            subtitle={entryPeopleText(entry, nameOf)}
            left={<IconBadge name={entryIcon(entry)} />}
            right={
              <View style={{ maxWidth: '45%' }}>
                {entryAmounts(entry).map((text) => (
                  <Txt key={text} align="right" bold>
                    {text}
                  </Txt>
                ))}
              </View>
            }
            onPress={() =>
              router.push({ pathname: '/trip/[tripId]/entry/[entryId]', params: { tripId: trip.id, entryId: entry.id } })
            }
          />
        ))}
      </Card>
    </View>
  ));
}
