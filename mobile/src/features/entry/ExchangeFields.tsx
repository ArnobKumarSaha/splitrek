import type { Currency, Person } from '@splitrek/core';

import { Card, Txt } from '@/components/ui';

import type { Draft, DraftErrors } from './draft';
import { exchangeRateText } from './draftMath';
import { ErrorText } from './ErrorText';
import { PaymentRows } from './PaymentRows';

interface ExchangeFieldsProps {
  draft: Draft;
  people: Person[];
  suggestions: Currency[];
  errors: DraftErrors;
  onChange: (patch: Partial<Draft>) => void;
}

export function ExchangeFields({ draft, people, suggestions, errors, onChange }: ExchangeFieldsProps) {
  const rate = exchangeRateText(draft);
  return (
    <>
      <Txt variant="heading">Money given</Txt>
      <PaymentRows
        rows={draft.given}
        people={people}
        suggestions={suggestions}
        errors={errors}
        whoLabel="Given by"
        amountLabel="Amount given"
        addLabel="Add giver"
        sharesCurrency
        onChange={(given) => onChange({ given })}
      />
      <ErrorText message={errors.given} />
      <Txt variant="heading">Money received</Txt>
      <PaymentRows
        rows={draft.received}
        people={people}
        suggestions={suggestions}
        errors={errors}
        whoLabel="Received by"
        amountLabel="Amount received"
        addLabel="Add receiver"
        sharesCurrency
        onChange={(received) => onChange({ received })}
      />
      <ErrorText message={errors.received} />
      {rate ? (
        <Card>
          <Txt bold>{`Your rate: ${rate}`}</Txt>
        </Card>
      ) : null}
    </>
  );
}
