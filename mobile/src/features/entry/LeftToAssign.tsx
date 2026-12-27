import type { Currency, Minor } from '@splitrek/core';
import { View } from 'react-native';

import { Icon, Txt } from '@/components/ui';
import { space } from '@/theme';

import { money } from './draftMath';

export function LeftToAssign({ left, currency }: { left: Minor; currency: Currency }) {
  const color = left === 0 ? 'positive' : 'negative';
  return (
    <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <Icon name={left === 0 ? 'checkmark-circle' : 'alert-circle'} size={20} color={color} />
      <Txt bold color={color}>
        {left === 0
          ? 'Everything is assigned'
          : left > 0
            ? `Left to assign: ${money(left, currency)}`
            : `Over the total by ${money(-left, currency)}`}
      </Txt>
    </View>
  );
}
