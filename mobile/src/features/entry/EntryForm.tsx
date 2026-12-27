import { computeGroupCash, entryPeople, resolveRates } from '@splitrek/core';
import type { Entry, Holding, Id, Person, Trip } from '@splitrek/core';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Field, Screen, Txt } from '@/components/ui';
import { isCashInUse } from '@/features/cash/cash';
import { newId, removeEntry, saveEntries, versionOf } from '@/store/tripStore';
import { space } from '@/theme';

import { CategoryPicker } from './CategoryPicker';
import { DateField } from './DateField';
import { isValidDate, localToday } from './dates';
import { DeleteEntry } from './DeleteEntry';
import { DetailsFields } from './DetailsFields';
import { draftCashView, draftToEntry, entryToDraft, errorSummary, newDraft, withDefaults } from './draft';
import type { Draft, EntryKind } from './draft';
import { missingRates, suggestCurrencies } from './draftMath';
import { ErrorText } from './ErrorText';
import { ExchangeFields } from './ExchangeFields';
import { draftText, kindOptions } from './kinds';
import { MainAmount } from './MainAmount';
import { MissingRates } from './MissingRates';
import { OptionGrid } from './OptionGrid';
import type { CashFor } from './PaymentRows';
import { feeExpenses, latestHolders } from './poolDraft';
import { PoolFields } from './PoolFields';
import { quickDraft, readQuickEntry } from './quickEntry';
import { QuickEntryIssues } from './QuickEntryIssues';
import { Section } from './Section';
import { SpendingFields } from './SpendingFields';
import { TransferFields } from './TransferFields';
import { useSubmit } from './useSubmit';

interface EntryFormProps {
  trip: Trip;
  people: Person[];
  entries: Entry[];
  original?: Entry;
  initialKind: EntryKind;
  start?: EntryStart;
  onDone: () => void;
}

function withRemovedPeople(people: Person[], original: Entry | undefined): Person[] {
  if (!original) return people;
  const known = new Set(people.map((person) => person.id));
  const removed = [...new Set(entryPeople(original))].filter((id) => !known.has(id));
  return [...people, ...removed.map((id) => ({ id, tripId: original.tripId, name: 'Removed person' }))];
}

/** What a link to a new entry already knows. */
export interface EntryStart {
  isHandover?: boolean;
  to?: Id;
  date?: string;
  /** A short note such as "Breakfast Ana 650". */
  quick?: string;
}

function startDraft(draft: Draft, { isHandover, to, date }: EntryStart, holdings: Holding[]): Draft {
  const givers = holdings.filter((holding) => holding.amount > 0 && holding.personId !== to);
  const [giver, ...others] = givers;
  const [payment] = draft.payments;
  const isOnlyGiver = isHandover && giver && others.length === 0;
  return {
    ...draft,
    date: date && isValidDate(date) ? date : draft.date,
    to: to ?? draft.to,
    ...(isHandover && { fromGroupCash: true, toGroupCash: true }),
    ...(isOnlyGiver && payment && { payments: [{ ...payment, personId: giver.personId, currency: giver.currency }] }),
  };
}

