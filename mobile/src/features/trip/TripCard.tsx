import { computeLedger } from '@splitrek/core';
import type { Entry, Person, Trip } from '@splitrek/core';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Card, Icon, Txt } from '@/components/ui';
import { space } from '@/theme';

import { AvatarStack } from './AvatarStack';
import { dateRange } from './days';
import { count, money } from './entryText';
import { UncountedNote } from './UncountedNote';

export function TripCard({ trip, people, entries }: { trip: Trip; people: Person[]; entries: Entry[] }) {
  const ledger = computeLedger(trip, people, entries);
  const uncounted = new Set(ledger.problems.map((problem) => problem.entryId)).size;
  const dates = dateRange(entries.map((entry) => entry.date)) ?? 'No expenses yet';
  const total = money(ledger.totalSpent, trip.currency);
  const spoken = [trip.name, dates, count(people.length, 'person', 'people'), `${total} spent`];
  if (uncounted > 0) spoken.push(`${count(uncounted, 'entry', 'entries')} not counted`);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken.join(', ')}
      onPress={() => router.push({ pathname: '/trip/[tripId]', params: { tripId: trip.id } })}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="heading" lines={2}>
              {trip.name}
            </Txt>
            <Txt variant="small" color="muted">
              {dates}
            </Txt>
          </View>
          <Icon name="chevron-forward" size={20} color="muted" />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
          <AvatarStack people={people} />
          <View style={{ flexShrink: 1, marginLeft: 'auto' }}>
            <Txt variant="small" color="muted" align="right">
              Total spent
            </Txt>
            <Txt bold align="right">
              {total}
            </Txt>
          </View>
        </View>
        <UncountedNote uncounted={uncounted} />
      </Card>
    </Pressable>
  );
}
