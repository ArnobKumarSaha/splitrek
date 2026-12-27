import { View } from 'react-native';

import { Icon, Txt } from '@/components/ui';
import { space } from '@/theme';

import type { TripBalances } from './settlement';
import { holdersText } from './resultText';

export function HoldersNote({ balances }: { balances: TripBalances }) {
  const text = holdersText(balances);
  if (!text) return null;
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      <Icon name="wallet" size={18} color="primary" />
      <View style={{ flex: 1 }}>
        <Txt variant="small">{text}</Txt>
      </View>
    </View>
  );
}
