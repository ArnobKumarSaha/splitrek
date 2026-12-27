import type { Entry, EntryFilter, Person } from '@splitrek/core';

import { Chip, Row } from '@/components/ui';
import { shortDate } from '@/features/entry/dates';
import { Group } from '@/features/entry/Group';
import { PersonChip } from '@/features/entry/PersonChip';
import { Section } from '@/features/entry/Section';
import { kindLabels } from '@/features/trip/entryText';
import { categoryIcons, kindIcons } from '@/lib/icons';

import { DateRange } from './DateRange';

interface FiltersProps {
  people: Person[];
  /** All entries of the trip, in date order. */
  entries: Entry[];
  filter: EntryFilter;
  onChange: (filter: EntryFilter) => void;
}

const toggled = <T,>(values: T[] = [], value: T) =>
  values.includes(value) ? values.filter((other) => other !== value) : [...values, value];

function summary({ people = [], categories = [], kinds = [], from, to }: EntryFilter, everyone: Person[]): string {
  const parts = [
    ...everyone.filter((person) => people.includes(person.id)).map((person) => person.name),
    ...categories,
    ...kinds.map((kind) => kindLabels[kind]),
    ...(from ? [`from ${shortDate(from)}`] : []),
    ...(to ? [`to ${shortDate(to)}`] : []),
  ];
  return parts.join(', ') || 'Person, category, type or dates';
}

export function Filters({ people, entries, filter, onChange }: FiltersProps) {
  const categories = [...new Set(entries.flatMap((entry) => entry.category || []))].sort();
  const kinds = [...new Set(entries.map((entry) => entry.kind))];
  const first = entries[0]?.date;
  const last = entries.at(-1)?.date;
  return (
    <Section title="Filters" icon="options" summary={summary(filter, people)}>
      <Group label="People">
        <Row wrap>
          {people.map((person) => (
            <PersonChip
              key={person.id}
              person={person}
              isSelected={filter.people?.includes(person.id) ?? false}
              onPress={() => onChange({ ...filter, people: toggled(filter.people, person.id) })}
            />
          ))}
        </Row>
      </Group>
      {categories.length > 0 ? (
        <Group label="Category">
          <Row wrap>
            {categories.map((category) => (
              <Chip
                key={category}
                label={category}
                icon={categoryIcons[category] ?? 'pricetag'}
                selected={filter.categories?.includes(category) ?? false}
                onPress={() => onChange({ ...filter, categories: toggled(filter.categories, category) })}
              />
            ))}
          </Row>
        </Group>
      ) : null}
      {kinds.length > 1 ? (
        <Group label="Type">
          <Row wrap>
            {kinds.map((kind) => (
              <Chip
                key={kind}
                label={kindLabels[kind]}
                icon={kindIcons[kind]}
                selected={filter.kinds?.includes(kind) ?? false}
                onPress={() => onChange({ ...filter, kinds: toggled(filter.kinds, kind) })}
              />
            ))}
          </Row>
        </Group>
      ) : null}
      {first && last ? (
        <DateRange
          from={filter.from}
          to={filter.to}
          first={first}
          last={last}
          onChange={({ from, to }) => onChange({ ...filter, from, to })}
        />
      ) : null}
    </Section>
  );
}
