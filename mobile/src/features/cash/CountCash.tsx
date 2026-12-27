import { computeGroupCash, currencyDecimals } from '@splitrek/core';
import type { Currency, Entry, Id, Minor, Person, Trip } from '@splitrek/core';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Chip, Icon, Row, Screen, Txt } from '@/components/ui';
import { localToday } from '@/features/entry/dates';
import { draftToEntry, errorSummary, newDraft, readAmount } from '@/features/entry/draft';
import type { Draft } from '@/features/entry/draft';
import { amountText } from '@/features/entry/draftFields';
import { previewShares } from '@/features/entry/draftMath';
import { ErrorText } from '@/features/entry/ErrorText';
import { Group } from '@/features/entry/Group';
import { HeroAmount } from '@/features/entry/HeroAmount';
import { PersonPicker } from '@/features/entry/PeoplePickers';
import { Section } from '@/features/entry/Section';
import { SplitFields } from '@/features/entry/SplitFields';
import { splitSummary } from '@/features/entry/splitSummary';
import { useSubmit } from '@/features/entry/useSubmit';
import { money } from '@/features/trip/entryText';
import { newId, saveEntry } from '@/store/tripStore';
import { space } from '@/theme';

import { heldAmount } from './cash';
import { openNewEntry } from './links';

interface CountCashProps {
  trip: Trip;
  people: Person[];
  entries: Entry[];
  onDone: () => void;
}

export function CountCash({ trip, people, entries, onDone }: CountCashProps) {
  const { holdings, movements } = computeGroupCash(people, entries);
  const holders = people.filter((person) => movements.some((movement) => movement.personId === person.id));
  const [current, ...others] = [...new Set(holdings.map((holding) => holding.personId))];
  const [personId, setPersonId] = useState<Id>(current && others.length === 0 ? current : '');
  const [chosenCurrency, setCurrency] = useState<Currency>('');
  const [counted, setCounted] = useState('');
  const [splitDraft, setSplitDraft] = useState(() => newDraft('expense', trip, people, [], localToday()));
  const [identity] = useState(() => ({ id: newId(), tripId: trip.id, createdAt: Date.now() }));
  const [showErrors, setShowErrors] = useState(false);
  const { submit, isBusy, failure } = useSubmit(onDone);

  const person = holders.find((holder) => holder.id === personId);
  const currencies = [
    ...new Set([...holdings, ...movements].filter((line) => line.personId === personId).map((line) => line.currency)),
  ];
  const currency = currencies.includes(chosenCurrency) ? chosenCurrency : (currencies[0] ?? trip.currency);
  const expected = heldAmount(holdings, personId, currency);
  const inHand = readAmount(counted, currency);
  const gap = person && inHand !== null ? expected - inHand : 0;

  const draft: Draft = {
    ...splitDraft,
    title: 'Unlogged spending',
    payments: splitDraft.payments.map((payment) => ({
      ...payment, personId, currency, amount: amountText(Math.max(gap, 0), currency), isGroupCash: true, isSourceChosen: true,
    })),
  };
  const result = draftToEntry(draft, trip, people, identity);
  const errors = showErrors ? result.errors : {};
  const preview = previewShares(draft, trip, people, entries, identity);

  const save = () => {
    const { entry } = result;
    if (entry) void submit('Could not save', () => saveEntry(entry));
    else setShowErrors(true);
  };

  const footer =
    gap > 0 ? (
      <View style={{ gap: space.sm }}>
        <ErrorText message={failure || errorSummary(errors)} />
        <Button label="Save as unlogged spending" icon="checkmark" busy={isBusy} onPress={save} />
      </View>
    ) : undefined;

  return (
    <Screen footer={footer}>
      <PersonPicker label="Whose cash are you counting?" people={holders} value={personId} onChange={setPersonId} />
      {person && currencies.length > 1 ? (
        <Group label="Currency">
          <Row wrap>
            {currencies.map((option) => (
              <Chip
                key={option}
                label={option}
                icon={option === currency ? 'checkmark-circle' : 'cash'}
                selected={option === currency}
                onPress={() => setCurrency(option)}
              />
            ))}
          </Row>
        </Group>
      ) : null}
      {person ? (
        <>
          <HeroAmount
            key={`${personId}-${currency}`}
            label="Cash in hand"
            value={counted}
            onChange={setCounted}
            whole={currencyDecimals(currency) === 0}
            autoFocus
            error={counted.trim() !== '' && inHand === null ? 'Enter the amount as a number, such as 1250' : undefined}
            currencyButton={
              <Txt bold color="primary">
                {currency}
              </Txt>
            }
          />
          <Txt color="muted">{`By the entries, ${person.name} should have ${money(expected, currency)}.`}</Txt>
        </>
      ) : null}
      {person && inHand !== null ? <Result person={person} gap={gap} currency={currency} /> : null}
      {gap > 0 ? (
        <Section
          title="Who shares it?"
          icon="pie-chart"
          summary={splitSummary(draft, people, preview)}
          hasError={Object.keys(errors).length > 0}>
          <SplitFields
            draft={draft}
            people={people}
            preview={preview}
            errors={errors}
            onChange={(patch) => setSplitDraft((latest) => ({ ...latest, ...patch }))}
          />
        </Section>
      ) : null}
    </Screen>
  );
}

function Result({ person: { id: personId, name, tripId }, gap, currency }: { person: Person; gap: Minor; currency: Currency }) {
  if (gap === 0) {
    return (
      <Card>
        <Row>
          <Icon name="checkmark-circle" color="positive" />
          <Txt bold>It matches. Nothing to do.</Txt>
        </Row>
      </Card>
    );
  }
  if (gap > 0) {
    return (
      <Card>
        <Txt variant="heading">{`${money(gap, currency)} less than expected`}</Txt>
        <Txt color="muted">
          {`Some spending was probably not logged. You can save the gap as an expense that ${name} paid from group cash.`}
        </Txt>
      </Card>
    );
  }
  return (
    <Card>
      <Txt variant="heading">{`${money(-gap, currency)} more than expected`}</Txt>
      <Txt color="muted">
        {`A collection, a refund or a handover to ${name} was probably not logged. Add what is missing:`}
      </Txt>
      <Button kind="secondary" icon="wallet" label="Collect cash" onPress={() => openNewEntry(tripId, { kind: 'pool' })} />
      <Button kind="secondary" icon="return-down-back" label="Add refund" onPress={() => openNewEntry(tripId, { kind: 'refund' })} />
      <Button
        kind="secondary"
        icon="hand-right"
        label="Hand over"
        onPress={() => openNewEntry(tripId, { handover: '1', to: personId })}
      />
    </Card>
  );
}
