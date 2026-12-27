import type { Id, Person } from '@splitrek/core';

import { Chip, Row } from '@/components/ui';

import { Group } from './Group';
import { PersonChip } from './PersonChip';

interface PersonPickerProps {
  label: string;
  people: Person[];
  value: Id;
  onChange: (personId: Id) => void;
  error?: string;
}

export function PersonPicker({ label, people, value, onChange, error }: PersonPickerProps) {
  return (
    <Group label={label} error={error}>
      <Row wrap>
        {people.map((person) => (
          <PersonChip
            key={person.id}
            person={person}
            isSelected={person.id === value}
            onPress={() => onChange(person.id)}
          />
        ))}
      </Row>
    </Group>
  );
}

interface PeopleToggleProps {
  label: string;
  people: Person[];
  value: Id[];
  onChange: (personIds: Id[]) => void;
  error?: string;
}

export function PeopleToggle({ label, people, value, onChange, error }: PeopleToggleProps) {
  const isEveryone = people.every((person) => value.includes(person.id));
  const toggle = (personId: Id) =>
    onChange(value.includes(personId) ? value.filter((id) => id !== personId) : [...value, personId]);
  return (
    <Group label={label} error={error}>
      <Row wrap>
        <Chip
          label="Everyone"
          icon={isEveryone ? 'checkmark-circle' : 'people'}
          selected={isEveryone}
          onPress={() => onChange(isEveryone ? [] : people.map((person) => person.id))}
        />
        {people.map((person) => (
          <PersonChip
            key={person.id}
            person={person}
            isSelected={value.includes(person.id)}
            onPress={() => toggle(person.id)}
          />
        ))}
      </Row>
    </Group>
  );
}
