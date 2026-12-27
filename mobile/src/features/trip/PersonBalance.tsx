import type { Currency, Minor, Person } from '@splitrek/core';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Avatar, Icon, Txt } from '@/components/ui';
import { space } from '@/theme';

import { money } from './entryText';

export function PersonBalance({ person, net, currency }: { person: Person; net: Minor; currency: Currency }) {
  const status = net > 0 ? 'gets back' : net < 0 ? 'owes' : 'settled';
  const amount = money(Math.abs(net), currency);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={net === 0 ? `${person.name}, ${status}` : `${person.name} ${status} ${amount}`}
      onPress={() =>
        router.push({
          pathname: '/trip/[tripId]/person/[personId]',
          params: { tripId: person.tripId, personId: person.id },
        })
      }
      style={({ pressed }) => ({
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        paddingVertical: space.xs,
        opacity: pressed ? 0.6 : 1,
      })}>
      <Avatar id={person.id} name={person.name} />
      {/* Wrapping moves the amount to its own line instead of squeezing a long name. */}
      <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.md }}>
        <View style={{ flexShrink: 1 }}>
          <Txt>{person.name}</Txt>
          <Txt variant="small" color="muted">
            {status}
          </Txt>
        </View>
        <View style={{ marginLeft: 'auto', flexShrink: 1 }}>
          {net === 0 ? (
            <Icon name="checkmark-circle" color="muted" />
          ) : (
            <Txt bold align="right" color={net > 0 ? 'positive' : 'negative'}>
              {amount}
            </Txt>
          )}
        </View>
      </View>
    </Pressable>
  );
}
