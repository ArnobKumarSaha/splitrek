import type { Currency, Entry, Person, Trip } from '@splitrek/core';

import { Txt } from '@/components/ui';

import { currenciesOf } from './draft';
import type { Draft, DraftErrors, EntryIdentity } from './draft';
import { money, previewShares, totalsByCurrency } from './draftMath';
import type { SharePreview } from './draftMath';
import { PaymentRows } from './PaymentRows';
import { RateFields } from './RateFields';
import type { KnownRates } from './RateFields';
import { Section } from './Section';
import { SplitFields } from './SplitFields';

interface SpendingFieldsProps {
  draft: Draft;
  trip: Trip;
  people: Person[];
  otherEntries: Entry[];
  identity: EntryIdentity;
  suggestions: Currency[];
  knownRates: KnownRates;
  errors: DraftErrors;
  onChange: (patch: Partial<Draft>) => void;
}

function splitSummary(draft: Draft, people: Person[], preview: SharePreview | null): string {
  if (draft.splitMode === 'exact') return 'Exact amounts';
  if (draft.splitMode === 'weights') return 'By shares';
  if (draft.splitMode === 'items') return 'Item by item';
  const count = draft.equalPeople.length;
  const who = count === people.length ? `everyone (${count})` : `${count} of ${people.length} people`;
  const amounts = preview ? [...new Set(Object.values(preview.amounts))] : [];
  if (!preview || amounts.length === 0) return `Equally between ${who}`;
  const about = amounts.length > 1 ? 'about ' : '';
  return `Equally between ${who}, ${about}${money(Math.max(...amounts), preview.currency)} each`;
}

const splitErrorKeys = /^(split$|weight:|exact:|itemPeople:)/;

export function SpendingFields(props: SpendingFieldsProps) {
  const { draft, trip, people, otherEntries, identity, suggestions, knownRates, errors, onChange } = props;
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
        amountLabel="Amount"
        addLabel={isRefund ? 'Add another person' : 'Add payer'}
        onChange={(payments) => onChange({ payments })}
      />
      {draft.payments.length > 1 ? (
        <Txt bold>
          {`Total: ${totalsByCurrency(draft.payments)
            .map((total) => money(total.amount, total.currency))
            .join(' + ')}`}
        </Txt>
      ) : null}
      <Section
        title={isRefund ? 'Refund goes to' : 'Split'}
        summary={splitSummary(draft, people, preview)}
        startOpen={!isDefaultSplit}
        hasError={isSplitError}>
        <SplitFields draft={draft} people={people} preview={preview} errors={errors} onChange={onChange} />
      </Section>
      {foreign.length > 0 ? (
        <Section
          title="Exchange rate"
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
