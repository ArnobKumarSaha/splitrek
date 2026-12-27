import { entryPeople, resolveRates } from '@splitrek/core';
import type { Entry, Person, Trip } from '@splitrek/core';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Field, Screen, Txt } from '@/components/ui';
import { newId, removeEntry, saveEntry } from '@/store/tripStore';
import { space } from '@/theme';

import { DateField } from './DateField';
import { localToday } from './dates';
import { DeleteEntry } from './DeleteEntry';
import { DetailsFields } from './DetailsFields';
import { draftToEntry, entryToDraft, newDraft } from './draft';
import type { Draft, EntryKind } from './draft';
import { missingRates, suggestCurrencies } from './draftMath';
import { ErrorText } from './ErrorText';
import { ExchangeFields } from './ExchangeFields';
import { Section } from './Section';
import { Segmented } from './Segmented';
import { SpendingFields } from './SpendingFields';
import { TransferFields } from './TransferFields';
import { useSubmit } from './useSubmit';

export const entryKinds: { value: EntryKind; label: string }[] = [
  { value: 'expense', label: 'Expense' },
  { value: 'transfer', label: 'Transfer' },
  { value: 'exchange', label: 'Exchange' },
  { value: 'refund', label: 'Refund' },
];

const titleHints: Record<EntryKind, string> = {
  expense: 'e.g. Dinner',
  refund: 'e.g. Hotel deposit',
  transfer: 'Transfer',
  exchange: 'Exchange',
};

interface EntryFormProps {
  trip: Trip;
  people: Person[];
  entries: Entry[];
  original?: Entry;
  initialKind: EntryKind;
  onDone: () => void;
}

function withRemovedPeople(people: Person[], original: Entry | undefined): Person[] {
  if (!original) return people;
  const known = new Set(people.map((person) => person.id));
  const removed = [...new Set(entryPeople(original))].filter((id) => !known.has(id));
  return [...people, ...removed.map((id) => ({ id, tripId: original.tripId, name: 'Removed person' }))];
}

export function EntryForm({ trip, people, entries, original, initialKind, onDone }: EntryFormProps) {
  const [identity] = useState(() => original ?? { id: newId(), tripId: trip.id, createdAt: Date.now() });
  const suggestions = suggestCurrencies(trip, entries);
  const [draft, setDraft] = useState(() =>
    original
      ? entryToDraft(original, trip, people)
      : newDraft(initialKind, trip, people, suggestions, localToday()),
  );
  const [showErrors, setShowErrors] = useState(false);
  const { submit, isBusy, failure } = useSubmit(onDone);

  const change = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));
  const result = draftToEntry(draft, trip, people, identity, original);
  const errors = showErrors ? result.errors : {};
  const hasErrors = Object.keys(errors).length > 0;

  const choices = withRemovedPeople(people, original);
  const otherEntries = entries.filter((entry) => entry.id !== identity.id);
  const knownRates = resolveRates(trip, people, otherEntries);
  const missing = missingRates(draft, trip, knownRates, original);
  const usedCategories = [...entries.map((entry) => entry.category ?? ''), draft.category].filter(Boolean);
  const isSpending = draft.kind === 'expense' || draft.kind === 'refund';
  const detailsSummary =
    [draft.category, draft.note.trim(), draft.needsInfo ? 'Needs info' : ''].filter(Boolean).join(', ') ||
    'Category, note, needs info';

  const save = () => {
    const { entry } = result;
    if (!entry) {
      setShowErrors(true);
      return;
    }
    void submit('Could not save', () => saveEntry(entry));
  };

  const footer = (
    <View style={{ gap: space.sm }}>
      <ErrorText message={failure || (hasErrors ? (errors.form ?? 'Fix the fields marked in red') : '')} />
      <Button label="Save" onPress={save} busy={isBusy} />
    </View>
  );

  return (
    <Screen footer={footer}>
      <Stack.Screen options={{ title: `${original ? 'Edit' : 'New'} ${draft.kind}` }} />
      {original ? null : (
        <Segmented
          label="Entry type"
          options={entryKinds}
          value={draft.kind}
          onChange={(kind) => {
            change({ kind });
            setShowErrors(false);
          }}
        />
      )}
      <Field
        label={isSpending ? 'Title' : 'Title (optional)'}
        placeholder={titleHints[draft.kind]}
        value={draft.title}
        onChangeText={(title) => change({ title })}
        autoFocus={!original && isSpending}
        error={errors.title}
      />
      {isSpending ? (
        <SpendingFields
          draft={draft}
          trip={trip}
          people={choices}
          otherEntries={otherEntries}
          identity={identity}
          suggestions={suggestions}
          knownRates={knownRates}
          errors={errors}
          onChange={change}
        />
      ) : null}
      {draft.kind === 'transfer' ? (
        <TransferFields
          draft={draft}
          trip={trip}
          original={original}
          people={choices}
          suggestions={suggestions}
          errors={errors}
          onChange={change}
        />
      ) : null}
      {draft.kind === 'exchange' ? (
        <ExchangeFields draft={draft} people={choices} suggestions={suggestions} errors={errors} onChange={change} />
      ) : null}
      {missing.length > 0 ? (
        <Card tone="warning">
          <Txt variant="small">
            {`No rate from ${missing.join(' or ')} to ${trip.currency} yet. You can save now, but this entry stays out of the balances until there is a rate.`}
          </Txt>
        </Card>
      ) : null}
      <Section
        title="Date"
        summary={draft.date === localToday() ? `Today, ${draft.date}` : draft.date}
        hasError={Boolean(errors.date)}>
        <DateField value={draft.date} onChange={(date) => change({ date })} error={errors.date} />
      </Section>
      <Section title="Details" summary={detailsSummary} startOpen={draft.needsInfo}>
        <DetailsFields draft={draft} usedCategories={usedCategories} onChange={change} />
      </Section>
      {original ? (
        <DeleteEntry
          disabled={isBusy}
          onDelete={() => void submit('Could not delete', () => removeEntry(original))}
        />
      ) : null}
    </Screen>
  );
}
