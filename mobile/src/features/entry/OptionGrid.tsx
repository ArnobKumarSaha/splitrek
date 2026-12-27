import { Pressable, View } from 'react-native';

import { Icon, Txt } from '@/components/ui';
import type { IconName } from '@/lib/icons';
import { radius, space, useTheme } from '@/theme';

interface OptionGridProps<T extends string> {
  label: string;
  options: { value: T; label: string; icon: IconName }[];
  value: T | '';
  columns: number;
  onChange: (value: T) => void;
}

export function OptionGrid<T extends string>({ label, options, value, columns, onChange }: OptionGridProps<T>) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -space.xs }}>
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <View key={option.value} style={{ width: `${100 / columns}%`, padding: space.xs }}>
            <Pressable
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              aria-checked={isSelected}
              onPress={() => onChange(option.value)}
              style={({ pressed }) => ({
                flexGrow: 1,
                minHeight: 64,
                paddingVertical: space.sm,
                alignItems: 'center',
                justifyContent: 'center',
                gap: space.xs,
                borderWidth: 1.5,
                borderRadius: radius.md,
                borderColor: isSelected ? theme.primary : theme.border,
                backgroundColor: isSelected ? theme.selected : theme.surface,
                opacity: pressed ? 0.75 : 1,
              })}>
              <Icon name={option.icon} size={22} color={isSelected ? 'primary' : 'muted'} />
              <Txt variant="small" align="center" bold={isSelected} lines={2}>
                {option.label}
              </Txt>
              {isSelected ? (
                <View style={{ position: 'absolute', top: 3, right: 3 }}>
                  <Icon name="checkmark-circle" size={16} color="primary" />
                </View>
              ) : null}
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}
