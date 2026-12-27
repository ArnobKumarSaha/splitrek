import { currencyDecimals } from '@splitrek/core';
import type { Currency } from '@splitrek/core';
import { useState } from 'react';
import { View } from 'react-native';

import { NumberField } from '@/components/ui';
import { space } from '@/theme';

import { CurrencyButton, CurrencyOptions } from './CurrencyPicker';
import { HeroAmount } from './HeroAmount';

interface AmountInputProps {
  label: string;
  amount: string;
  currency: Currency;
  suggestions: Currency[];
  onChangeAmount: (amount: string) => void;
  onChangeCurrency: (currency: Currency) => void;
  isHero?: boolean;
  autoFocus?: boolean;
  error?: string;
}

const smallLabelHeight = 20;

export function AmountInput(props: AmountInputProps) {
  const { label, amount, currency, suggestions, onChangeAmount, onChangeCurrency, isHero, autoFocus, error } = props;
  const [isChoosing, setIsChoosing] = useState(false);
  const whole = currencyDecimals(currency) === 0;
  const button = (
    <CurrencyButton currency={currency} isOpen={isChoosing} onPress={() => setIsChoosing(!isChoosing)} />
  );
  return (
    <View style={{ gap: space.md }}>
      {isHero ? (
        <HeroAmount
          label={label}
          value={amount}
          onChange={onChangeAmount}
          whole={whole}
          autoFocus={autoFocus}
          error={error}
          currencyButton={button}
        />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
          <NumberField label={label} value={amount} onChangeText={onChangeAmount} whole={whole} error={error} />
          <View style={{ paddingTop: smallLabelHeight }}>{button}</View>
        </View>
      )}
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
