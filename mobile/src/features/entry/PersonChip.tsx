import type { Person } from '@splitrek/core';
import { Pressable, View } from 'react-native';

import { Avatar, Icon, Txt } from '@/components/ui';
import { radius, space, useTheme } from '@/theme';

interface PersonChipProps {
  person: Person;
  isSelected: boolean;
  onPress: () => void;
}

export function PersonChip({ person, isSelected, onPress }: PersonChipProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={person.name}
      aria-selected={isSelected}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48,
        maxWidth: '100%',
        paddingLeft: space.sm,
        paddingRight: space.lg,
        borderRadius: radius.pill,
        borderWidth: 1.5,
        borderColor: isSelected ? theme.primary : theme.border,
        backgroundColor: isSelected ? theme.selected : theme.surface,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        opacity: pressed ? 0.75 : 1,
      })}>
      <View>
        <Avatar id={person.id} name={person.name} size={32} />
        {isSelected ? (
          <View
            style={{ position: 'absolute', right: -8, bottom: -5, borderRadius: 10, backgroundColor: theme.selected }}>
            <Icon name="checkmark-circle" size={16} color="primary" />
          </View>
        ) : null}
      </View>
      <View style={{ flexShrink: 1 }}>
        <Txt bold={isSelected} lines={1}>
          {person.name}
        </Txt>
      </View>
    </Pressable>
  );
}
