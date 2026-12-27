import type { Id, Person } from '@splitrek/core';
import { View } from 'react-native';

import { Chip, Row, Txt } from '@/components/ui';
import { space } from '@/theme';

import { ErrorText } from './ErrorText';

interface PersonPickerProps {
  label: string;
  people: Person[];
  value: Id;
  onChange: (personId: Id) => void;
  error?: string;
}

export function PersonPicker({ label, people, value, onChange, error }: PersonPickerProps) {
  return (
    <View accessibilityLabel={label} style={{ gap: space.sm }}>
      <Txt variant="small" color="muted">
        {label}
      </Txt>
      <Row wrap>
        {people.map((person) => (
          <Chip
            key={person.id}
            label={person.name}
            selected={person.id === value}
            onPress={() => onChange(person.id)}
          />
        ))}
      </Row>
      <ErrorText message={error} />
    </View>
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
    <View accessibilityLabel={label} style={{ gap: space.sm }}>
      <Txt variant="small" color="muted">
        {label}
      </Txt>
      <Row wrap>
        <Chip
          label="Everyone"
          selected={isEveryone}
          onPress={() => onChange(isEveryone ? [] : people.map((person) => person.id))}
        />
        {people.map((person) => (
          <Chip
            key={person.id}
            label={person.name}
            selected={value.includes(person.id)}
            onPress={() => toggle(person.id)}
          />
        ))}
      </Row>
      <ErrorText message={error} />
    </View>
  );
}
