import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Card, Icon, Txt } from '@/components/ui';
import { space } from '@/theme';

interface NoticeProps {
  heading: string;
  text: string;
  children?: ReactNode;
}

export function Notice({ heading, text, children }: NoticeProps) {
  return (
    <Card tone="warning">
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <Icon name="warning" color="onWarning" />
        <View style={{ flex: 1, gap: space.xs }}>
          <Txt variant="heading" color="onWarning">
            {heading}
          </Txt>
          <Txt>{text}</Txt>
        </View>
      </View>
      {children}
    </Card>
  );
}
