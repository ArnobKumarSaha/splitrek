import { entryPeople } from '@splitrek/core';
import type { Entry, Id, Person } from '@splitrek/core';
import { useState } from 'react';

import { Button, Field } from '@/components/ui';
import { newId, savePerson } from '@/store/tripStore';

import { count } from './entryText';
import { ErrorText } from './ErrorText';
import { nameError } from './names';
import { PersonSetting } from './PersonSetting';
import { SettingsSection } from './SettingsSection';
import { useAction } from './useAction';

function removalBlock(person: Person, people: Person[], entries: Entry[]): string | undefined {
  const used = entries.filter((entry) => entryPeople(entry).includes(person.id)).length;
  if (used > 0) {
    return `${person.name} is part of ${count(used, 'entry', 'entries')}, so removing them would break the balances. Change or delete those entries first.`;
  }
  return people.length <= 2 ? 'A trip needs at least 2 people. Add someone else first.' : undefined;
}

export function PeopleSetting({ tripId, people, entries }: { tripId: Id; people: Person[]; entries: Entry[] }) {
  const [name, setName] = useState('');
  const { busy, error, run } = useAction();
  const names = people.map((person) => person.name);
  const invalid = name ? nameError(name, names) : undefined;
  const add = () =>
    run(async () => {
      await savePerson({ id: newId(), tripId, name: name.trim() });
      setName('');
    });
  return (
    <SettingsSection icon="people-outline" title="People">
      {people.map((person) => (
        <PersonSetting
          key={person.id}
          person={person}
          otherNames={people.filter((other) => other.id !== person.id).map((other) => other.name)}
          removalBlock={removalBlock(person, people, entries)}
        />
      ))}
      <Field
        label="Add a person"
        placeholder="Name"
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
        autoCorrect={false}
        maxLength={40}
        returnKeyType="done"
        submitBehavior="submit"
        onSubmitEditing={() => {
          if (name && !invalid && !busy) void add();
        }}
        error={invalid}
      />
      {name ? <Button icon="person-add" label="Add person" disabled={Boolean(invalid)} busy={busy} onPress={add} /> : null}
      <ErrorText message={error} />
    </SettingsSection>
  );
}
