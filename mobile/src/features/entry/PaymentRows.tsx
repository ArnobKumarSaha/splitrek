import type { Currency, Id, Person } from '@splitrek/core';
import { View } from 'react-native';

import { Card } from '@/components/ui';
import type { CashView } from '@/features/cash/cash';
import { space } from '@/theme';

import { AmountInput } from './AmountInput';
import { errorKey, newPayment } from './draft';
import type { DraftErrors, PaymentDraft } from './draft';
import { PersonPicker } from './PeoplePickers';
import { SourceChoice } from './SourceChoice';
import { TextButton } from './TextButton';

export type CashFor = (personId: Id, currency: Currency) => CashView;

interface PaymentRowsProps {
  rows: PaymentDraft[];
  people: Person[];
  suggestions: Currency[];
  errors: DraftErrors;
  whoLabel: string;
  /** Names one of several rows, such as "Payer" 2. */
  rowLabel: string;
  amountLabel: string;
  severalLabel: string;
  /** False when the screen shows the amount of a single row elsewhere. */
  showsSingleAmount?: boolean;
  autoFocus?: boolean;
  /** Changing one row's currency changes every row. */
  sharesCurrency?: boolean;
  /** Given only when the trip uses group cash. */
  cashFor?: CashFor;
  /** Such as "Paid with". */
  sourceLabel: string;
  onChange: (rows: PaymentDraft[]) => void;
}

export function PaymentRows(props: PaymentRowsProps) {
  const { rows, people, suggestions, errors, whoLabel, rowLabel, amountLabel, severalLabel, onChange } = props;
  const { showsSingleAmount, autoFocus, sharesCurrency, cashFor, sourceLabel } = props;
  const isSeveral = rows.length > 1;
  const change = (key: string, patch: Partial<PaymentDraft>) =>
    onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  const changeCurrency = (key: string, currency: Currency) =>
    sharesCurrency ? onChange(rows.map((row) => ({ ...row, currency }))) : change(key, { currency });

  const amountInput = (row: PaymentDraft, suffix: string) => (
    <AmountInput
      label={amountLabel + suffix}
      amount={row.amount}
      currency={row.currency}
      suggestions={suggestions}
      isHero={!isSeveral}
      autoFocus={autoFocus && !isSeveral && row.amount === ''}
      onChangeAmount={(amount) => change(row.key, { amount })}
      onChangeCurrency={(currency) => changeCurrency(row.key, currency)}
      error={errors[errorKey.amount(row.key)]}
    />
  );
  const personPicker = (row: PaymentDraft, label: string) => (
    <PersonPicker
      label={label}
      people={people}
      value={row.personId}
      onChange={(personId) => change(row.key, { personId })}
      error={errors[errorKey.person(row.key)]}
    />
  );

  const sourceChoice = (row: PaymentDraft) => {
    const person = people.find((candidate) => candidate.id === row.personId);
    if (!cashFor || !person) return null;
    return (
      <SourceChoice
        label={sourceLabel}
        name={person.name}
        currency={row.currency}
        view={cashFor(row.personId, row.currency)}
        isGroupCash={row.isGroupCash}
        onChange={(isGroupCash) => change(row.key, { isGroupCash, isSourceChosen: true })}
      />
    );
  };

  return (
    <View style={{ gap: space.md }}>
      {rows.map((row, index) => {
        if (!isSeveral) {
          return (
            <View key={row.key} style={{ gap: space.lg }}>
              {showsSingleAmount ? amountInput(row, '') : null}
              {personPicker(row, whoLabel)}
              {sourceChoice(row)}
            </View>
          );
        }
        const suffix = ` ${index + 1}`;
        return (
          <Card key={row.key}>
            {personPicker(row, rowLabel + suffix)}
            {amountInput(row, suffix)}
            {sourceChoice(row)}
            <TextButton
              label="Remove"
              icon="trash"
              accessibilityLabel={`Remove ${rowLabel.toLowerCase()}${suffix}`}
              tone="negative"
              onPress={() => onChange(rows.filter((other) => other.key !== row.key))}
            />
          </Card>
        );
      })}
      <TextButton
        label={isSeveral ? 'Add another person' : severalLabel}
        icon="person-add"
        onPress={() => onChange([...rows, newPayment(rows[0]?.currency ?? suggestions[0] ?? '')])}
      />
    </View>
  );
}
