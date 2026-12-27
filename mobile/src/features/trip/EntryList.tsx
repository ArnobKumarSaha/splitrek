import type { Entry, Id, Person } from '@splitrek/core';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Card, ListRow, Txt } from '@/components/ui';
import { space } from '@/theme';

import { dayLabel, entryAmounts, entryPeopleText, entryTitle, nameLookup } from './entryText';

function groupByDay(entries: Entry[]): [string, Entry[]][] {
  const days = new Map<string, Entry[]>();
  for (const entry of [...entries].reverse()) days.set(entry.date, [...(days.get(entry.date) ?? []), entry]);
  return [...days];
}

export function EntryList({ tripId, people, entries }: { tripId: Id; people: Person[]; entries: Entry[] }) {
  const nameOf = nameLookup(people);
  return groupByDay(entries).map(([date, dayEntries]) => (
    <View key={date} style={{ gap: space.sm }}>
      <Txt variant="small" color="muted" bold>
        {dayLabel(date)}
      </Txt>
      <Card>
        {dayEntries.map((entry) => (
          <ListRow
            key={entry.id}
            title={entryTitle(entry)}
            subtitle={entryPeopleText(entry, nameOf)}
            right={
              <View>
                {entryAmounts(entry).map((text) => (
                  <Txt key={text} align="right">
                    {text}
                  </Txt>
                ))}
              </View>
            }
            onPress={() => router.push({ pathname: '/trip/[tripId]/entry/[entryId]', params: { tripId, entryId: entry.id } })}
          />
        ))}
      </Card>
    </View>
  ));
}
