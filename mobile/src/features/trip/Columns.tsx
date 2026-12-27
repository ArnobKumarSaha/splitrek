import { Children } from 'react';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { space } from '@/theme';

export function Columns({ children }: { children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      {Children.map(children, (child) => (child ? <View style={{ flex: 1 }}>{child}</View> : null))}
    </View>
  );
}
