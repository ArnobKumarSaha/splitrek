import { View } from 'react-native';

import { Txt } from '@/components/ui';
import { money } from '@/features/trip/entryText';
import { space } from '@/theme';

import { signedMoney } from './cash';
import type { CashTotals } from './cash';

export function CashTotalsView({ totals }: { totals: CashTotals[] }) {
  return totals.map(({ currency, collected, spent, other, left }) => (
    <View key={currency} style={{ gap: space.xs }}>
      <Txt variant="title">{`${money(left, currency)} left`}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: space.xs }}>
        <Txt variant="small" color="muted">{`Collected ${money(collected, currency)}`}</Txt>
        <Txt variant="small" color="muted">{`Spent ${money(spent, currency)}`}</Txt>
        {other === 0 ? null : (
          <Txt variant="small" color="muted">{`Exchanged or paid back ${signedMoney(other, currency)}`}</Txt>
        )}
      </View>
    </View>
  ));
}
