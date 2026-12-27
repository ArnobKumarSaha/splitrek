import { useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Card, Icon, Txt } from '@/components/ui';
import type { IconName } from '@/lib/icons';
import { space } from '@/theme';

interface SectionProps {
  title: string;
  icon: IconName;
  summary: string;
  startOpen?: boolean;
  hasError?: boolean;
  children: ReactNode;
}

export function Section({ title, icon, summary, startOpen = false, hasError = false, children }: SectionProps) {
  const [isOpen, setIsOpen] = useState(startOpen);
  // Latched, so fixing the error does not close the section while typing.
  if (hasError && !isOpen) setIsOpen(true);
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}: ${summary}`}
        aria-expanded={isOpen}
        onPress={() => setIsOpen(!isOpen)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 }}>
        <Icon name={icon} color="primary" />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt bold>{title}</Txt>
          {/* Hidden while open: it changes with every key and could rewrap above the focused field. */}
          {isOpen ? null : (
            <Txt variant="small" color="muted">
              {summary}
            </Txt>
          )}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          <Txt variant="small" color="primary" bold>
            {isOpen ? 'Hide' : 'Change'}
          </Txt>
          <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color="primary" />
        </View>
      </Pressable>
      {isOpen ? children : null}
    </Card>
  );
}
