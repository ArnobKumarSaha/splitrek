import type { Person } from '@splitrek/core';
import { View } from 'react-native';

import { Field, Row, Txt } from '@/components/ui';
import { space } from '@/theme';

import { currenciesOf, errorKey, withSplitMode } from './draft';
import type { Draft, DraftErrors, SplitMode } from './draft';
import { money, splitBalance } from './draftMath';
import type { SharePreview } from './draftMath';
import { ErrorText } from './ErrorText';
import { ItemRows } from './ItemRows';
import { PeopleToggle } from './PersonChips';
import { Segmented } from './Segmented';

const modes: { value: SplitMode; label: string }[] = [
  { value: 'equal', label: 'Equal' },
  { value: 'exact', label: 'Exact' },
  { value: 'weights', label: 'Shares' },
  { value: 'items', label: 'Items' },
];

interface SplitFieldsProps {
  draft: Draft;
  people: Person[];
  preview: SharePreview | null;
  errors: DraftErrors;
  onChange: (patch: Partial<Draft>) => void;
}

export function SplitFields({ draft, people, preview, errors, onChange }: SplitFieldsProps) {
  const needsOneCurrency = draft.splitMode === 'exact' || draft.splitMode === 'items';
  const currencies = currenciesOf(draft.payments);
  return (
    <>
      <Segmented
        label="Split mode"
        options={modes}
        value={draft.splitMode}
        onChange={(mode) => onChange(withSplitMode(draft, mode))}
      />
      {needsOneCurrency && currencies.length > 1 ? (
        <Txt variant="small" color="negative">
          {`Exact amounts and items work in one currency, but the payers used ${currencies.join(' and ')}. Use one currency, or split equally or by shares.`}
        </Txt>
      ) : null}
      <ModeFields draft={draft} people={people} preview={preview} errors={errors} onChange={onChange} />
      {needsOneCurrency ? <Balance draft={draft} /> : null}
      <ErrorText message={errors.split} />
      {draft.splitMode === 'equal' || draft.splitMode === 'items' ? (
        <PreviewList people={people} preview={preview} />
      ) : null}
    </>
  );
}

function ModeFields({ draft, people, preview, errors, onChange }: SplitFieldsProps) {
  switch (draft.splitMode) {
    case 'equal':
      return (
        <PeopleToggle
          label="Shared by"
          people={people}
          value={draft.equalPeople}
          onChange={(equalPeople) => onChange({ equalPeople })}
        />
      );
    case 'exact':
      return (
        <PersonInputs
          hint={`How much each person owes, in ${draft.payments[0]?.currency}. Leave empty for nothing.`}
          people={people}
          values={draft.exact}
          inputMode="decimal"
          toKey={errorKey.exact}
          errors={errors}
          onChange={(exact) => onChange({ exact })}
        />
      );
    case 'weights':
      return (
        <PersonInputs
          hint="Whole numbers. 2 pays twice as much as 1. For percentages, enter numbers such as 50, 30 and 20."
          people={people}
          values={draft.weights}
          inputMode="numeric"
          toKey={errorKey.weight}
          errors={errors}
          preview={preview}
          onChange={(weights) => onChange({ weights })}
        />
      );
    case 'items':
      return <ItemRows items={draft.items} people={people} errors={errors} onChange={(items) => onChange({ items })} />;
  }
}

interface PersonInputsProps {
  hint: string;
  people: Person[];
  values: Record<string, string>;
  inputMode: 'decimal' | 'numeric';
  toKey: (personId: string) => string;
  errors: DraftErrors;
  preview?: SharePreview | null;
  onChange: (values: Record<string, string>) => void;
}

function PersonInputs({ hint, people, values, inputMode, toKey, errors, preview, onChange }: PersonInputsProps) {
  return (
    <View style={{ gap: space.md }}>
      <Txt variant="small" color="muted">
        {hint}
      </Txt>
      {people.map((person) => {
        const share = preview?.amounts[person.id];
        return (
          <Row key={person.id}>
            <Field
              label={person.name}
              accessibilityLabel={`${person.name}, ${inputMode === 'numeric' ? 'shares' : 'amount'}`}
              placeholder="0"
              value={values[person.id] ?? ''}
              onChangeText={(text) => onChange({ ...values, [person.id]: text })}
              inputMode={inputMode}
              error={errors[toKey(person.id)]}
            />
            {preview !== undefined ? (
              <View style={{ width: 130, paddingTop: space.lg }}>
                <Txt align="right" color={share ? 'text' : 'muted'}>
                  {preview ? money(share ?? 0, preview.currency) : '-'}
                </Txt>
              </View>
            ) : null}
          </Row>
        );
      })}
    </View>
  );
}

function Balance({ draft }: { draft: Draft }) {
  const balance = splitBalance(draft);
  if (!balance) return null;
  const { left, currency } = balance;
  return (
    <View accessibilityLiveRegion="polite">
      <Txt bold color={left === 0 ? 'positive' : 'negative'}>
        {left === 0
          ? 'Everything is assigned'
          : left > 0
            ? `Left to assign: ${money(left, currency)}`
            : `Over the total by ${money(-left, currency)}`}
      </Txt>
    </View>
  );
}

function PreviewList({ people, preview }: { people: Person[]; preview: SharePreview | null }) {
  if (!preview) return null;
  return (
    <View accessibilityLabel="Per person" style={{ gap: space.xs }}>
      <Txt variant="small" color="muted">
        Per person
      </Txt>
      {people
        .filter((person) => preview.amounts[person.id] !== undefined)
        .map((person) => (
          <View key={person.id} style={{ flexDirection: 'row', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <Txt lines={1}>{person.name}</Txt>
            </View>
            <Txt>{money(preview.amounts[person.id] ?? 0, preview.currency)}</Txt>
          </View>
        ))}
    </View>
  );
}
