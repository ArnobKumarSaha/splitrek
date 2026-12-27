import type { Currency, Minor, Person } from '@splitrek/core';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Avatar, Icon, Txt } from '@/components/ui';
import { space } from '@/theme';

import { money } from './entryText';

interface PersonBalanceProps {
  person: Person;
  net: Minor;
  currency: Currency;
  /** Such as "holds 5,000 BDT group cash". */
  holdings: string[];
  isSettled: boolean;
}

export function PersonBalance({ person, net, currency, holdings, isSettled }: PersonBalanceProps) {
  const status = net > 0 ? 'gets back' : net < 0 ? 'owes' : isSettled ? 'settled' : 'even';
  const amount = money(Math.abs(net), currency);
  const balanceText = net === 0 ? `${person.name}, ${status}` : `${person.name} ${status} ${amount}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[balanceText, ...holdings].join(', ')}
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
      <View style={{ flex: 1 }}>
        {/* Wrapping moves the amount to its own line instead of squeezing a long name. */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.md }}>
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
        {holdings.map((text) => (
          <View key={text} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            <Icon name="wallet" size={14} color="primary" />
            <View style={{ flexShrink: 1 }}>
              <Txt variant="small">{text}</Txt>
            </View>
          </View>
        ))}
      </View>
    </Pressable>
  );
}
