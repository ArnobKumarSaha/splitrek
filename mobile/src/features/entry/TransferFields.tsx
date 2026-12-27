import type { Person } from '@splitrek/core';
import { View } from 'react-native';

import { space } from '@/theme';

import { errorKey } from './draft';
import type { Draft, DraftErrors } from './draft';
import { FlowArrow } from './FlowArrow';
import { PersonPicker } from './PeoplePickers';

interface TransferFieldsProps {
  draft: Draft;
  people: Person[];
  errors: DraftErrors;
  onChange: (patch: Partial<Draft>) => void;
}

export function TransferFields({ draft, people, errors, onChange }: TransferFieldsProps) {
  const [payment, ...others] = draft.payments;
  if (!payment) return null;
  return (
    <View style={{ gap: space.md }}>
      <PersonPicker
        label="From (who gave it)"
        people={people}
        value={payment.personId}
        onChange={(personId) => onChange({ payments: [{ ...payment, personId }, ...others] })}
        error={errors[errorKey.person(payment.key)]}
      />
      <FlowArrow />
      <PersonPicker
        label="To (who got it)"
        people={people}
        value={draft.to}
        onChange={(to) => onChange({ to })}
        error={errors.to}
      />
    </View>
  );
}
