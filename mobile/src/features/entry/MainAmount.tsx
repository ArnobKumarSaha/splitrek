import type { Currency, Entry, Trip } from '@splitrek/core';
import { View } from 'react-native';

import { Txt } from '@/components/ui';
import { space } from '@/theme';

import { AmountInput } from './AmountInput';
import { errorKey, keptTripAmount } from './draft';
import type { Draft, DraftErrors, PaymentDraft } from './draft';
import { money, totalsByCurrency } from './draftMath';

interface MainAmountProps {
  draft: Draft;
  trip: Trip;
  original?: Entry;
  suggestions: Currency[];
  errors: DraftErrors;
  onChange: (patch: Partial<Draft>) => void;
}

/** The one big number of an expense, refund or transfer. */
export function MainAmount({ draft, trip, original, suggestions, errors, onChange }: MainAmountProps) {
  const [payment, ...others] = draft.payments;
  if (!payment) return null;
  if (others.length > 0 && draft.kind !== 'transfer') return <Total rows={draft.payments} />;
  const change = (patch: Partial<PaymentDraft>) => onChange({ payments: [{ ...payment, ...patch }, ...others] });
  const fixed = draft.kind === 'transfer' && original?.kind === 'transfer' ? original.tripAmount : undefined;
  return (
    <View style={{ gap: space.sm }}>
      <AmountInput
        label="Amount"
        amount={payment.amount}
        currency={payment.currency}
        suggestions={suggestions}
        isHero
        autoFocus={!original && payment.amount === ''}
        onChangeAmount={(amount) => change({ amount })}
        onChangeCurrency={(currency) => change({ currency })}
        error={errors[errorKey.amount(payment.key)]}
      />
      {fixed !== undefined ? (
        <Txt variant="small" color="muted">
          {keptTripAmount(draft, original) === undefined
            ? `No longer fixed at ${money(fixed, trip.currency)}; the trip rate will be used.`
            : `Counts as exactly ${money(fixed, trip.currency)}. Changing the amount or currency removes this.`}
        </Txt>
      ) : null}
    </View>
  );
}

function Total({ rows }: { rows: PaymentDraft[] }) {
  return (
    <View style={{ gap: space.xs }}>
      <Txt bold>Total</Txt>
      <Txt variant="title">
        {totalsByCurrency(rows)
          .map((total) => money(total.amount, total.currency))
          .join(' + ')}
      </Txt>
      <Txt variant="small" color="muted">
        Added up from what each person paid below
      </Txt>
    </View>
  );
}
