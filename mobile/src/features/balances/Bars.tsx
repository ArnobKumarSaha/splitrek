import type { Minor } from '@splitrek/core';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import type { Theme } from '@/theme';

const height = 6;
const minimumPercent = 2;

function fillWidth(value: Minor, largest: Minor): `${number}%` {
  if (value <= 0 || largest <= 0) return '0%';
  return `${Math.max(minimumPercent, (value / largest) * 100)}%`;
}

export function ShareBar({ value, largest, color = 'primary' }: { value: Minor; largest: Minor; color?: keyof Theme }) {
  const theme = useTheme();
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: theme.raised, overflow: 'hidden' }}>
      <View style={{ width: fillWidth(value, largest), height, borderRadius: height / 2, backgroundColor: theme[color] }} />
    </View>
  );
}

/** Debts grow to the left of the centre line, money to get back grows to the right. */
export function BalanceBar({ net, largest }: { net: Minor; largest: Minor }) {
  const theme = useTheme();
  const half = (value: Minor, color: keyof Theme, isLeft: boolean) => (
    <View
      style={{
        flex: 1,
        height,
        backgroundColor: theme.raised,
        alignItems: isLeft ? 'flex-end' : 'flex-start',
        borderTopLeftRadius: isLeft ? height / 2 : 0,
        borderBottomLeftRadius: isLeft ? height / 2 : 0,
        borderTopRightRadius: isLeft ? 0 : height / 2,
        borderBottomRightRadius: isLeft ? 0 : height / 2,
        overflow: 'hidden',
      }}>
      <View style={{ width: fillWidth(value, largest), height, backgroundColor: theme[color] }} />
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {half(-net, 'negative', true)}
      <View style={{ width: 2, height: height * 2 + 2, backgroundColor: theme.muted }} />
      {half(net, 'positive', false)}
    </View>
  );
}
