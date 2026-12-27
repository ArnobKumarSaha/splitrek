import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Txt } from '@/components/ui';
import { newId, saveEntry } from '@/store/tripStore';
import { space } from '@/theme';

import { localDate } from './date';
import type { PlannedPayment, TripBalances } from './settlement';
import { errorText, money, nameLookup } from './wording';

const paymentKey = (payment: PlannedPayment) => `${payment.from}-${payment.to}-${payment.tripAmount}`;

export function SettleUp({ balances }: { balances: TripBalances }) {
  const { trip, people, payments, isMissingSettlementRate } = balances;
  const [confirming, setConfirming] = useState<string>();
  const nameOf = nameLookup(people);

  return (
    <View style={{ gap: space.md }}>
      <Txt variant="heading">Settle up</Txt>
      {payments.length === 0 ? <Txt color="muted">Everyone is settled. No payments needed.</Txt> : null}
      {isMissingSettlementRate && payments.length > 0 ? (
        <Card tone="warning">
          <Txt>
            {`No exchange rate for ${trip.settlementCurrency}, so payments are in ${trip.currency}. Add a ${trip.settlementCurrency} rate to the trip to settle in ${trip.settlementCurrency}.`}
          </Txt>
        </Card>
      ) : null}
      {payments.map((payment) => {
        const key = paymentKey(payment);
        return (
          <PaymentCard
            key={key}
            payment={payment}
            tripId={trip.id}
            tripCurrency={trip.currency}
            from={nameOf(payment.from)}
            to={nameOf(payment.to)}
            isConfirming={confirming === key}
            onAsk={() => setConfirming(key)}
            onClose={() => setConfirming(undefined)}
          />
        );
      })}
    </View>
  );
}

interface PaymentCardProps {
  payment: PlannedPayment;
  tripId: string;
  tripCurrency: string;
  from: string;
  to: string;
  isConfirming: boolean;
  onAsk: () => void;
  onClose: () => void;
}

function PaymentCard({ payment, tripId, tripCurrency, from, to, isConfirming, onAsk, onClose }: PaymentCardProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const amount = money(payment.amount, payment.currency);

  const markPaid = async () => {
    setIsSaving(true);
    setError('');
    const now = new Date();
    try {
      await saveEntry({
        id: newId(),
        tripId,
        kind: 'transfer',
        date: localDate(now),
        createdAt: now.getTime(),
        title: 'Settlement',
        from: payment.from,
        to: payment.to,
        amount: payment.amount,
        currency: payment.currency,
        tripAmount: payment.tripAmount,
        isSettlement: true,
      });
      onClose();
    } catch (cause) {
      setError(`Could not save the payment: ${errorText(cause)}`);
    }
    setIsSaving(false);
  };

  return (
    <Card>
      <View style={{ gap: space.xs }}>
        <Txt>{`${from} pays ${to}`}</Txt>
        <Txt variant="heading">{amount}</Txt>
        {payment.currency === tripCurrency ? null : (
          <Txt variant="small" color="muted">
            {`Worth ${money(payment.tripAmount, tripCurrency)}`}
          </Txt>
        )}
      </View>
      {isConfirming ? (
        <View accessibilityLiveRegion="polite" style={{ gap: space.sm }}>
          <Txt>{`Has ${from} already given ${to} ${amount}? This records the payment.`}</Txt>
          <Button label="Yes, record payment" busy={isSaving} onPress={markPaid} />
          <Button label="Cancel" kind="secondary" disabled={isSaving} onPress={onClose} />
        </View>
      ) : (
        <Button label="Mark as paid" spokenLabel={`Mark ${from} to ${to} as paid`} kind="secondary" onPress={onAsk} />
      )}
      {error ? <Txt color="negative">{error}</Txt> : null}
    </Card>
  );
}
