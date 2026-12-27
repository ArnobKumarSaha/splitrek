import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Card, Icon, Txt } from '@/components/ui';
import type { IconName } from '@/lib/icons';
import { space } from '@/theme';

export function SettingsSection({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <View style={{ gap: space.sm }}>
      <View
        accessibilityRole="header"
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.xs }}>
        <Icon name={icon} size={20} color="primary" />
        <Txt bold>{title}</Txt>
      </View>
      <Card>{children}</Card>
    </View>
  );
}
