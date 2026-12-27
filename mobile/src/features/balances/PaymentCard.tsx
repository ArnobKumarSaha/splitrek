import type { Id } from '@splitrek/core';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Txt } from '@/components/ui';
import { newId, saveEntry } from '@/store/tripStore';
import { space } from '@/theme';

import { localDate } from './date';
import { PaymentFlow } from './PaymentFlow';
import type { PlannedPayment } from './settlement';
import { errorText, money } from './wording';

interface PaymentCardProps {
  payment: PlannedPayment;
  tripId: Id;
  tripCurrency: string;
  from: string;
  to: string;
  isConfirming: boolean;
  onAsk: () => void;
  onClose: () => void;
}

export function PaymentCard({ payment, tripId, tripCurrency, from, to, isConfirming, onAsk, onClose }: PaymentCardProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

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
      <PaymentFlow payment={payment} tripCurrency={tripCurrency} from={from} to={to} />
      {isConfirming ? (
        <View accessibilityLiveRegion="polite" style={{ gap: space.sm }}>
          <Txt align="center">
            {`Has ${from} already given ${to} ${money(payment.amount, payment.currency)}? This records the payment.`}
          </Txt>
          <Button label="Yes, record payment" icon="checkmark" busy={isSaving} onPress={markPaid} />
          <Button label="Cancel" kind="secondary" disabled={isSaving} onPress={onClose} />
        </View>
      ) : (
        <Button
          label="Mark as paid"
          spokenLabel={`Mark ${from} to ${to} as paid`}
          icon="checkmark-circle-outline"
          kind="secondary"
          onPress={onAsk}
        />
      )}
      {error ? <Txt color="negative">{error}</Txt> : null}
    </Card>
  );
}
