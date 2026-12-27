import type { Ref } from 'react';
import { View } from 'react-native';
import type { ViewInstance } from 'react-native';

import { Txt } from '@/components/ui';
import { FixedLook, space, useTheme } from '@/theme';

import { PaymentFlow } from './PaymentFlow';
import { holdersText, paymentsHeading, rateText } from './resultText';
import type { TripBalances } from './settlement';
import { money, nameLookup } from './wording';

/** Always light, so the image reads well in any chat. */
export function ResultCard({ balances, ref }: { balances: TripBalances; ref: Ref<ViewInstance> }) {
  return (
    <FixedLook value="light">
      <CardContent balances={balances} ref={ref} />
    </FixedLook>
  );
}

function CardContent({ balances, ref }: { balances: TripBalances; ref: Ref<ViewInstance> }) {
  const theme = useTheme();
  const { trip, people, payments, ledger } = balances;
  const nameOf = nameLookup(people);
  const notes = [rateText(balances), holdersText(balances)].filter((text) => text !== undefined);
  return (
    // Android drops views that only arrange others, and then there is nothing to capture.
    <View ref={ref} collapsable={false} style={{ backgroundColor: theme.surface, padding: space.lg, gap: space.lg }}>
      <View style={{ gap: space.xs }}>
        <Txt variant="title">{trip.name}</Txt>
        <Txt color="muted">{paymentsHeading(payments.length)}</Txt>
      </View>
      {payments.map((payment) => (
        <View
          key={`${payment.from}-${payment.to}`}
          style={{ borderTopWidth: 1, borderColor: theme.border, paddingTop: space.lg }}>
          <PaymentFlow
            payment={payment}
            tripCurrency={trip.currency}
            from={nameOf(payment.from)}
            to={nameOf(payment.to)}
          />
        </View>
      ))}
      <View style={{ borderTopWidth: 1, borderColor: theme.border, paddingTop: space.md, gap: space.xs }}>
        <Txt bold>{`Total spent: ${money(ledger.totalSpent, trip.currency)}`}</Txt>
        {notes.map((note) => (
          <Txt key={note} variant="small" color="muted">
            {note}
          </Txt>
        ))}
      </View>
    </View>
  );
}
