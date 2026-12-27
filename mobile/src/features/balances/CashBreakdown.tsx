import type { GroupCash, Id } from '@splitrek/core';
import { View } from 'react-native';

import { Txt } from '@/components/ui';
import { space, useTheme } from '@/theme';

import type { TripBalances } from './settlement';
import { money, netColor, netText } from './wording';

interface CashBreakdownProps {
  balances: TripBalances;
  cash: GroupCash;
  personId: Id;
}

export function CashBreakdown({ balances: { trip, ledger }, cash, personId }: CashBreakdownProps) {
  const theme = useTheme();
  const net = ledger.net[personId] ?? 0;
  const held = ledger.held[personId] ?? 0;
  const balance = net + held;
  const foreign = cash.holdings
    .filter((holding) => holding.personId === personId && holding.currency !== trip.currency)
    .map((holding) => money(holding.amount, holding.currency));
  return (
    <View style={{ gap: space.md, paddingTop: space.md, borderTopWidth: 1, borderTopColor: theme.border }}>
      <Line
        label="Balance"
        value={balance === 0 ? 'even' : netText(balance, trip.currency)}
        meaning="What they brought or paid, minus their own share of the costs"
        color={netColor(balance)}
      />
      <Line
        label="Holding"
        value={money(held, trip.currency)}
        meaning={['Group cash still in their hands', ...foreign].join(', including ')}
        color="text"
      />
      <Line
        label="To settle"
        value={netText(net, trip.currency)}
        meaning="Balance minus holding, because they keep that cash"
        color={netColor(net)}
      />
    </View>
  );
}

interface LineProps {
  label: string;
  value: string;
  meaning: string;
  color: ReturnType<typeof netColor> | 'text';
}

function Line({ label, value, meaning, color }: LineProps) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}. ${meaning}`} style={{ gap: 2 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: space.md }}>
        <Txt bold>{label}</Txt>
        <Txt bold color={color}>
          {value}
        </Txt>
      </View>
      <Txt variant="small" color="muted">
        {meaning}
      </Txt>
    </View>
  );
}
