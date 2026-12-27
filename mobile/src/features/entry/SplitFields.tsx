import { currencyDecimals } from '@splitrek/core';
import type { Person } from '@splitrek/core';
import { View } from 'react-native';

import { Avatar, Icon, Txt } from '@/components/ui';
import type { IconName } from '@/lib/icons';
import { space } from '@/theme';

import { currenciesOf, errorKey, withSplitMode } from './draft';
import type { Draft, DraftErrors, SplitMode } from './draft';
import { money, splitBalance } from './draftMath';
import type { SharePreview, SplitBalance } from './draftMath';
import { ErrorText } from './ErrorText';
import { ItemRows } from './ItemRows';
import { OptionGrid } from './OptionGrid';
import { PeopleToggle } from './PeoplePickers';
import { PersonInputs } from './PersonInputs';

const modes: { value: SplitMode; label: string; icon: IconName }[] = [
  { value: 'equal', label: 'Equally', icon: 'people' },
  { value: 'exact', label: 'Exact amounts', icon: 'cash' },
  { value: 'weights', label: 'Shares', icon: 'pie-chart' },
  { value: 'items', label: 'By item', icon: 'list' },
];

const modeMeanings: Record<SplitMode, string> = {
  equal: 'The same amount for everyone you choose.',
  exact: 'Type each person’s part. Leave empty for nothing.',
  weights: '2 shares count twice as much as 1. Percentages work too, such as 50, 30 and 20.',
  items: 'List what was on the bill and who each thing was for.',
};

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
  const balance = needsOneCurrency ? splitBalance(draft) : null;
  return (
    <>
      <OptionGrid
        label="Split mode"
        options={modes}
        value={draft.splitMode}
        columns={4}
        onChange={(mode) => onChange(withSplitMode(draft, mode))}
      />
      <Txt variant="small" color="muted">
        {modeMeanings[draft.splitMode]}
      </Txt>
      {needsOneCurrency && currencies.length > 1 ? (
        <ErrorText
          message={`Exact amounts and items work in one currency, but the payers used ${currencies.join(' and ')}. Use one currency, or split equally or by shares.`}
        />
      ) : null}
      <ModeFields draft={draft} people={people} preview={preview} errors={errors} onChange={onChange} />
      {balance ? <Balance {...balance} /> : null}
      {balance?.left ? null : <ErrorText message={errors.split} />}
      {draft.splitMode === 'equal' || draft.splitMode === 'items' ? (
        <PreviewList people={people} preview={preview} />
      ) : null}
    </>
  );
}

function ModeFields({ draft, people, preview, errors, onChange }: SplitFieldsProps) {
  const isWholeCurrency = currencyDecimals(draft.payments[0]?.currency ?? '') === 0;
  switch (draft.splitMode) {
    case 'equal':
      return (
        <PeopleToggle
          label="Who shares it?"
          people={people}
          value={draft.equalPeople}
          onChange={(equalPeople) => onChange({ equalPeople })}
        />
      );
    case 'exact':
      return (
        <PersonInputs
          people={people}
          values={draft.exact}
          unit="amount"
          whole={isWholeCurrency}
          toKey={errorKey.exact}
          errors={errors}
          onChange={(exact) => onChange({ exact })}
        />
      );
    case 'weights':
      return (
        <PersonInputs
          people={people}
          values={draft.weights}
          unit="shares"
          whole
          toKey={errorKey.weight}
          errors={errors}
          preview={preview}
          onChange={(weights) => onChange({ weights })}
        />
      );
    case 'items':
      return (
        <ItemRows
          items={draft.items}
          people={people}
          whole={isWholeCurrency}
          errors={errors}
          onChange={(items) => onChange({ items })}
        />
      );
  }
}

function Balance({ left, currency }: SplitBalance) {
  const color = left === 0 ? 'positive' : 'negative';
  return (
    <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <Icon name={left === 0 ? 'checkmark-circle' : 'alert-circle'} size={20} color={color} />
      <Txt bold color={color}>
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
  const sharers = people.filter((person) => preview.amounts[person.id] !== undefined);
  if (sharers.length === 0) return null;
  return (
    <View accessibilityLabel="Per person" style={{ gap: space.sm }}>
      <Txt bold>Each person&apos;s part</Txt>
      {sharers.map((person) => (
        <View key={person.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Avatar id={person.id} name={person.name} size={24} />
          <View style={{ flex: 1 }}>
            <Txt lines={1}>{person.name}</Txt>
          </View>
          <Txt>{money(preview.amounts[person.id] ?? 0, preview.currency)}</Txt>
        </View>
      ))}
    </View>
  );
}
