import type { Id, Person } from '@splitrek/core';
import { View } from 'react-native';

import { space } from '@/theme';

import { errorKey } from './draft';
import type { Draft, DraftErrors } from './draft';
import { FlowArrow } from './FlowArrow';
import type { CashFor } from './PaymentRows';
import { PersonPicker } from './PeoplePickers';
import { SourceChoice } from './SourceChoice';

interface TransferFieldsProps {
  draft: Draft;
  people: Person[];
  errors: DraftErrors;
  /** Given only when the trip uses group cash. */
  cashFor?: CashFor;
  onChange: (patch: Partial<Draft>) => void;
}

export function TransferFields({ draft, people, errors, cashFor, onChange }: TransferFieldsProps) {
  const [payment, ...others] = draft.payments;
  if (!payment) return null;
  const { currency } = payment;
  const nameOf = (id: Id) => people.find((person) => person.id === id)?.name ?? '';
  const [from, to] = [nameOf(payment.personId), nameOf(draft.to)];
  return (
    <View style={{ gap: space.md }}>
      <PersonPicker
        label="From (who gave it)"
        people={people}
        value={payment.personId}
        onChange={(personId) => onChange({ payments: [{ ...payment, personId }, ...others] })}
        error={errors[errorKey.person(payment.key)]}
      />
      {cashFor && from ? (
        <SourceChoice
          label="Taken from"
          name={from}
          currency={currency}
          view={cashFor(payment.personId, currency)}
          isGroupCash={draft.fromGroupCash}
          otherLabel="Personal"
          meaning={
            draft.fromGroupCash
              ? `Group cash: ${from} held it for the group.`
              : `Personal: it was ${from}’s own money, and counts in ${from}’s favour.`
          }
          onChange={(fromGroupCash) => onChange({ fromGroupCash })}
        />
      ) : null}
      <FlowArrow />
      <PersonPicker
        label="To (who got it)"
        people={people}
        value={draft.to}
        onChange={(next) => onChange({ to: next })}
        error={errors.to}
      />
      {cashFor && to ? (
        <SourceChoice
          label="Received as"
          name={to}
          currency={currency}
          view={cashFor(draft.to, currency)}
          isGroupCash={draft.toGroupCash}
          otherLabel="Personal"
          meaning={
            draft.toGroupCash
              ? `Group cash: ${to} holds it for the group.`
              : `Personal: it is ${to}’s now, and counts in what ${to} owes.`
          }
          onChange={(toGroupCash) => onChange({ toGroupCash })}
        />
      ) : null}
    </View>
  );
}
