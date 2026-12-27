import type { Currency } from '@splitrek/core';
import { useState } from 'react';
import { View } from 'react-native';

import { Field } from '@/components/ui';
import { space } from '@/theme';

import { CurrencyButton, CurrencyOptions } from './CurrencyPicker';

interface AmountInputProps {
  label: string;
  amount: string;
  currency: Currency;
  suggestions: Currency[];
  onChangeAmount: (amount: string) => void;
  onChangeCurrency: (currency: Currency) => void;
  error?: string;
}

export function AmountInput(props: AmountInputProps) {
  const { label, amount, currency, suggestions, onChangeAmount, onChangeCurrency, error } = props;
  const [isChoosing, setIsChoosing] = useState(false);
  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
        <Field
          label={label}
          placeholder="0"
          value={amount}
          onChangeText={onChangeAmount}
          inputMode="decimal"
          error={error}
        />
        <CurrencyButton currency={currency} isOpen={isChoosing} onPress={() => setIsChoosing(!isChoosing)} />
      </View>
      {isChoosing ? (
        <CurrencyOptions
          currency={currency}
          suggestions={suggestions}
          onSelect={(next) => {
            onChangeCurrency(next);
            setIsChoosing(false);
          }}
        />
      ) : null}
    </View>
  );
}
