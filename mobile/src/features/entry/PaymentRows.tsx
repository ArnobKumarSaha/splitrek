import type { Currency, Person } from '@splitrek/core';

import { Card } from '@/components/ui';

import { AmountInput } from './AmountInput';
import { errorKey, newPayment } from './draft';
import type { DraftErrors, PaymentDraft } from './draft';
import { PersonPicker } from './PersonChips';
import { TextButton } from './TextButton';

interface PaymentRowsProps {
  rows: PaymentDraft[];
  people: Person[];
  suggestions: Currency[];
  errors: DraftErrors;
  whoLabel: string;
  amountLabel: string;
  addLabel: string;
  /** Changing one row's currency changes every row. */
  sharesCurrency?: boolean;
  onChange: (rows: PaymentDraft[]) => void;
}

export function PaymentRows(props: PaymentRowsProps) {
  const { rows, people, suggestions, errors, whoLabel, amountLabel, addLabel, sharesCurrency, onChange } = props;
  const isSeveral = rows.length > 1;
  const change = (key: string, patch: Partial<PaymentDraft>) =>
    onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  const changeCurrency = (key: string, currency: Currency) =>
    sharesCurrency ? onChange(rows.map((row) => ({ ...row, currency }))) : change(key, { currency });

  return (
    <>
      {rows.map((row, index) => {
        const suffix = isSeveral ? ` ${index + 1}` : '';
        return (
          <Card key={row.key}>
            <AmountInput
              label={amountLabel + suffix}
              amount={row.amount}
              currency={row.currency}
              suggestions={suggestions}
              onChangeAmount={(amount) => change(row.key, { amount })}
              onChangeCurrency={(currency) => changeCurrency(row.key, currency)}
              error={errors[errorKey.amount(row.key)]}
            />
            <PersonPicker
              label={whoLabel + suffix}
              people={people}
              value={row.personId}
              onChange={(personId) => change(row.key, { personId })}
              error={errors[errorKey.person(row.key)]}
            />
            {isSeveral ? (
              <TextButton
                label="Remove"
                accessibilityLabel={`Remove ${whoLabel.toLowerCase()}${suffix}`}
                tone="negative"
                onPress={() => onChange(rows.filter((other) => other.key !== row.key))}
              />
            ) : null}
          </Card>
        );
      })}
      <TextButton
        label={addLabel}
        onPress={() => onChange([...rows, newPayment(rows[0]?.currency ?? suggestions[0] ?? '')])}
      />
    </>
  );
}
