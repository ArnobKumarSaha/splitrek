import type { Currency } from '@splitrek/core';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Chip, Field, Icon, Row, Txt } from '@/components/ui';
import { radius, space, useTheme } from '@/theme';

interface CurrencyButtonProps {
  currency: Currency;
  isOpen: boolean;
  onPress: () => void;
}

export function CurrencyButton({ currency, isOpen, onPress }: CurrencyButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Currency ${currency}`}
      aria-expanded={isOpen}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48,
        paddingHorizontal: space.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.xs,
        borderWidth: 1.5,
        borderColor: isOpen ? theme.primary : theme.border,
        borderRadius: radius.md,
        backgroundColor: theme.surface,
        opacity: pressed ? 0.75 : 1,
      })}>
      <Txt color="primary" bold>
        {currency}
      </Txt>
      <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color="primary" />
    </Pressable>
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
          <Chip
            key={option}
            label={option}
            icon={option === currency ? 'checkmark-circle' : 'cash'}
            selected={option === currency}
            onPress={() => onSelect(option)}
          />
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
