import type { RateSource } from '@splitrek/core';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Txt } from '@/components/ui';
import { space } from '@/theme';

import { AllSettled } from './AllSettled';
import { Notice } from './Notice';
import { PaymentCard } from './PaymentCard';
import { paymentsHeading, rateText } from './resultText';
import type { PlannedPayment, TripBalances } from './settlement';
import { nameLookup } from './wording';

const sourceTexts: Record<RateSource, string> = {
  manual: 'set by you',
  exchange: 'from your own exchanges',
  market: 'market rate',
};

const paymentKey = (payment: PlannedPayment) => `${payment.from}-${payment.to}-${payment.tripAmount}`;

export function SettleUp({ balances, hasEntries }: { balances: TripBalances; hasEntries: boolean }) {
  const { trip, people, payments, settlementRate, isMissingSettlementRate } = balances;
  const [confirming, setConfirming] = useState<string>();
  const nameOf = nameLookup(people);
  if (payments.length === 0) return <AllSettled hasEntries={hasEntries} />;

  return (
    <View style={{ gap: space.md }}>
      <Txt variant="heading">
        {paymentsHeading(payments.length)}
      </Txt>
      {isMissingSettlementRate ? (
        <Notice
          heading={`No ${trip.settlementCurrency} rate yet`}
          text={`Payments are shown in ${trip.currency}. Add a rate to pay in ${trip.settlementCurrency}.`}>
          <Button
            label={`Add ${trip.settlementCurrency} rate`}
            icon="swap-horizontal"
            kind="secondary"
            onPress={() => router.push(`/trip/${trip.id}/settings`)}
          />
        </Notice>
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
      {settlementRate ? (
        <Txt variant="small" color="muted" align="center">
          {`${rateText(balances)} (${sourceTexts[settlementRate.source]})`}
        </Txt>
      ) : null}
      <Button
        label="Share who pays whom"
        icon="share-social-outline"
        onPress={() => router.push({ pathname: '/trip/[tripId]/share', params: { tripId: trip.id } })}
      />
    </View>
  );
}
