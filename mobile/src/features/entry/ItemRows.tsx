import type { Person } from '@splitrek/core';
import { View } from 'react-native';

import { Field } from '@/components/ui';
import { space, useTheme } from '@/theme';

import { errorKey, newItem } from './draft';
import type { DraftErrors, ItemDraft } from './draft';
import { PeopleToggle } from './PersonChips';
import { TextButton } from './TextButton';

interface ItemRowsProps {
  items: ItemDraft[];
  people: Person[];
  errors: DraftErrors;
  onChange: (items: ItemDraft[]) => void;
}

export function ItemRows({ items, people, errors, onChange }: ItemRowsProps) {
  const theme = useTheme();
  const change = (key: string, patch: Partial<ItemDraft>) =>
    onChange(items.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  return (
    <>
      {items.map((item, index) => {
        const number = index + 1;
        return (
          <View
            key={item.key}
            style={{ gap: space.md, paddingBottom: space.md, borderBottomWidth: 1, borderBottomColor: theme.border }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
              <View style={{ flex: 3 }}>
                <Field label={`Item ${number}`} value={item.label} onChangeText={(label) => change(item.key, { label })} />
              </View>
              <View style={{ flex: 2 }}>
                <Field
                  label={`Item ${number} amount`}
                  placeholder="0"
                  value={item.amount}
                  onChangeText={(amount) => change(item.key, { amount })}
                  inputMode="decimal"
                  error={errors[errorKey.amount(item.key)]}
                />
              </View>
            </View>
            <PeopleToggle
              label={`Item ${number} is for`}
              people={people}
              value={item.people}
              onChange={(ids) => change(item.key, { people: ids })}
              error={errors[errorKey.itemPeople(item.key)]}
            />
            {items.length > 1 ? (
              <TextButton
                label="Remove item"
                accessibilityLabel={`Remove item ${number}`}
                tone="negative"
                onPress={() => onChange(items.filter((other) => other.key !== item.key))}
              />
            ) : null}
          </View>
        );
      })}
      <TextButton label="Add item" onPress={() => onChange([...items, newItem()])} />
    </>
  );
}
