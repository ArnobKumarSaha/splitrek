import type { ReactNode } from 'react';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { Txt } from '@/components/ui';
import { radius, space, useTheme } from '@/theme';

import { ErrorText } from './ErrorText';

interface HeroAmountProps {
  label: string;
  value: string;
  onChange: (text: string) => void;
  whole: boolean;
  autoFocus?: boolean;
  error?: string;
  currencyButton: ReactNode;
}

// Sized so that a long amount is never cut off beside the currency on a small phone.
const fontSizeFor = (length: number) => (length <= 6 ? 40 : length <= 9 ? 28 : 20);

export function HeroAmount({ label, value, onChange, whole, autoFocus, error, currencyButton }: HeroAmountProps) {
  const theme = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  return (
    <View style={{ gap: space.sm }}>
      <Txt bold>{label}</Txt>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingRight: space.md,
          borderWidth: 2,
          borderRadius: radius.lg,
          borderColor: error ? theme.negative : isFocused ? theme.primary : theme.border,
          backgroundColor: theme.raised,
        }}>
        <TextInput
          accessibilityLabel={label}
          placeholder="0"
          placeholderTextColor={theme.muted}
          value={value}
          onChangeText={onChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          autoFocus={autoFocus}
          autoCorrect={false}
          keyboardType={whole ? 'number-pad' : 'decimal-pad'}
          style={{
            flex: 1,
            minWidth: 0,
            height: 76,
            paddingHorizontal: space.lg,
            color: theme.text,
            fontSize: fontSizeFor(value.length),
            fontWeight: '700',
            outlineStyle: 'solid',
            outlineWidth: 0,
          }}
        />
        {currencyButton}
      </View>
      <ErrorText message={error} />
    </View>
  );
}
