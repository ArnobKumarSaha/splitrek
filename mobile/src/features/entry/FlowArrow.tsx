import { View } from 'react-native';

import { Icon } from '@/components/ui';
import { space, useTheme } from '@/theme';

export function FlowArrow() {
  const theme = useTheme();
  const line = <View style={{ flex: 1, height: 1, backgroundColor: theme.border }} />;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      {line}
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.selected,
        }}>
        <Icon name="arrow-down" size={20} color="primary" />
      </View>
      {line}
    </View>
  );
}
