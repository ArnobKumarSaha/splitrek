import type { Currency, Entry, Person, Trip } from '@splitrek/core';

import { currenciesOf } from './draft';
import type { Draft, DraftErrors, EntryIdentity } from './draft';
import { previewShares } from './draftMath';
import type { CashFor } from './PaymentRows';
import { PaymentRows } from './PaymentRows';
import { RateFields } from './RateFields';
import type { KnownRates } from './RateFields';
import { Section } from './Section';
import { SplitFields } from './SplitFields';
import { splitSummary } from './splitSummary';

interface SpendingFieldsProps {
  draft: Draft;
  trip: Trip;
  people: Person[];
  otherEntries: Entry[];
  identity: EntryIdentity;
  suggestions: Currency[];
  knownRates: KnownRates;
  errors: DraftErrors;
  /** Given only when the trip uses group cash. */
  cashFor?: CashFor;
  onChange: (patch: Partial<Draft>) => void;
}

const splitErrorKeys = /^(split$|weight:|exact:|itemPeople:)/;

export function SpendingFields(props: SpendingFieldsProps) {
  const { draft, trip, people, otherEntries, identity, suggestions, knownRates, errors, cashFor, onChange } = props;
  const isRefund = draft.kind === 'refund';
  const preview = previewShares(draft, trip, people, otherEntries, identity);
  const foreign = currenciesOf(draft.payments).filter((currency) => currency !== trip.currency);
  const itemKeys = new Set(draft.items.map((item) => `amount:${item.key}`));
  const isSplitError = Object.keys(errors).some((key) => splitErrorKeys.test(key) || itemKeys.has(key));
  const isDefaultSplit = draft.splitMode === 'equal' && draft.equalPeople.length === people.length;

  return (
    <>
      <PaymentRows
        rows={draft.payments}
        people={people}
        suggestions={suggestions}
        errors={errors}
        whoLabel={isRefund ? 'Who got the money back' : 'Paid by'}
        rowLabel={isRefund ? 'Receiver' : 'Payer'}
        amountLabel="Amount"
        severalLabel={isRefund ? 'Several people got it' : 'Several people paid'}
        cashFor={cashFor}
        sourceLabel={isRefund ? 'Received as' : 'Paid with'}
        onChange={(payments) => onChange({ payments })}
      />
      <Section
        title={isRefund ? 'Split the refund' : 'Split'}
        icon="pie-chart"
        summary={splitSummary(draft, people, preview)}
        startOpen={!isDefaultSplit}
        hasError={isSplitError}>
        <SplitFields draft={draft} people={people} preview={preview} errors={errors} onChange={onChange} />
      </Section>
      {foreign.length > 0 ? (
        <Section
          title="Exchange rate"
          icon="trending-up"
          summary={foreign
            .map((currency) => {
              if (draft.rates[currency]?.trim()) return `${currency}: own rate`;
              return `${currency}: ${knownRates[currency] ? 'trip rate' : 'no rate yet'}`;
            })
            .join(', ')}
          startOpen={foreign.some((currency) => draft.rates[currency])}
          hasError={foreign.some((currency) => errors[`rate:${currency}`])}>
          <RateFields
            currencies={foreign}
            trip={trip}
            known={knownRates}
            values={draft.rates}
            errors={errors}
            onChange={(rates) => onChange({ rates })}
          />
        </Section>
      ) : null}
    </>
  );
}
