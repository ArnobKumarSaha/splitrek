import { resolveRates } from '@splitrek/core';
import type { Entry, Person, Trip } from '@splitrek/core';
import { useState } from 'react';

import { Button, Txt } from '@/components/ui';
import { fetchMarketRates } from '@/lib/marketRates';

import { foreignCurrencies } from './currencies';
import { ErrorText } from './ErrorText';
import { RateSetting } from './RateSetting';
import { SettingsSection } from './SettingsSection';
import { updateTrip } from './updateTrip';
import { useAction } from './useAction';

export function RatesSetting({ trip, people, entries }: { trip: Trip; people: Person[]; entries: Entry[] }) {
  const [message, setMessage] = useState('');
  const { busy, error, run } = useAction();
  const currencies = foreignCurrencies(trip, entries);
  const rates = resolveRates(trip, people, entries);

  const fetchRates = () => {
    setMessage('');
    return run(async () => {
      const market = await fetchMarketRates(trip.currency, currencies);
      const found = Object.keys(market.rates);
      if (found.length > 0) {
        await updateTrip(trip.id, (current) => {
          if (current.currency !== trip.currency) throw new Error('The trip currency changed. Fetch the rates again.');
          return { ...current, marketRates: { ...current.marketRates, ...market.rates } };
        });
      }
      const updated = found.length > 0 ? `Market rates saved for ${found.join(', ')}.` : '';
      const missing = market.missing.length > 0 ? `No market rate found for ${market.missing.join(', ')}.` : '';
      setMessage([updated, missing].filter(Boolean).join(' '));
    });
  };

  return (
    <SettingsSection icon="swap-horizontal" title="Exchange rates">
      {currencies.length === 0 ? (
        <Txt color="muted">Everything is in {trip.currency}, so no rates are needed.</Txt>
      ) : (
        <>
          <Txt variant="small" color="muted">
            Your own rate is used first, then the rate from your exchanges, then the market rate.
          </Txt>
          {currencies.map((currency) => (
            <RateSetting key={`${trip.currency}-${currency}`} trip={trip} currency={currency} effective={rates[currency]} />
          ))}
          <Button kind="secondary" icon="cloud-download-outline" label="Fetch market rates" busy={busy} onPress={fetchRates} />
          {message ? <Txt variant="small">{message}</Txt> : null}
          <ErrorText message={error} />
        </>
      )}
    </SettingsSection>
  );
}
