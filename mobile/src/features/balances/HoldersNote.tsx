import { View } from 'react-native';

import { Icon, Txt } from '@/components/ui';
import { space } from '@/theme';

import type { TripBalances } from './settlement';
import { money, nameLookup } from './wording';

export function HoldersNote({ balances: { cash, people } }: { balances: TripBalances }) {
  const nameOf = nameLookup(people);
  const holders = cash?.holdings.filter((holding) => holding.amount > 0) ?? [];
  if (holders.length === 0) return null;
  const list = holders.map(({ personId, amount, currency }) => `${nameOf(personId)} ${money(amount, currency)}`).join(', ');
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      <Icon name="wallet" size={18} color="primary" />
      <View style={{ flex: 1 }}>
        <Txt variant="small">{`Holders keep the group cash they still have, and it is already counted here: ${list}.`}</Txt>
      </View>
    </View>
  );
}
