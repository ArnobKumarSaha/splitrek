import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Icon, Txt } from '@/components/ui';
import type { IconName } from '@/lib/icons';
import { space, useTheme } from '@/theme';

export function EmptyState({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xl }}>
      <View
        style={{
          width: 88,
          height: 88,
          borderRadius: 44,
          backgroundColor: theme.selected,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Icon name={icon} size={40} color="primary" />
      </View>
      <Txt variant="title" align="center">
        {title}
      </Txt>
      {children}
    </View>
  );
}
