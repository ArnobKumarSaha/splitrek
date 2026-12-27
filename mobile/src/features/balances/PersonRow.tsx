import type { Person } from '@splitrek/core';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Avatar, Icon } from '@/components/ui';
import { space } from '@/theme';

interface PersonRowProps {
  person: Person;
  children: ReactNode;
  spokenLabel: string;
  onPress?: () => void;
}

export function PersonRow({ person, children, spokenLabel, onPress }: PersonRowProps) {
  return (
    <Pressable
      accessible
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={spokenLabel}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        minHeight: 48,
        paddingVertical: space.xs,
        opacity: pressed ? 0.6 : 1,
      })}>
      <Avatar id={person.id} name={person.name} size={40} />
      <View style={{ flex: 1, gap: space.xs }}>{children}</View>
      {onPress ? <Icon name="chevron-forward" size={18} color="muted" /> : null}
    </Pressable>
  );
}
