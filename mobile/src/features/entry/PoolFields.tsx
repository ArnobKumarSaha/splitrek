import type { Currency, Person } from '@splitrek/core';
import { View } from 'react-native';

import { Card, Txt } from '@/components/ui';
import { space } from '@/theme';

import { ContributionFields } from './ContributionFields';
import type { DraftErrors } from './draftFields';
import { money } from './draftMath';
import { HolderFields } from './HolderFields';
import { newContribution, poolTotal } from './poolDraft';
import type { ContributionDraft, PoolDraft } from './poolDraft';
import { TextButton } from './TextButton';

interface PoolFieldsProps {
  pool: PoolDraft;
  people: Person[];
  suggestions: Currency[];
  errors: DraftErrors;
  isNew: boolean;
  onChange: (pool: PoolDraft) => void;
}

export function PoolFields({ pool, people, suggestions, errors, isNew, onChange }: PoolFieldsProps) {
  const { lines, currency } = pool;
  const isSeveral = lines.length > 1;
  const change = (patch: Partial<PoolDraft>) => onChange({ ...pool, ...patch });
  const changeLine = (key: string, patch: Partial<ContributionDraft>) =>
    change({ lines: lines.map((line) => (line.key === key ? { ...line, ...patch } : line)) });
  const addLine = () => {
    const last = lines.at(-1);
    const foreign = suggestions.find((option) => option !== currency) ?? 'USD';
    change({ lines: [...lines, newContribution(last?.givenCurrency ?? foreign, last?.how)] });
  };

  const fields = (line: ContributionDraft, suffix: string) => (
    <ContributionFields
      line={line}
      currency={currency}
      people={people}
      suggestions={suggestions}
      errors={errors}
      suffix={suffix}
      autoFocus={isNew && !isSeveral && line.amount === ''}
      canAddFee={isNew}
      onChange={(patch) => changeLine(line.key, patch)}
      onChangeCurrency={(next) => change({ currency: next })}
    />
  );

  return (
    <View style={{ gap: space.lg }}>
      {lines.map((line, index) =>
        isSeveral ? (
          <Card key={line.key}>
            {fields(line, ` ${index + 1}`)}
            <TextButton
              label="Remove"
              icon="trash"
              accessibilityLabel={`Remove line ${index + 1}`}
              tone="negative"
              onPress={() => change({ lines: lines.filter((other) => other.key !== line.key) })}
            />
          </Card>
        ) : (
          <View key={line.key} style={{ gap: space.lg }}>
            {fields(line, '')}
          </View>
        ),
      )}
      <TextButton
        label={isSeveral ? 'Add another person' : 'Several people brought cash'}
        icon="person-add"
        onPress={addLine}
      />
      {isSeveral ? (
        <View accessibilityLiveRegion="polite">
          <Txt variant="small" color="muted">
            Total collected
          </Txt>
          <Txt variant="title">{money(poolTotal(pool), currency)}</Txt>
        </View>
      ) : null}
      <HolderFields pool={pool} people={people} errors={errors} onChange={change} />
    </View>
  );
}
