import type { Currency } from '@splitrek/core';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Chip, Field, Row, Txt } from '@/components/ui';
import { space, useTheme } from '@/theme';

interface CurrencyButtonProps {
  currency: Currency;
  isOpen: boolean;
  onPress: () => void;
}

export function CurrencyButton({ currency, isOpen, onPress }: CurrencyButtonProps) {
  const theme = useTheme();
  return (
    <View style={{ gap: space.xs }}>
      <Txt variant="small" color="muted">
        Currency
      </Txt>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Currency ${currency}`}
        accessibilityState={{ expanded: isOpen }}
        onPress={onPress}
        style={{
          minHeight: 48,
          minWidth: 76,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: isOpen ? theme.primary : theme.border,
          borderRadius: 10,
          backgroundColor: theme.surface,
        }}>
        <Txt color="primary" bold>
          {currency}
        </Txt>
      </Pressable>
    </View>
  );
}

interface CurrencyOptionsProps {
  currency: Currency;
  suggestions: Currency[];
  onSelect: (currency: Currency) => void;
}

export function CurrencyOptions({ currency, suggestions, onSelect }: CurrencyOptionsProps) {
  const [code, setCode] = useState('');
  const changeCode = (text: string) => {
    const next = text.toUpperCase().replace(/[^A-Z]/g, '');
    setCode(next);
    if (next.length === 3) onSelect(next);
  };
  return (
    <View style={{ gap: space.md }}>
      <Row wrap>
        {[...new Set([...suggestions, currency])].map((option) => (
          <Chip key={option} label={option} selected={option === currency} onPress={() => onSelect(option)} />
        ))}
      </Row>
      <Field
        label="Other currency (3-letter code)"
        placeholder="EUR"
        value={code}
        onChangeText={changeCode}
        maxLength={3}
        autoCapitalize="characters"
        autoCorrect={false}
      />
    </View>
  );
}
