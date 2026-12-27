import type { Currency } from '@splitrek/core';
import { router, Stack } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import type { TextInputInstance } from 'react-native';

import { Button, Card, Field, Screen } from '@/components/ui';
import { currencyCodeError, deviceCurrency } from '@/features/trip/currencies';
import { CurrencyInput } from '@/features/trip/CurrencyInput';
import { ErrorText } from '@/features/trip/ErrorText';
import { nameError } from '@/features/trip/names';
import { PeopleInput } from '@/features/trip/PeopleInput';
import type { PersonDraft } from '@/features/trip/PeopleInput';
import { useAction } from '@/features/trip/useAction';
import { commit, newId } from '@/store/tripStore';
import { space } from '@/theme';

export default function NewTripScreen() {
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState(deviceCurrency);
  const [chosenSettlement, setChosenSettlement] = useState<Currency | null>(null);
  const settlementCurrency = chosenSettlement ?? currency;
  const [people, setPeople] = useState<PersonDraft[]>(() => [
    { id: newId(), name: '' },
    { id: newId(), name: '' },
  ]);
  const [showErrors, setShowErrors] = useState(false);
  const firstPerson = useRef<TextInputInstance>(null);
  const { busy, error, run } = useAction();

  const errors = {
    name: name.trim() ? undefined : 'Enter a trip name',
    currency: currencyCodeError(currency),
    settlementCurrency: chosenSettlement === null ? undefined : currencyCodeError(chosenSettlement),
  };
  const named = people.filter((person) => person.name.trim());
  // The keyboard's "next" key leaves an empty row at the end, which should not block saving.
  const checked = named.length >= 2 ? named : people;
  const personErrors = Object.fromEntries(
    checked.map((person, index) => [person.id, nameError(person.name, checked.slice(0, index).map((other) => other.name))]),
  );
  const hasErrors = [...Object.values(errors), ...Object.values(personErrors)].some(Boolean);

  const create = () => {
    setShowErrors(true);
    if (hasErrors) return;
    void run(async () => {
      const tripId = newId();
      await commit([
        {
          entity: 'trip',
          data: { id: tripId, name: name.trim(), currency, settlementCurrency, manualRates: {}, marketRates: {} },
        },
        ...named.map((person) => ({
          entity: 'person' as const,
          id: person.id,
          tripId,
          data: { id: person.id, tripId, name: person.name.trim() },
        })),
      ]);
      router.replace({ pathname: '/trip/[tripId]', params: { tripId } });
    });
  };

  return (
    <Screen
      footer={
        <View style={{ gap: space.sm }}>
          <ErrorText message={error || (showErrors && hasErrors ? 'Some fields above still need fixing.' : undefined)} />
          <Button label="Create trip" busy={busy} onPress={create} />
        </View>
      }>
      <Stack.Screen options={{ title: 'New trip' }} />
      <Field
        label="Trip name"
        placeholder="For example, Beach weekend"
        value={name}
        onChangeText={setName}
        maxLength={60}
        autoFocus
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => firstPerson.current?.focus()}
        error={showErrors ? errors.name : undefined}
      />
      <PeopleInput people={people} onChange={setPeople} errors={showErrors ? personErrors : {}} firstRef={firstPerson} />
      <Card>
        <CurrencyInput
          label="Trip currency"
          hint="What you mostly pay in. It is fixed after the first entry."
          value={currency}
          onChange={setCurrency}
          error={showErrors ? errors.currency : undefined}
        />
        <CurrencyInput
          label="Settlement currency"
          hint="What you pay each other back in."
          value={settlementCurrency}
          onChange={setChosenSettlement}
          error={showErrors ? errors.settlementCurrency : undefined}
        />
      </Card>
    </Screen>
  );
}
