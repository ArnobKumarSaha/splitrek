import type { Currency } from '@splitrek/core';
import { View } from 'react-native';

import { Chip, Field, Row, Txt } from '@/components/ui';
import { space } from '@/theme';

import { suggestedCurrencies } from './currencies';

interface CurrencyInputProps {
  label: string;
  hint: string;
  value: Currency;
  onChange: (value: Currency) => void;
  error?: string;
}

export function CurrencyInput({ label, hint, value, onChange, error }: CurrencyInputProps) {
  return (
    <View style={{ gap: space.sm }}>
      <Txt bold>{label}</Txt>
      <Txt variant="small" color="muted">
        {hint}
      </Txt>
      <Row wrap>
        {suggestedCurrencies().map((currency) => (
          <Chip key={currency} label={currency} selected={currency === value} onPress={() => onChange(currency)} />
        ))}
      </Row>
      <Field
        label="Or type a 3-letter code"
        accessibilityLabel={`${label} code`}
        value={value}
        onChangeText={(text) => onChange(text.toUpperCase().replace(/[^A-Z]/g, ''))}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={3}
        error={error}
      />
    </View>
  );
}
