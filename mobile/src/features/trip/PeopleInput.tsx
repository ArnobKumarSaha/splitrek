import type { Id } from '@splitrek/core';
import { View } from 'react-native';

import { Button, Field, Txt } from '@/components/ui';
import { newId } from '@/store/tripStore';
import { space } from '@/theme';

import { ErrorText } from './ErrorText';
import { IconButton } from './IconButton';

export interface PersonDraft {
  id: Id;
  name: string;
}

interface PeopleInputProps {
  people: PersonDraft[];
  onChange: (people: PersonDraft[]) => void;
  errors: Record<Id, string | undefined>;
}

export function PeopleInput({ people, onChange, errors }: PeopleInputProps) {
  const add = () => onChange([...people, { id: newId(), name: '' }]);
  return (
    <View style={{ gap: space.md }}>
      <Txt bold>People</Txt>
      {people.map((person, index) => (
        <View key={person.id} style={{ gap: space.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <Field
              label={`Person ${index + 1}`}
              value={person.name}
              onChangeText={(name) => onChange(people.map((other) => (other.id === person.id ? { ...other, name } : other)))}
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={40}
            />
            <IconButton
              icon="close"
              label={`Remove person ${index + 1}`}
              disabled={people.length <= 2}
              onPress={() => onChange(people.filter((other) => other.id !== person.id))}
            />
          </View>
          <ErrorText message={errors[person.id]} />
        </View>
      ))}
      <Button kind="secondary" label="Add person" onPress={add} />
    </View>
  );
}
