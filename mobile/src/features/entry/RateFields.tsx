import type { Currency, resolveRates, Trip } from '@splitrek/core';
import { View } from 'react-native';

import { Field, Txt } from '@/components/ui';
import { space } from '@/theme';

import { errorKey } from './draft';
import type { DraftErrors } from './draft';
import { describeRate } from './draftMath';

export type KnownRates = ReturnType<typeof resolveRates>;

const sourceText = { manual: 'set for this trip', exchange: 'from your exchanges', market: 'market rate' };

interface RateFieldsProps {
  currencies: Currency[];
  trip: Trip;
  known: KnownRates;
  values: Record<Currency, string>;
  errors: DraftErrors;
  onChange: (rates: Record<Currency, string>) => void;
}

export function RateFields({ currencies, trip, known, values, errors, onChange }: RateFieldsProps) {
  return currencies.map((currency) => {
    const current = known[currency];
    return (
      <View key={currency} style={{ gap: space.sm }}>
        <Txt variant="small" color="muted">
          {current
            ? `Without your own rate: ${describeRate(current.rate, currency, trip.currency)} (${sourceText[current.source]})`
            : `This trip has no ${currency} rate yet`}
        </Txt>
        <Field
          label={`${trip.currency} per 1 ${currency}, for this entry only`}
          placeholder="Optional"
          value={values[currency] ?? ''}
          onChangeText={(text) => onChange({ ...values, [currency]: text })}
          inputMode="decimal"
          error={errors[errorKey.rate(currency)]}
        />
      </View>
    );
  });
}
