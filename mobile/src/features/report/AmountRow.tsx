import type { Currency, Minor } from '@splitrek/core';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Icon, Txt } from '@/components/ui';
import { ShareBar } from '@/features/balances/Bars';
import { money } from '@/features/balances/wording';
import { space } from '@/theme';

interface AmountRowProps {
  title: string;
  amount: Minor;
  largest: Minor;
  currency: Currency;
  left?: ReactNode;
  isOpen?: boolean;
  onPress?: () => void;
}

export const largestOf = (lines: { amount: Minor }[]) => Math.max(0, ...lines.map((line) => Math.abs(line.amount)));

export function AmountRow({ title, amount, largest, currency, left, isOpen, onPress }: AmountRowProps) {
  const isRefunded = amount < 0;
  const note = 'More came back than was spent';
  const amountText = money(amount, currency);
  return (
    <Pressable
      accessible
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={[title, amountText, isRefunded && note].filter(Boolean).join(', ')}
      aria-expanded={onPress ? isOpen : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        minHeight: 48,
        opacity: pressed ? 0.6 : 1,
      })}>
      {left}
      <View style={{ flex: 1, gap: space.xs }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md }}>
          <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 100 }}>
            <Txt lines={2}>{title}</Txt>
          </View>
          <Txt color={isRefunded ? 'positive' : 'text'}>{amountText}</Txt>
        </View>
        <ShareBar value={Math.abs(amount)} largest={largest} color={isRefunded ? 'positive' : 'primary'} />
        {isRefunded ? (
          <Txt variant="small" color="muted">
            {note}
          </Txt>
        ) : null}
      </View>
      {onPress ? <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color="muted" /> : null}
    </Pressable>
  );
}
