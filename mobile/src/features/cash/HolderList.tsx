import type { Holding, Person } from '@splitrek/core';
import { View } from 'react-native';

import { Avatar, Icon, Txt } from '@/components/ui';
import { money, nameLookup } from '@/features/trip/entryText';
import { space } from '@/theme';

export function HolderList({ holdings, people }: { holdings: Holding[]; people: Person[] }) {
  const nameOf = nameLookup(people);
  if (holdings.length === 0) return <Txt color="muted">Nobody holds group cash right now.</Txt>;
  return holdings.map(({ personId, currency, amount }) => {
    const isMissing = amount < 0;
    return (
      <View
        key={`${personId}-${currency}`}
        accessible
        accessibilityLabel={`${nameOf(personId)} ${isMissing ? 'is short of' : 'holds'} ${money(Math.abs(amount), currency)}`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Avatar id={personId} name={nameOf(personId)} />
        <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.md }}>
          <View style={{ flexShrink: 1 }}>
            <Txt lines={2}>{nameOf(personId)}</Txt>
          </View>
          <View style={{ marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            {isMissing ? <Icon name="warning" size={16} color="negative" /> : null}
            <Txt bold color={isMissing ? 'negative' : 'text'}>
              {money(amount, currency)}
            </Txt>
          </View>
        </View>
      </View>
    );
  });
}