export function EntryForm({ trip, people, entries, original, initialKind, start = {}, onDone }: EntryFormProps) {
  const [identity] = useState(() => original ?? { id: newId(), tripId: trip.id, createdAt: Date.now() });
  const [seen] = useState(() => versionOf(trip.id, identity.id));
  const suggestions = suggestCurrencies(trip, entries);
  const otherEntries = entries.filter((entry) => entry.id !== identity.id);
  const { holdings } = computeGroupCash(people, otherEntries);
  const [quick] = useState(() =>
    start.quick && !original ? readQuickEntry(start.quick, trip, people, suggestions) : undefined,
  );
  const [ownDraft, setDraft] = useState(() => {
    if (original) return entryToDraft(original, trip, people);
    const empty = newDraft(initialKind, trip, people, suggestions, localToday());
    return quick ? quickDraft(empty, quick) : startDraft(empty, start, holdings);
  });
  const draft = withDefaults(ownDraft, holdings, latestHolders(otherEntries, people));
  const [showErrors, setShowErrors] = useState(false);
  const { submit, isBusy, failure } = useSubmit(onDone);

  const change = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));
  const result = draftToEntry(draft, trip, people, identity, original);
  const errors = showErrors ? result.errors : {};
  const hasErrors = Object.keys(errors).length > 0;

  const choices = withRemovedPeople(people, original);
  const knownRates = resolveRates(trip, people, otherEntries);
  const usedCategories = [...entries.map((entry) => entry.category ?? ''), draft.category].filter(Boolean);
  const isSpending = draft.kind === 'expense' || draft.kind === 'refund';
  const cashFor: CashFor | undefined =
    isCashInUse(entries) || start.isHandover
      ? (personId, currency) => draftCashView(draft, holdings, personId, currency)
      : undefined;
  const text = draftText(draft);
  const detailsSummary =
    [isSpending ? '' : draft.category, draft.note.trim(), draft.needsInfo ? 'Needs info' : '']
      .filter(Boolean)
      .join(', ') || (isSpending ? 'Add a note, or mark it as unclear' : 'Add a note or category, or mark it as unclear');

  const save = () => {
    const { entry } = result;
    if (!entry) {
      setShowErrors(true);
      return;
    }
    const fees = entry.kind === 'pool' && !original ? feeExpenses(draft.pool, entry, people, newId) : [];
    void submit('Could not save', () => saveEntries([entry, ...fees], { [entry.id]: seen }));
  };

  const footer = (
    <View style={{ gap: space.sm }}>
      <ErrorText message={failure || (hasErrors ? errorSummary(errors) : '')} />
      <Button label={`Save ${text.noun}`} icon="checkmark" onPress={save} busy={isBusy} />
    </View>
  );

  return (
    <Screen footer={footer}>
      <Stack.Screen options={{ title: original ? `Edit ${text.noun}` : text.newTitle }} />
      {original ? null : (
        <View style={{ gap: space.sm }}>
          {initialKind === 'pool' || start.isHandover ? null : (
            <OptionGrid
              label="Entry type"
              options={kindOptions}
              value={draft.kind}
              columns={4}
              onChange={(kind) => {
                change({ kind });
                setShowErrors(false);
              }}
            />
          )}
          <Txt variant="small" color="muted" align="center">
            {text.meaning}
          </Txt>
        </View>
      )}
      {quick ? <QuickEntryIssues issues={quick.issues} /> : null}
      {draft.kind === 'exchange' ? (
        <ExchangeFields
          draft={draft}
          people={choices}
          suggestions={suggestions}
          errors={errors}
          autoFocus={!original}
          cashFor={cashFor}
          onChange={change}
        />
      ) : null}
      {draft.kind === 'pool' ? (
        <PoolFields
          pool={draft.pool}
          people={choices}
          suggestions={suggestions}
          errors={errors}
          isNew={!original}
          onChange={(pool) => change({ pool })}
        />
      ) : null}
      {isSpending || draft.kind === 'transfer' ? (
        <MainAmount
          draft={draft}
          trip={trip}
          original={original}
          suggestions={suggestions}
          errors={errors}
          onChange={change}
        />
      ) : null}
      <Field
        label={text.titleLabel}
        placeholder={text.titleHint}
        value={draft.title}
        onChangeText={(title) => change({ title })}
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
          cashFor={cashFor}
          onChange={change}
        />
      ) : null}
      {draft.kind === 'transfer' ? (
        <TransferFields draft={draft} people={choices} errors={errors} cashFor={cashFor} onChange={change} />
      ) : null}
      <MissingRates missing={missingRates(draft, trip, knownRates, original)} tripCurrency={trip.currency} />
      {isSpending ? (
        <CategoryPicker
          value={draft.category}
          usedCategories={usedCategories}
          onChange={(category) => change({ category })}
        />
      ) : null}
      <DateField value={draft.date} onChange={(date) => change({ date })} error={errors.date} />
      <Section title="More details" icon="document-text" summary={detailsSummary} startOpen={draft.needsInfo}>
        <DetailsFields draft={draft} usedCategories={isSpending ? undefined : usedCategories} onChange={change} />
      </Section>
      {original ? (
        <DeleteEntry
          noun={text.noun}
          disabled={isBusy}
          onDelete={() => void submit('Could not delete', () => removeEntry(original, seen))}
        />
      ) : null}
    </Screen>
  );
}
