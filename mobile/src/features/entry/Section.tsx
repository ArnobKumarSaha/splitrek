import { useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Card, Txt } from '@/components/ui';
import { space } from '@/theme';

interface SectionProps {
  title: string;
  summary: string;
  startOpen?: boolean;
  hasError?: boolean;
  children: ReactNode;
}

export function Section({ title, summary, startOpen = false, hasError = false, children }: SectionProps) {
  const [isOpen, setIsOpen] = useState(startOpen);
  // Latched, so fixing the error does not close the section while typing.
  if (hasError && !isOpen) setIsOpen(true);
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}: ${summary}`}
        accessibilityState={{ expanded: isOpen }}
        onPress={() => setIsOpen(!isOpen)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt bold>{title}</Txt>
          <Txt variant="small" color="muted">
            {summary}
          </Txt>
        </View>
        <Txt color="primary" bold>
          {isOpen ? 'Hide' : 'Change'}
        </Txt>
      </Pressable>
      {isOpen ? children : null}
    </Card>
  );
}
