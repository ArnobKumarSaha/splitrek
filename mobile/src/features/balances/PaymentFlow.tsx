import { formatAmount } from '@splitrek/core';
import { useWindowDimensions, View } from 'react-native';

import { Avatar, Icon, Txt } from '@/components/ui';
import { space, useTheme } from '@/theme';

import type { PlannedPayment } from './settlement';
import { money } from './wording';

const longestInlineAmount = 12;

interface PaymentFlowProps {
  payment: PlannedPayment;
  tripCurrency: string;
  from: string;
  to: string;
}

export function PaymentFlow({ payment, tripCurrency, from, to }: PaymentFlowProps) {
  const theme = useTheme();
  const { fontScale } = useWindowDimensions();
  const number = formatAmount(payment.amount, payment.currency);
  const isInline = number.length * fontScale <= longestInlineAmount;
  const worth = payment.currency === tripCurrency ? '' : `worth ${money(payment.tripAmount, tripCurrency)}`;
  const amount = (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'baseline', columnGap: space.xs }}>
      <Txt variant={number.length > 9 ? 'heading' : 'title'}>{number}</Txt>
      <Txt bold>{payment.currency}</Txt>
    </View>
  );
  return (
    <View
      accessible
      accessibilityLabel={[`${from} pays ${to} ${money(payment.amount, payment.currency)}`, worth].filter(Boolean).join(', ')}
      style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Avatar id={payment.from} name={from} size={48} />
        <View style={{ flex: 1 }}>
          {isInline ? amount : null}
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1, height: 2, marginRight: -6, backgroundColor: theme.primary }} />
            <Icon name="chevron-forward" size={18} color="primary" />
          </View>
        </View>
        <Avatar id={payment.to} name={to} size={48} />
      </View>
      <View style={{ flexDirection: 'row', gap: space.lg }}>
        <Party name={from} role="pays" align="left" />
        <Party name={to} role="gets" align="right" />
      </View>
      {isInline ? null : amount}
      {worth ? (
        <Txt variant="small" color="muted" align="center">
          {worth}
        </Txt>
      ) : null}
    </View>
  );
}

function Party({ name, role, align }: { name: string; role: string; align: 'left' | 'right' }) {
  return (
    <View style={{ flex: 1 }}>
      <Txt align={align} bold lines={2}>
        {name}
      </Txt>
      <Txt variant="small" color="muted" align={align}>
        {role}
      </Txt>
    </View>
  );
}
