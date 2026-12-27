import type { Trip } from '@splitrek/core';
import { View } from 'react-native';

import { Txt } from '@/components/ui';

import { CurrencySetting } from './CurrencySetting';
import { SettingsSection } from './SettingsSection';
import { updateTrip } from './updateTrip';

export function CurrenciesSetting({ trip, hasEntries }: { trip: Trip; hasEntries: boolean }) {
  return (
    <SettingsSection icon="cash-outline" title="Currencies">
      {hasEntries ? (
        <View style={{ gap: 2 }}>
          <Txt bold>Trip currency: {trip.currency}</Txt>
          <Txt variant="small" color="muted">
            Fixed, because entries already use it.
          </Txt>
        </View>
      ) : (
        <CurrencySetting
          label="Trip currency"
          hint="What you mostly pay in. Changing it clears the exchange rates, and it is fixed after the first entry."
          value={trip.currency}
          // Saved rates are expressed in the old trip currency, so they cannot be kept.
          onSave={(currency) =>
            updateTrip(trip.id, (current) => ({ ...current, currency, manualRates: {}, marketRates: {} }))
          }
        />
      )}
      <CurrencySetting
        label="Settlement currency"
        hint="What you pay each other back in."
        value={trip.settlementCurrency}
        onSave={(settlementCurrency) => updateTrip(trip.id, (current) => ({ ...current, settlementCurrency }))}
      />
    </SettingsSection>
  );
}
