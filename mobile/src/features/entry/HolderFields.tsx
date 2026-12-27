import { currencyDecimals } from '@splitrek/core';
import type { Person } from '@splitrek/core';
import { View } from 'react-native';

import { Row, Txt } from '@/components/ui';
import { space } from '@/theme';

import { errorKey } from './draftFields';
import type { DraftErrors } from './draftFields';
import { money } from './draftMath';
import { Group } from './Group';
import { LeftToAssign } from './LeftToAssign';
import { PersonChip } from './PersonChip';
import { PersonInputs } from './PersonInputs';
import { leftToAssign, poolTotal } from './poolDraft';
import type { PoolDraft } from './poolDraft';
import { TextButton } from './TextButton';

interface HolderFieldsProps {
  pool: PoolDraft;
  people: Person[];
  errors: DraftErrors;
  onChange: (patch: Partial<PoolDraft>) => void;
}

export function HolderFields({ pool, people, errors, onChange }: HolderFieldsProps) {
  const { holderIds, holderAmounts, currency } = pool;
  const holders = people.filter((person) => holderIds.includes(person.id));
  const total = poolTotal(pool);
  const toggle = (id: string) =>
    onChange({
      isHolderChosen: true,
      holderIds: holderIds.includes(id) ? holderIds.filter((other) => other !== id) : [...holderIds, id],
    });
  return (
    <Group label="Who keeps it?" error={holders.length > 1 && total > 0 ? undefined : errors.holders}>
      <Row wrap>
        {people.map((person) => (
          <PersonChip
            key={person.id}
            person={person}
            isSelected={holderIds.includes(person.id)}
            onPress={() => toggle(person.id)}
          />
        ))}
      </Row>
      {holders[0] && holders.length === 1 && total > 0 ? (
        <Txt variant="small" color="muted">{`${holders[0].name} keeps all ${money(total, currency)} for the group.`}</Txt>
      ) : null}
      {holders.length > 1 ? (
        <View style={{ gap: space.md }}>
          <PersonInputs
            people={holders}
            values={holderAmounts}
            unit="keeps"
            whole={currencyDecimals(currency) === 0}
            toKey={errorKey.holder}
            errors={errors}
            onChange={(amounts) => onChange({ isHolderChosen: true, holderIds, holderAmounts: amounts, isEvenSplit: false })}
          />
          {total > 0 ? <LeftToAssign left={leftToAssign(pool)} currency={currency} /> : null}
          <TextButton
            label="Split evenly"
            icon="git-compare"
            onPress={() => onChange({ isHolderChosen: true, holderIds, isEvenSplit: true })}
          />
        </View>
      ) : null}
    </Group>
  );
}
