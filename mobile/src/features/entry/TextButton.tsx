import { Pressable } from 'react-native';

import { Icon, Txt } from '@/components/ui';
import type { IconName } from '@/lib/icons';
import { space } from '@/theme';

interface TextButtonProps {
  label: string;
  icon: IconName;
  accessibilityLabel?: string;
  onPress: () => void;
  tone?: 'primary' | 'negative';
}

export function TextButton({ label, icon, accessibilityLabel = label, onPress, tone = 'primary' }: TextButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 44,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        alignSelf: 'flex-start',
        opacity: pressed ? 0.6 : 1,
      })}>
      <Icon name={icon} size={20} color={tone} />
      <Txt color={tone} bold>
        {label}
      </Txt>
    </Pressable>
  );
}
