import type { CashMovement, Entry, Id, Person } from '@splitrek/core';
import { Pressable, View } from 'react-native';

import { Avatar, Card, IconBadge, Txt } from '@/components/ui';
import { dayLabel } from '@/features/trip/days';
import { entryPeopleText, entryTitle, money, nameLookup } from '@/features/trip/entryText';
import type { NameOf } from '@/features/trip/entryText';
import { entryIcon } from '@/lib/icons';
import { space } from '@/theme';

import { cashEvents, signedMoney } from './cash';
import type { CashEvent } from './cash';
import { openEntry } from './links';

interface MovementListProps {
  tripId: Id;
  people: Person[];
  entries: Entry[];
  movements: CashMovement[];
}

export function MovementList({ tripId, people, entries, movements }: MovementListProps) {
  const nameOf = nameLookup(people);
  const events = cashEvents(entries, movements);
  const dates = [...new Set(events.map(({ entry }) => entry.date))];
  return dates.map((date) => (
    <View key={date} style={{ gap: space.sm }}>
      <View accessibilityRole="header" style={{ paddingHorizontal: space.xs }}>
        <Txt bold>{dayLabel(date)}</Txt>
      </View>
      <Card>
        {events
          .filter(({ entry }) => entry.date === date)
          .map((event) => (
            <EventRow key={event.entry.id} event={event} nameOf={nameOf} onPress={() => openEntry(tripId, event.entry.id)} />
          ))}
      </Card>
    </View>
  ));
}

const holderText = ({ personId, currency, amount, after }: CashMovement, nameOf: NameOf) =>
  `${nameOf(personId)} ${signedMoney(amount, currency)}, then has ${money(after, currency)}`;

function EventRow({ event: { entry, movements }, nameOf, onPress }: { event: CashEvent; nameOf: NameOf; onPress: () => void }) {
  const what = entryPeopleText(entry, nameOf);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[entryTitle(entry), what, ...movements.map((movement) => holderText(movement, nameOf))].join('. ')}
      onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', gap: space.md, minHeight: 48, opacity: pressed ? 0.6 : 1 })}>
      <IconBadge name={entryIcon(entry)} />
      <View style={{ flex: 1, gap: space.xs }}>
        <Txt>{entryTitle(entry)}</Txt>
        <Txt variant="small" color="muted">
          {what}
        </Txt>
        {movements.map((movement, index) => (
          <View key={`${movement.personId}-${movement.currency}-${index}`} style={{ flexDirection: 'row', gap: space.sm }}>
            <Avatar id={movement.personId} name={nameOf(movement.personId)} size={22} />
            <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md }}>
              <Txt variant="small">{nameOf(movement.personId)}</Txt>
              <View style={{ marginLeft: 'auto', alignItems: 'flex-end' }}>
                <Txt bold color={movement.amount < 0 ? 'negative' : 'positive'}>
                  {signedMoney(movement.amount, movement.currency)}
                </Txt>
                <Txt variant="small" color={movement.after < 0 ? 'negative' : 'muted'}>
                  {`has ${money(movement.after, movement.currency)}`}
                </Txt>
              </View>
            </View>
          </View>
        ))}
      </View>
    </Pressable>
  );
}
