import type { Id } from '@splitrek/core';
import { useRef, useState } from 'react';
import type { Ref } from 'react';
import { View } from 'react-native';
import type { TextInputInstance } from 'react-native';

import { Avatar, Button, Field, Icon, IconButton, Txt } from '@/components/ui';
import { newId } from '@/store/tripStore';
import { space, useTheme } from '@/theme';

export interface PersonDraft {
  id: Id;
  name: string;
}

interface PeopleInputProps {
  people: PersonDraft[];
  onChange: (people: PersonDraft[]) => void;
  errors: Record<Id, string | undefined>;
  firstRef: Ref<TextInputInstance>;
}

export function PeopleInput({ people, onChange, errors, firstRef }: PeopleInputProps) {
  const inputs = useRef(new Map<Id, TextInputInstance>());
  const [addedId, setAddedId] = useState<Id>();

  const add = () => {
    const id = newId();
    setAddedId(id);
    onChange([...people, { id, name: '' }]);
  };
  const goToNext = (index: number) => {
    const next = people[index + 1];
    if (next) inputs.current.get(next.id)?.focus();
    else if (people[index]?.name.trim()) add();
  };
  const track = (id: Id, index: number) => (input: TextInputInstance | null) => {
    if (input) inputs.current.set(id, input);
    else inputs.current.delete(id);
    if (index !== 0) return;
    if (typeof firstRef === 'function') firstRef(input);
    else if (firstRef) firstRef.current = input;
  };

  return (
    <View style={{ gap: space.md }}>
      <View style={{ gap: 2 }}>
        <Txt variant="heading">Who is coming?</Txt>
        <Txt variant="small" color="muted">
          Include yourself. You can add more people later.
        </Txt>
      </View>
      {people.map((person, index) => {
        const isLastEmpty = index === people.length - 1 && !person.name.trim();
        return (
          <View key={person.id} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
            <View style={{ paddingTop: 28 }}>
              {person.name.trim() ? <Avatar id={person.id} name={person.name} /> : <EmptyAvatar />}
            </View>
            <Field
              ref={track(person.id, index)}
              label={`Person ${index + 1}`}
              placeholder="Name"
              value={person.name}
              onChangeText={(name) =>
                onChange(people.map((other) => (other.id === person.id ? { ...other, name } : other)))
              }
              autoFocus={person.id === addedId}
              returnKeyType={isLastEmpty ? 'done' : 'next'}
              submitBehavior={isLastEmpty ? 'blurAndSubmit' : 'submit'}
              onSubmitEditing={() => goToNext(index)}
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={40}
              error={errors[person.id]}
            />
            <View style={{ paddingTop: 22 }}>
              <IconButton
                icon="close"
                color="muted"
                label={`Remove person ${index + 1}`}
                disabled={people.length <= 2}
                onPress={() => onChange(people.filter((other) => other.id !== person.id))}
              />
            </View>
          </View>
        );
      })}
      <Button kind="secondary" icon="person-add" label="Add person" onPress={add} />
    </View>
  );
}

function EmptyAvatar() {
  const theme = useTheme();
  return (
    <View
      style={{
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: theme.raised,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon name="person" size={16} color="muted" />
    </View>
  );
}
