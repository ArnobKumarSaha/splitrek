import { router, Stack } from 'expo-router';
import { useState } from 'react';

import { Button, Field, Screen } from '@/components/ui';
import { deviceCurrency, isCurrencyCode } from '@/features/trip/currencies';
import { CurrencyInput } from '@/features/trip/CurrencyInput';
import { ErrorText } from '@/features/trip/ErrorText';
import { nameError } from '@/features/trip/names';
import { PeopleInput } from '@/features/trip/PeopleInput';
import type { PersonDraft } from '@/features/trip/PeopleInput';
import { useAction } from '@/features/trip/useAction';
import { commit, newId } from '@/store/tripStore';

const codeError = (code: string) => (isCurrencyCode(code) ? undefined : 'Enter 3 letters, for example USD');

export default function NewTripScreen() {
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState(deviceCurrency);
  const [settlementCurrency, setSettlementCurrency] = useState(deviceCurrency);
  const [people, setPeople] = useState<PersonDraft[]>(() => [
    { id: newId(), name: '' },
    { id: newId(), name: '' },
  ]);
  const [showErrors, setShowErrors] = useState(false);
  const { busy, error, run } = useAction();

  const errors = {
    name: name.trim() ? undefined : 'Enter a trip name',
    currency: codeError(currency),
    settlementCurrency: codeError(settlementCurrency),
  };
  const personErrors = Object.fromEntries(
    people.map((person, index) => [person.id, nameError(person.name, people.slice(0, index).map((other) => other.name))]),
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
        ...people.map((person) => ({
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
        <>
          <ErrorText message={error || (showErrors && hasErrors ? 'Fix the fields marked in red first.' : undefined)} />
          <Button label="Create trip" busy={busy} onPress={create} />
        </>
      }>
      <Stack.Screen options={{ title: 'New trip' }} />
      <Field
        label="Trip name"
        placeholder="Island trip"
        value={name}
        onChangeText={setName}
        maxLength={60}
        error={showErrors ? errors.name : undefined}
      />
      <PeopleInput people={people} onChange={setPeople} errors={showErrors ? personErrors : {}} />
      <CurrencyInput
        label="Trip currency"
        hint="What you mostly pay in during the trip. It cannot be changed after the first entry."
        value={currency}
        onChange={setCurrency}
        error={showErrors ? errors.currency : undefined}
      />
      <CurrencyInput
        label="Settlement currency"
        hint="What you pay each other back in, usually your home currency."
        value={settlementCurrency}
        onChange={setSettlementCurrency}
        error={showErrors ? errors.settlementCurrency : undefined}
      />
    </Screen>
  );
}
