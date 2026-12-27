import { parseRate, rateToNumber } from '@splitrek/core';
import type { Currency, Rate, RateSource, RateString, Trip } from '@splitrek/core';
import { getLocales } from 'expo-localization';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, IconButton, NumberField, Txt } from '@/components/ui';
import { toPlainDecimal } from '@/lib/marketRates';
import { space } from '@/theme';

import { Columns } from './Columns';
import { ErrorText } from './ErrorText';
import { updateTrip } from './updateTrip';
import { useAction } from './useAction';

const sourceLabels: Record<RateSource, string> = {
  manual: 'Set by you',
  exchange: 'From your own exchanges',
  market: 'Market rate',
};

interface RateSettingProps {
  trip: Trip;
  currency: Currency;
  effective?: { rate: Rate; source: RateSource };
}

const normalizeDecimal = (text: string) =>
  getLocales()[0].decimalSeparator === ',' ? text.trim().replace(',', '.') : text.trim();

function withManualRate(trip: Trip, currency: Currency, rate: RateString | null): Trip {
  const manualRates = { ...trip.manualRates };
  if (rate === null) delete manualRates[currency];
  else manualRates[currency] = rate;
  return { ...trip, manualRates };
}

export function RateSetting({ trip, currency, effective }: RateSettingProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const { busy, error, run } = useAction();
  const save = (rate: RateString | null) =>
    run(async () => {
      await updateTrip(trip.id, (current) => withManualRate(current, currency, rate));
      setDraft(null);
    });
  const current = effective ? toPlainDecimal(rateToNumber(effective.rate), 6) : '';

  if (draft !== null) {
    const rate = normalizeDecimal(draft);
    const isValid = parseRate(rate) !== null;
    return (
      <View style={{ gap: space.sm }}>
        <NumberField
          label={`1 ${currency} in ${trip.currency}`}
          value={draft}
          onChangeText={setDraft}
          autoFocus
          selectTextOnFocus
          error={draft && !isValid ? 'Enter a number above 0, for example 299 or 0.405' : undefined}
        />
        <Columns>
          <Button kind="secondary" label="Cancel" onPress={() => setDraft(null)} />
          <Button label="Save rate" disabled={!isValid} busy={busy} onPress={() => save(rate)} />
        </Columns>
        <ErrorText message={error} />
      </View>
    );
  }
  const isManual = Boolean(trip.manualRates[currency]);
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt bold>{effective ? `1 ${currency} = ${current} ${trip.currency}` : `1 ${currency} = no rate yet`}</Txt>
          <Txt variant="small" color={effective ? 'muted' : 'negative'}>
            {effective ? sourceLabels[effective.source] : 'Fetch market rates or set one yourself'}
          </Txt>
        </View>
        <IconButton
          icon="pencil"
          color="primary"
          label={isManual ? `Edit ${currency} rate` : `Set ${currency} rate`}
          onPress={() => setDraft(trip.manualRates[currency] ?? current)}
        />
      </View>
      {isManual ? (
        <Button
          kind="secondary"
          icon="refresh"
          label="Stop using my rate"
          spokenLabel={`Stop using my ${currency} rate`}
          busy={busy}
          onPress={() => save(null)}
        />
      ) : null}
      <ErrorText message={error} />
    </View>
  );
}
