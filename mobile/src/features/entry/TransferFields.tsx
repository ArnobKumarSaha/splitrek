import type { Currency, Entry, Person, Trip } from '@splitrek/core';

import { Card, Txt } from '@/components/ui';

import { AmountInput } from './AmountInput';
import { errorKey, keptTripAmount } from './draft';
import type { Draft, DraftErrors, PaymentDraft } from './draft';
import { money } from './draftMath';
import { PersonPicker } from './PersonChips';

interface TransferFieldsProps {
  draft: Draft;
  trip: Trip;
  original?: Entry;
  people: Person[];
  suggestions: Currency[];
  errors: DraftErrors;
  onChange: (patch: Partial<Draft>) => void;
}

export function TransferFields({ draft, trip, original, people, suggestions, errors, onChange }: TransferFieldsProps) {
  const [payment, ...others] = draft.payments;
  if (!payment) return null;
  const change = (patch: Partial<PaymentDraft>) => onChange({ payments: [{ ...payment, ...patch }, ...others] });
  const fixed = original?.kind === 'transfer' ? original.tripAmount : undefined;
  return (
    <Card>
      <AmountInput
        label="Amount"
        amount={payment.amount}
        currency={payment.currency}
        suggestions={suggestions}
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
      <PersonPicker
        label="From"
        people={people}
        value={payment.personId}
        onChange={(personId) => change({ personId })}
        error={errors[errorKey.person(payment.key)]}
      />
      <PersonPicker label="To" people={people} value={draft.to} onChange={(to) => onChange({ to })} error={errors.to} />
    </Card>
  );
}
