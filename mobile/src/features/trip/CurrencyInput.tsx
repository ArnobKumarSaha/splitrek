import type { Currency } from '@splitrek/core';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Chip, Field, Icon, Row, Txt } from '@/components/ui';
import { radius, space, useTheme } from '@/theme';

import { currencyName, suggestedCurrencies } from './currencies';

interface CurrencyInputProps {
  label: string;
  hint: string;
  value: Currency;
  onChange: (value: Currency) => void;
  error?: string;
}

export function CurrencyInput({ label, hint, value, onChange, error }: CurrencyInputProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const name = currencyName(value);
  const isOpen = open || Boolean(error);
  const pick = (currency: Currency) => {
    onChange(currency);
    setOpen(false);
  };
  return (
    <View style={{ gap: space.md }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${name ?? value}`}
        accessibilityHint={hint}
        accessibilityState={{ expanded: isOpen }}
        aria-expanded={isOpen}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => ({
          minHeight: 48,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.md,
          opacity: pressed ? 0.6 : 1,
        })}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt bold>{label}</Txt>
          <Txt variant="small" color="muted">
            {hint}
          </Txt>
        </View>
        <View
          style={{
            minHeight: 44,
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.xs,
            paddingHorizontal: space.md,
            borderRadius: radius.md,
            backgroundColor: theme.raised,
          }}>
          <Txt bold>{value || '---'}</Txt>
          <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color="muted" />
        </View>
      </Pressable>
      {isOpen ? (
        <>
          <Row wrap>
            {suggestedCurrencies().map((currency) => (
              <Chip key={currency} label={currency} selected={currency === value} onPress={() => pick(currency)} />
            ))}
          </Row>
          <Field
            label="Or type a 3-letter code"
            accessibilityLabel={`${label} code`}
            value={value}
            onChangeText={(text) => onChange(text.toUpperCase().replace(/[^A-Z]/g, ''))}
            onSubmitEditing={() => setOpen(false)}
            returnKeyType="done"
            selectTextOnFocus
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={3}
            error={error}
          />
        </>
      ) : null}
    </View>
  );
}
