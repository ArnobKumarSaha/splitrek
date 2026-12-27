import type { Person } from '@splitrek/core';
import { View } from 'react-native';

import { Avatar, NumberField, Txt } from '@/components/ui';
import { space } from '@/theme';

import type { DraftErrors } from './draft';
import { money } from './draftMath';
import type { SharePreview } from './draftMath';

interface PersonInputsProps {
  people: Person[];
  values: Record<string, string>;
  /** What the number means, read out after the person's name. */
  unit: string;
  whole: boolean;
  toKey: (personId: string) => string;
  errors: DraftErrors;
  preview?: SharePreview | null;
  onChange: (values: Record<string, string>) => void;
}

const besideInput = { height: 48, marginTop: 20, justifyContent: 'center' } as const;

export function PersonInputs({ people, values, unit, whole, toKey, errors, preview, onChange }: PersonInputsProps) {
  return people.map((person) => {
    const share = preview?.amounts[person.id];
    return (
      <View key={person.id} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
        <View style={besideInput}>
          <Avatar id={person.id} name={person.name} size={36} />
        </View>
        <NumberField
          label={person.name}
          accessibilityLabel={`${person.name}, ${unit}`}
          value={values[person.id] ?? ''}
          onChangeText={(text) => onChange({ ...values, [person.id]: text })}
          whole={whole}
          error={errors[toKey(person.id)]}
        />
        {preview !== undefined ? (
          <View style={[besideInput, { width: 120 }]}>
            <Txt align="right" color={share ? 'text' : 'muted'}>
              {preview ? money(share ?? 0, preview.currency) : '-'}
            </Txt>
          </View>
        ) : null}
      </View>
    );
  });
}
