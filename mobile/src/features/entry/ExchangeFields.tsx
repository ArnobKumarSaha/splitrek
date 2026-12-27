import type { Currency, Person } from '@splitrek/core';
import { View } from 'react-native';

import { Icon, Txt } from '@/components/ui';
import { space } from '@/theme';

import type { Draft, DraftErrors } from './draft';
import { exchangeRateText } from './draftMath';
import { ErrorText } from './ErrorText';
import { FlowArrow } from './FlowArrow';
import type { CashFor } from './PaymentRows';
import { PaymentRows } from './PaymentRows';

interface ExchangeFieldsProps {
  draft: Draft;
  people: Person[];
  suggestions: Currency[];
  errors: DraftErrors;
  autoFocus: boolean;
  /** Given only when the trip uses group cash. */
  cashFor?: CashFor;
  onChange: (patch: Partial<Draft>) => void;
}

export function ExchangeFields({ draft, people, suggestions, errors, autoFocus, cashFor, onChange }: ExchangeFieldsProps) {
  const rate = exchangeRateText(draft);
  return (
    <View style={{ gap: space.md }}>
      <PaymentRows
        rows={draft.given}
        people={people}
        suggestions={suggestions}
        errors={errors}
        whoLabel="Who gave it"
        rowLabel="Giver"
        amountLabel="Gave"
        severalLabel="Several people gave money"
        showsSingleAmount
        autoFocus={autoFocus}
        sharesCurrency
        cashFor={cashFor}
        sourceLabel="Paid with"
        onChange={(given) => onChange({ given })}
      />
      <ErrorText message={errors.given} />
      <FlowArrow />
      <PaymentRows
        rows={draft.received}
        people={people}
        suggestions={suggestions}
        errors={errors}
        whoLabel="Who got it"
        rowLabel="Receiver"
        amountLabel="Got"
        severalLabel="Several people got money"
        showsSingleAmount
        sharesCurrency
        cashFor={cashFor}
        sourceLabel="Received as"
        onChange={(received) => onChange({ received })}
      />
      <ErrorText message={errors.received} />
      {rate ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Icon name="trending-up" size={20} color="primary" />
          <Txt bold>{`Your rate: ${rate}`}</Txt>
        </View>
      ) : null}
    </View>
  );
}
