import type { Currency } from '@splitrek/core';
import { Stack, useLocalSearchParams } from 'expo-router';

import { Card, Screen, Txt } from '@/components/ui';
import { CurrencySetting } from '@/features/trip/CurrencySetting';
import { NameSetting } from '@/features/trip/NameSetting';
import { PeopleSetting } from '@/features/trip/PeopleSetting';
import { RatesSetting } from '@/features/trip/RatesSetting';
import { RemoveTripSetting } from '@/features/trip/RemoveTripSetting';
import { TripNotFound } from '@/features/trip/TripNotFound';
import { updateTrip } from '@/features/trip/updateTrip';
import { useTrip } from '@/store/tripStore';

export default function TripSettingsScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const state = useTrip(tripId);
  if (!state?.trip) return <TripNotFound />;

  const { trip, people, entries } = state;
  const saveSettlementCurrency = (settlementCurrency: Currency) =>
    updateTrip(tripId, (current) => ({ ...current, settlementCurrency }));
  // Saved rates are expressed in the old trip currency, so they cannot be kept.
  const saveTripCurrency = (currency: Currency) =>
    updateTrip(tripId, (current) => ({ ...current, currency, manualRates: {}, marketRates: {} }));

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Trip settings' }} />
      <NameSetting trip={trip} />
      <PeopleSetting tripId={tripId} people={people} entries={entries} />
      <RatesSetting trip={trip} people={people} entries={entries} />
      <CurrencySetting
        label="Settlement currency"
        hint="What you pay each other back in."
        value={trip.settlementCurrency}
        onSave={saveSettlementCurrency}
      />
      {entries.length === 0 ? (
        <CurrencySetting
          label="Trip currency"
          hint="What you mostly pay in. Changing it clears the exchange rates, and it is fixed after the first entry."
          value={trip.currency}
          onSave={saveTripCurrency}
        />
      ) : (
        <Card>
          <Txt bold>Trip currency: {trip.currency}</Txt>
          <Txt variant="small" color="muted">
            Fixed, because entries already use it.
          </Txt>
        </Card>
      )}
      <RemoveTripSetting trip={trip} />
    </Screen>
  );
}
